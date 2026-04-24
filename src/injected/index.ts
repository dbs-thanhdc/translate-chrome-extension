/**
 * Injected Script — runs in PAGE context.
 * Strategy: patch fetch/XHR IMMEDIATELY on script load (synchronous),
 * then queue intercepted requests until config arrives via CustomEvent.
 */
(function () {
  console.log("[Translate] injected.js running in page context");

  type Config = { jpUrl: string; viData: Record<string, unknown>; domain: string };

  let config: Config | null = null;

  // Queue requests that arrive before config is ready
  type QueueEntry = {
    resolve: (data: Record<string, unknown>) => void;
  };
  const pendingQueue: QueueEntry[] = [];

  function waitForConfig(): Promise<Config> {
    if (config) return Promise.resolve(config);
    return new Promise((resolve) => {
      pendingQueue.push({ resolve: resolve as QueueEntry["resolve"] });
    });
  }

  // ─── Receive config (may come after fetch is already called) ─────────────

  document.addEventListener(
    "__translate_init__",
    (e: Event) => {
      config = (e as CustomEvent<Config>).detail;
      console.log("[Translate] Received init event, config:", config);

      // Flush pending queue
      for (const entry of pendingQueue) {
        entry.resolve(config as unknown as Record<string, unknown>);
      }
      pendingQueue.length = 0;
    },
    { once: true },
  );

  // ─── Helpers (defined before patching) ───────────────────────────────────

  function urlMatchesJp(url: string, jpUrl: string): boolean {
    try {
      const parsed = new URL(url, location.href);
      return parsed.pathname === jpUrl || parsed.href.includes(jpUrl);
    } catch {
      return url.includes(jpUrl);
    }
  }

  function mergeWithFallback(
    vi: Record<string, unknown>,
    jp: Record<string, unknown>,
    prefix = "",
  ): { merged: Record<string, unknown>; missing: string[] } {
    const result: Record<string, unknown> = { ...jp };
    const missing: string[] = [];

    for (const [key, jpVal] of Object.entries(jp)) {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      const viVal = vi[key];

      if (viVal === undefined) {
        missing.push(fullKey);
        result[key] = jpVal;
      } else if (typeof jpVal === "object" && jpVal !== null && typeof viVal === "object" && viVal !== null) {
        const child = mergeWithFallback(viVal as Record<string, unknown>, jpVal as Record<string, unknown>, fullKey);
        result[key] = child.merged;
        missing.push(...child.missing);
      } else {
        result[key] = viVal;
      }
    }

    for (const [key, viVal] of Object.entries(vi)) {
      if (!(key in jp)) result[key] = viVal;
    }

    return { merged: result, missing };
  }

  function buildResponse(cfg: Config, jpData: Record<string, unknown>): string {
    const { merged, missing } = mergeWithFallback(cfg.viData as Record<string, unknown>, jpData);
    if (missing.length > 0) {
      window.postMessage({ type: "__TRANSLATE_MISSING_KEYS__", keys: missing }, "*");
    }
    return JSON.stringify(merged);
  }

  // ─── Override fetch — IMMEDIATELY ────────────────────────────────────────

  const originalFetch = window.fetch.bind(window);

  window.fetch = async function (input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : (input as Request).url;

    // Wait for config, then check if URL matches
    const cfg = await waitForConfig();

    if (!urlMatchesJp(url, cfg.jpUrl)) {
      return originalFetch(input, init);
    }

    console.log("[Translate] Intercepting fetch:", url);

    let jpData: Record<string, unknown> = {};
    try {
      const jpRes = await originalFetch(input, init);
      jpData = await jpRes.json();
    } catch {
      jpData = {};
    }

    return new Response(buildResponse(cfg, jpData), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  // ─── Override XMLHttpRequest — full proxy ────────────────────────────────

  const OriginalXHR = window.XMLHttpRequest;

  class PatchedXHR extends OriginalXHR {
    private _method = "GET";
    private _url = "";
    private _isIntercepted = false;

    // Fake state for intercepted requests
    private _readyState = 0;
    private _status = 0;
    private _responseText = "";
    private _response: unknown = "";
    private _listeners: Record<string, EventListenerOrEventListenerObject[]> = {};

    override get readyState() {
      return this._isIntercepted ? this._readyState : super.readyState;
    }
    override get status() {
      return this._isIntercepted ? this._status : super.status;
    }
    override get responseText() {
      return this._isIntercepted ? this._responseText : super.responseText;
    }
    override get response() {
      return this._isIntercepted ? this._response : super.response;
    }

    override open(method: string, url: string | URL, ...rest: unknown[]): void {
      this._method = method;
      this._url = typeof url === "string" ? url : url.toString();
      // @ts-ignore
      super.open(method, url, ...rest);
    }

    override addEventListener(type: string, listener: EventListenerOrEventListenerObject, ...rest: unknown[]): void {
      if (!this._listeners[type]) this._listeners[type] = [];
      this._listeners[type].push(listener);
      // @ts-ignore
      super.addEventListener(type, listener, ...rest);
    }

    private _emit(type: string) {
      const event = new Event(type);
      // Call onreadystatechange if set
      if (
        type === "readystatechange" &&
        typeof (this as unknown as Record<string, unknown>).onreadystatechange === "function"
      ) {
        (this as unknown as Record<string, { call: (ctx: unknown, e: Event) => void }>).onreadystatechange.call(
          this,
          event,
        );
      }
      if (type === "load" && typeof (this as unknown as Record<string, unknown>).onload === "function") {
        (this as unknown as Record<string, { call: (ctx: unknown, e: Event) => void }>).onload.call(this, event);
      }
      // Also fire listeners registered via addEventListener
      for (const listener of this._listeners[type] ?? []) {
        if (typeof listener === "function") listener.call(this, event);
        else listener.handleEvent(event);
      }
    }

    override send(body?: Document | XMLHttpRequestBodyInit | null): void {
      // Check config synchronously — if not ready yet, wait then decide
      const proceed = (cfg: Config | null) => {
        if (cfg && urlMatchesJp(this._url, cfg.jpUrl)) {
          this._isIntercepted = true;
          this._handleIntercepted(cfg);
        } else {
          super.send(body);
        }
      };

      if (config) {
        proceed(config);
      } else {
        // Config not yet available — send normally but also hook into load
        // to patch if it turns out to be the JP url
        super.send(body);
        waitForConfig().then((cfg) => {
          if (!urlMatchesJp(this._url, cfg.jpUrl)) return;
          // Too late to intercept — patch responseText after load
          this.addEventListener("load", () => {
            let jpData: Record<string, unknown> = {};
            try {
              jpData = JSON.parse(super.responseText);
            } catch (err) {
              console.error("[Translate] Failed to parse original JP response for late patching:", err);
            }
            const merged = buildResponse(cfg, jpData);

            console.log('[Translate] XHR original responseText (first 100):', this.responseText.slice(0, 100));
            console.log('[Translate] XHR merged result (first 100):', merged.slice(0, 100));

            try {
              Object.defineProperty(this, "responseText", { get: () => merged, configurable: true });
              Object.defineProperty(this, "response", { get: () => merged, configurable: true });

              console.log('[Translate] After patch, responseText (first 100):', this.responseText.slice(0, 100));
            } catch (err) {
              console.error('[Translate] defineProperty failed:', err);
            }
          });
        });
      }
    }

    private async _handleIntercepted(cfg: Config) {
      // Fetch the original JP file ourselves
      let jpData: Record<string, unknown> = {};
      try {
        const res = await originalFetch(this._url, { method: this._method });
        jpData = await res.json();
      } catch {
        /* empty */
      }

      const merged = buildResponse(cfg, jpData);
      this._responseText = merged;
      this._response = merged;
      this._status = 200;

      // Simulate readyState transitions: OPENED → HEADERS_RECEIVED → LOADING → DONE
      for (const state of [2, 3, 4] as const) {
        this._readyState = state;
        this._emit("readystatechange");
      }
      this._emit("load");
      this._emit("loadend");
    }
  }

  window.XMLHttpRequest = PatchedXHR as unknown as typeof XMLHttpRequest;
})();
