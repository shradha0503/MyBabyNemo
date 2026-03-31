import { EncryptedData } from './CryptoService';

export interface EncryptedAccountData {
  index: number;
  label: string;
  derivationPath: string;
  address: string;
  encryptedPrivateKey: EncryptedData;
}

export interface EncryptedWalletData {
  version: number;
  encryptedMnemonic: EncryptedData;
  accounts: EncryptedAccountData[];
  createdAt: number;
  backedUp: boolean;
}

export interface UserPreferences {
  activeAccountIndex: number;
  activeNetworkId: string;
  autoLockTimeout: number;
  currency: string;
  language: string;
  tokenAutoDetection: boolean;
}

export interface TokenInfo {
  id: string;
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoURI?: string;
  network: string;
}

export interface ConnectedDApp {
  origin: string;
  name: string;
  icon?: string;
  connectedAt: number;
  permissions: string[];
}

/**
 * StorageService manages persistent storage of encrypted wallet data
 * and user preferences using localStorage
 */
export class StorageService {
  private static readonly WALLET_KEY = 'nemo_wallet_v1';
  private static readonly PREFERENCES_KEY = 'nemo_preferences';
  private static readonly TOKENS_KEY_PREFIX = 'nemo_tokens_';
  private static readonly DAPPS_KEY = 'nemo_connected_dapps';

  /**
   * Save encrypted wallet data to localStorage
   */
  async saveWallet(walletData: EncryptedWalletData): Promise<void> {
    try {
      const json = JSON.stringify(walletData);
      localStorage.setItem(StorageService.WALLET_KEY, json);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        throw new Error('Storage quota exceeded. Please clear old data.');
      }
      throw new Error('Failed to save wallet data');
    }
  }

  /**
   * Load encrypted wallet data from localStorage
   */
  async loadWallet(): Promise<EncryptedWalletData | null> {
    try {
      const json = localStorage.getItem(StorageService.WALLET_KEY);
      if (!json) return null;
      return JSON.parse(json) as EncryptedWalletData;
    } catch (error) {
      throw new Error('Failed to load wallet data');
    }
  }

  /**
   * Delete wallet data from localStorage
   */
  async deleteWallet(): Promise<void> {
    localStorage.removeItem(StorageService.WALLET_KEY);
  }

  /**
   * Check if wallet exists in storage
   */
  walletExists(): boolean {
    return localStorage.getItem(StorageService.WALLET_KEY) !== null;
  }

  /**
   * Save user preferences
   */
  async savePreferences(preferences: UserPreferences): Promise<void> {
    const json = JSON.stringify(preferences);
    localStorage.setItem(StorageService.PREFERENCES_KEY, json);
  }

  /**
   * Load user preferences
   */
  async loadPreferences(): Promise<UserPreferences> {
    const json = localStorage.getItem(StorageService.PREFERENCES_KEY);
    if (!json) {
      // Return default preferences
      return {
        activeAccountIndex: 0,
        activeNetworkId: 'ethereum-mainnet',
        autoLockTimeout: 30,
        currency: 'USD',
        language: 'en',
        tokenAutoDetection: true,
      };
    }
    return JSON.parse(json) as UserPreferences;
  }

  /**
   * Save token list for a specific network
   */
  async saveTokenList(network: string, tokens: TokenInfo[]): Promise<void> {
    const key = `${StorageService.TOKENS_KEY_PREFIX}${network}`;
    const json = JSON.stringify(tokens);
    localStorage.setItem(key, json);
  }

  /**
   * Load token list for a specific network
   */
  async loadTokenList(network: string): Promise<TokenInfo[]> {
    const key = `${StorageService.TOKENS_KEY_PREFIX}${network}`;
    const json = localStorage.getItem(key);
    if (!json) return [];
    return JSON.parse(json) as TokenInfo[];
  }

  /**
   * Save connected DApps list
   */
  async saveConnectedDApps(dapps: ConnectedDApp[]): Promise<void> {
    const json = JSON.stringify(dapps);
    localStorage.setItem(StorageService.DAPPS_KEY, json);
  }

  /**
   * Load connected DApps list
   */
  async loadConnectedDApps(): Promise<ConnectedDApp[]> {
    const json = localStorage.getItem(StorageService.DAPPS_KEY);
    if (!json) return [];
    return JSON.parse(json) as ConnectedDApp[];
  }

  /**
   * Get storage usage estimate
   */
  async getStorageUsage(): Promise<StorageEstimate> {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      return await navigator.storage.estimate();
    }
    return { usage: 0, quota: 0 };
  }

  /**
   * Clear all Nemo wallet data from storage
   */
  async clearAllData(): Promise<void> {
    const keys = Object.keys(localStorage);
    keys.forEach((key) => {
      if (key.startsWith('nemo_')) {
        localStorage.removeItem(key);
      }
    });
  }
}

// Export singleton instance
export const storageService = new StorageService();
