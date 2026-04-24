import type { DomainConfig } from '../types';

const KEY_PREFIX = 'config:';

function domainKey(domain: string): string {
  return `${KEY_PREFIX}${domain}`;
}

export const StorageHelper = {
  async getConfig(domain: string): Promise<DomainConfig | null> {
    const key = domainKey(domain);
    const result = await chrome.storage.local.get(key);
    return (result[key] as DomainConfig) ?? null;
  },

  async saveConfig(config: DomainConfig): Promise<void> {
    await chrome.storage.local.set({ [domainKey(config.domain)]: config });
  },

  async deleteConfig(domain: string): Promise<void> {
    await chrome.storage.local.remove(domainKey(domain));
  },

  async getAllConfigs(): Promise<DomainConfig[]> {
    const all = await chrome.storage.local.get(null);
    return Object.entries(all)
      .filter(([key]) => key.startsWith(KEY_PREFIX))
      .map(([, value]) => value as DomainConfig);
  },

  async updateMissingKeys(domain: string, keys: string[]): Promise<void> {
    const config = await this.getConfig(domain);
    if (!config) return;
    const merged = Array.from(new Set([...config.missingKeys, ...keys]));
    await this.saveConfig({ ...config, missingKeys: merged });
  },
};
