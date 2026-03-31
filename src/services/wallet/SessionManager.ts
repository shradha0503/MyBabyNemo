import { ethers } from 'ethers';

export interface DecryptedAccount {
  index: number;
  address: string;
  privateKey: string;
  publicKey: string;
}

export interface DecryptedWalletData {
  mnemonic: string;
  accounts: DecryptedAccount[];
  hdNode: ethers.HDNodeWallet;
}

/**
 * SessionManager manages authenticated wallet sessions
 * and handles automatic locking based on inactivity
 */
export class SessionManager {
  private sessionData: DecryptedWalletData | null = null;
  private encryptionKey: CryptoKey | null = null;
  private sessionStartTime: number = 0;
  private lastActivityTime: number = 0;
  private autoLockTimer: NodeJS.Timeout | null = null;
  private autoLockTimeout: number = 30; // minutes
  private sessionExpiredCallbacks: Array<() => void> = [];
  private autoLockCallbacks: Array<() => void> = [];

  /**
   * Start a new session with decrypted wallet data
   */
  startSession(
    decryptedWallet: DecryptedWalletData,
    encryptionKey: CryptoKey,
    timeout: number = 30
  ): void {
    this.sessionData = decryptedWallet;
    this.encryptionKey = encryptionKey;
    this.sessionStartTime = Date.now();
    this.lastActivityTime = Date.now();
    this.autoLockTimeout = timeout;

    // Start auto-lock timer
    this.resetAutoLockTimer();

    // Listen for tab close/refresh
    window.addEventListener('beforeunload', this.handleBeforeUnload);
  }

  /**
   * End the current session and clear sensitive data
   */
  endSession(): void {
    // Clear sensitive data from memory
    if (this.sessionData) {
      this.sessionData.mnemonic = '';
      this.sessionData.accounts.forEach((account) => {
        account.privateKey = '';
      });
      this.sessionData = null;
    }

    this.encryptionKey = null;
    this.sessionStartTime = 0;
    this.lastActivityTime = 0;

    // Clear auto-lock timer
    if (this.autoLockTimer) {
      clearTimeout(this.autoLockTimer);
      this.autoLockTimer = null;
    }

    // Remove event listener
    window.removeEventListener('beforeunload', this.handleBeforeUnload);
  }

  /**
   * Check if session is currently active
   */
  isSessionActive(): boolean {
    return this.sessionData !== null;
  }

  /**
   * Get session duration in milliseconds
   */
  getSessionDuration(): number {
    if (!this.isSessionActive()) return 0;
    return Date.now() - this.sessionStartTime;
  }

  /**
   * Record user activity to prevent auto-lock
   */
  recordActivity(): void {
    if (!this.isSessionActive()) return;
    this.lastActivityTime = Date.now();
    this.resetAutoLockTimer();
  }

  /**
   * Get last activity timestamp
   */
  getLastActivityTime(): number {
    return this.lastActivityTime;
  }

  /**
   * Set auto-lock timeout in minutes
   */
  setAutoLockTimeout(minutes: number): void {
    this.autoLockTimeout = minutes;
    if (this.isSessionActive()) {
      this.resetAutoLockTimer();
    }
  }

  /**
   * Get private key for a specific account
   */
  getPrivateKey(accountIndex: number): string | null {
    if (!this.sessionData) return null;
    const account = this.sessionData.accounts.find((a) => a.index === accountIndex);
    return account?.privateKey || null;
  }

  /**
   * Get mnemonic phrase
   */
  getMnemonic(): string | null {
    return this.sessionData?.mnemonic || null;
  }

  /**
   * Get HD node
   */
  getHDNode(): ethers.HDNodeWallet | null {
    return this.sessionData?.hdNode || null;
  }

  /**
   * Get encryption key
   */
  getEncryptionKey(): CryptoKey | null {
    return this.encryptionKey;
  }

  /**
   * Register callback for session expired event
   */
  onSessionExpired(callback: () => void): void {
    this.sessionExpiredCallbacks.push(callback);
  }

  /**
   * Register callback for auto-lock event
   */
  onAutoLock(callback: () => void): void {
    this.autoLockCallbacks.push(callback);
  }

  /**
   * Reset auto-lock timer
   */
  private resetAutoLockTimer(): void {
    if (this.autoLockTimer) {
      clearTimeout(this.autoLockTimer);
    }

    const timeoutMs = this.autoLockTimeout * 60 * 1000;
    this.autoLockTimer = setTimeout(() => {
      this.handleAutoLock();
    }, timeoutMs);
  }

  /**
   * Handle auto-lock timeout
   */
  private handleAutoLock(): void {
    this.endSession();
    this.autoLockCallbacks.forEach((callback) => callback());
  }

  /**
   * Handle browser tab close/refresh
   */
  private handleBeforeUnload = (): void => {
    this.endSession();
  };
}

// Export singleton instance
export const sessionManager = new SessionManager();
