# i18n Translate Extension (JP → VI)

Chrome Extension (Manifest V3, TypeScript, Vue 3) để intercept request i18n và thay thế file tiếng Nhật bằng tiếng Việt cho Angular + ngx-translate.

---

## Cấu trúc thư mục

```
translate-extension/
├── src/
│   ├── types/index.ts          # Shared interfaces
│   ├── shared/storage.ts       # chrome.storage wrapper
│   ├── background/index.ts     # Service Worker
│   ├── content/index.ts        # Content Script (isolated world)
│   ├── injected/index.ts       # fetch/XHR override (page context)
│   └── popup/
│       ├── index.html
│       ├── main.ts
│       ├── App.vue
│       └── components/
│           ├── ConfigList.vue
│           ├── ConfigItem.vue
│           └── AddConfigForm.vue
├── manifest.json
├── vite.config.ts
├── tsconfig.json
├── package.json
├── tailwind.config.js
├── postcss.config.js
└── post-build.mjs
```

---

## Cài đặt & Build

### 1. Cài dependencies

```bash
npm install
```

### 2. Build extension

```bash
npm run build
node post-build.mjs
```

Output nằm trong thư mục `dist/`.

### 3. Load vào Chrome

1. Mở `chrome://extensions`
2. Bật **Developer mode** (góc trên bên phải)
3. Click **Load unpacked**
4. Chọn thư mục `dist/`

### 4. Development mode (auto-rebuild)

```bash
npm run dev
# Chạy lại node post-build.mjs khi cần refresh manifest
```

Sau mỗi lần rebuild, vào `chrome://extensions` và click **reload** trên extension card.

---

## Hướng dẫn sử dụng

1. Click vào icon extension trên thanh toolbar
2. Nhập domain cần dịch (VD: `app.example.com`)
3. Tuỳ chỉnh JP URL nếu khác mặc định `/assets/i18n/jp.json`
4. Upload file `vi.json`
5. Bật toggle **enabled**
6. Reload tab cần dịch

---

## Giải thích kiến trúc

### Luồng dữ liệu

```
Popup → chrome.storage.local ← Background Service Worker
                                       ↓ sendMessage
                               Content Script (isolated)
                                       ↓ inject <script>
                               Injected Script (page context)
                                       ↓ override fetch/XHR
                               Angular app nhận vi.json
```

### Tại sao override fetch/XHR thay vì dùng webRequest?

Manifest V3 đã loại bỏ `webRequest` blocking. Cách duy nhất để modify response là inject script vào page context và override `window.fetch` + `XMLHttpRequest` trước khi Angular gọi request.

### Fallback logic

Khi key thiếu trong `vi.json`:
- Giữ nguyên text JP
- Log key vào `missingKeys` (hiển thị trong popup)

### Tại sao `run_at: document_start`?

Angular gọi i18n file rất sớm (ngay khi bootstrap). Content script phải inject trước đó để không miss request.

---

## Edge Cases được xử lý

| Trường hợp | Xử lý |
|---|---|
| Site không gọi jp.json | URL không match → bỏ qua |
| vi.json lỗi / invalid | Alert khi upload, không save |
| Extension disabled | Không inject script |
| SPA routing | Intercept ở request level, không phụ thuộc DOM |
| Key thiếu trong vi.json | Fallback JP + log missingKeys |
| Tab load trước khi background sẵn sàng | Content script connect qua port |

---

## Icons

Cần tạo thư mục `icons/` với 3 file:
- `icon16.png` (16×16)
- `icon48.png` (48×48)  
- `icon128.png` (128×128)

Có thể dùng tool như [favicon.io](https://favicon.io) để generate.
