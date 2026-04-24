export interface DomainConfig {
  domain: string;
  jpUrl: string; // default: /assets/i18n/jp.json
  viData: Record<string, unknown>;
  enabled: boolean;
  missingKeys: string[];
}

export type MessageType =
  | { type: 'SAVE_CONFIG'; payload: DomainConfig }
  | { type: 'DELETE_CONFIG'; domain: string }
  | { type: 'GET_ALL_CONFIGS' }
  | { type: 'UPDATE_MISSING_KEYS'; domain: string; keys: string[] };

export type BackgroundResponse =
  | { success: true; data?: DomainConfig[] }
  | { success: false; error: string };

export interface InjectConfig {
  domain: string;
  jpUrl: string;
  viData: Record<string, unknown>;
}
