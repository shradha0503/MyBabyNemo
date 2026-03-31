import { ethers } from 'ethers';
import { cryptoService, Account, EncryptedData } from './CryptoService';
import { storageService, EncryptedWalletData, EncryptedAccountData } from './StorageService';
import { sessionManager, DecryptedWalletData, DecryptedAccount } from './SessionManager';
import { networkManager, Network } from './NetworkManager';

export interface WalletCreationResult {
  mnemonic: string;
  accounts: Account[];
  walletId: string;
}

export interface WalletImportResult {
  accounts: Account[];
  walletId: string;
}

export interface UnlockResult {
  success: boolean;
  accounts: Account[];
}

/**
 * WalletService orchestrates all wallet operations
 * including creation, import, unlock, and account management
 */
export class WalletService {
  private isInitialized: boolean = false;

  /**
   * Initialize the wallet service
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    // Set up session event listeners
    sessionManager.onAutoLock(() => {
      console.log('Wallet auto-locked due to inactivity');
      // Emit event for UI to show lock screen
      window.dispatchEvent(new CustomEvent('wallet:locked'));
    });

    this.isInitialized = true;
  }

  /**
   * Create a new wallet with password protection
   */
  async createWallet(password: string, wordCount: 12 | 24 = 12): Promise<WalletCreationResult> {
    // Validate password
    if (!cryptoService.validatePassword(password)) {
      throw new Error(
        'Password must be at least 8 characters with uppercase, lowercase, and numbers'
      );
    }

    // Generate mnemonic
    const mnemonic = cryptoService.generateMnemonic(wordCount);

    // Convert mnemonic to seed
    const seed = await cryptoService.mnemonicToSeed(mnemonic);

    // Derive HD node
    const hdNode = cryptoService.deriveHDNode(seed);

    // Derive first account
    const account = cryptoService.deriveAccount(hdNode, 0);

    // Generate encryption key from password
    const salt = cryptoService.generateSalt();
    const encryptionKey = await cryptoService.deriveEncryptionKey(password, salt);

    // Encrypt mnemonic
    const encryptedMnemonic = await cryptoService.encrypt(mnemonic, encryptionKey);
    encryptedMnemonic.salt = cryptoService['arrayBufferToBase64'](salt);

    // Get private key for first account
    const derivedAccount = hdNode.derivePath(account.derivationPath);
    const privateKey = derivedAccount.privateKey;

    // Encrypt private key
    const encryptedPrivateKey = await cryptoService.encrypt(privateKey, encryptionKey);

    // Create encrypted account data
    const encryptedAccount: EncryptedAccountData = {
      index: 0,
      label: account.label,
      derivationPath: account.derivationPath,
      address: account.address,
      encryptedPrivateKey,
    };

    // Create wallet data
    const walletData: EncryptedWalletData = {
      version: 1,
      encryptedMnemonic,
      accounts: [encryptedAccount],
      createdAt: Date.now(),
      backedUp: false,
    };

    // Save to storage
    await storageService.saveWallet(walletData);

    // Start session
    const decryptedWalletData: DecryptedWalletData = {
      mnemonic,
      accounts: [
        {
          index: 0,
          address: account.address,
          privateKey,
          publicKey: account.publicKey,
        },
      ],
      hdNode,
    };

    sessionManager.startSession(decryptedWalletData, encryptionKey);

    return {
      mnemonic,
      accounts: [account],
      walletId: account.address,
    };
  }

  /**
   * Import existing wallet from mnemonic
   */
  async importWallet(mnemonic: string, password: string): Promise<WalletImportResult> {
    // Validate mnemonic
    if (!cryptoService.validateMnemonic(mnemonic)) {
      throw new Error('Invalid recovery phrase. Please check and try again.');
    }

    // Validate password
    if (!cryptoService.validatePassword(password)) {
      throw new Error(
        'Password must be at least 8 characters with uppercase, lowercase, and numbers'
      );
    }

    // Convert mnemonic to seed
    const seed = await cryptoService.mnemonicToSeed(mnemonic);

    // Derive HD node
    const hdNode = cryptoService.deriveHDNode(seed);

    // Derive first account
    const account = cryptoService.deriveAccount(hdNode, 0);

    // Generate encryption key from password
    const salt = cryptoService.generateSalt();
    const encryptionKey = await cryptoService.deriveEncryptionKey(password, salt);

    // Encrypt mnemonic
    const encryptedMnemonic = await cryptoService.encrypt(mnemonic, encryptionKey);
    encryptedMnemonic.salt = cryptoService['arrayBufferToBase64'](salt);

    // Get private key for first account
    const derivedAccount = hdNode.derivePath(account.derivationPath);
    const privateKey = derivedAccount.privateKey;

    // Encrypt private key
    const encryptedPrivateKey = await cryptoService.encrypt(privateKey, encryptionKey);

    // Create encrypted account data
    const encryptedAccount: EncryptedAccountData = {
      index: 0,
      label: account.label,
      derivationPath: account.derivationPath,
      address: account.address,
      encryptedPrivateKey,
    };

    // Create wallet data
    const walletData: EncryptedWalletData = {
      version: 1,
      encryptedMnemonic,
      accounts: [encryptedAccount],
      createdAt: Date.now(),
      backedUp: true, // Imported wallets are considered backed up
    };

    // Save to storage
    await storageService.saveWallet(walletData);

    // Start session
    const decryptedWalletData: DecryptedWalletData = {
      mnemonic,
      accounts: [
        {
          index: 0,
          address: account.address,
          privateKey,
          publicKey: account.publicKey,
        },
      ],
      hdNode,
    };

    sessionManager.startSession(decryptedWalletData, encryptionKey);

    return {
      accounts: [account],
      walletId: account.address,
    };
  }

  /**
   * Unlock wallet with password
   */
  async unlockWallet(password: string): Promise<UnlockResult> {
    // Load encrypted wallet data
    const walletData = await storageService.loadWallet();
    if (!walletData) {
      throw new Error('No wallet found. Please create or import a wallet.');
    }

    // Derive encryption key from password
    const salt = cryptoService['base64ToArrayBuffer'](walletData.encryptedMnemonic.salt);
    const encryptionKey = await cryptoService.deriveEncryptionKey(password, salt);

    try {
      // Decrypt mnemonic
      const mnemonic = await cryptoService.decrypt(walletData.encryptedMnemonic, encryptionKey);

      // Derive HD node
      const seed = await cryptoService.mnemonicToSeed(mnemonic);
      const hdNode = cryptoService.deriveHDNode(seed);

      // Decrypt all accounts
      const decryptedAccounts: DecryptedAccount[] = [];
      for (const encAccount of walletData.accounts) {
        const privateKey = await cryptoService.decrypt(
          encAccount.encryptedPrivateKey,
          encryptionKey
        );
        const wallet = new ethers.Wallet(privateKey);

        decryptedAccounts.push({
          index: encAccount.index,
          address: encAccount.address,
          privateKey,
          publicKey: wallet.signingKey.publicKey,
        });
      }

      // Start session
      const decryptedWalletData: DecryptedWalletData = {
        mnemonic,
        accounts: decryptedAccounts,
        hdNode,
      };

      sessionManager.startSession(decryptedWalletData, encryptionKey);

      // Convert to Account format
      const accounts: Account[] = walletData.accounts.map((acc) => ({
        index: acc.index,
        address: acc.address,
        label: acc.label,
        derivationPath: acc.derivationPath,
        publicKey: decryptedAccounts.find((da) => da.index === acc.index)?.publicKey || '',
      }));

      return {
        success: true,
        accounts,
      };
    } catch (error) {
      throw new Error('Incorrect password. Please try again.');
    }
  }

  /**
   * Lock wallet and clear session
   */
  lockWallet(): void {
    sessionManager.endSession();
    window.dispatchEvent(new CustomEvent('wallet:locked'));
  }

  /**
   * Check if wallet is unlocked
   */
  isUnlocked(): boolean {
    return sessionManager.isSessionActive();
  }

  /**
   * Check if wallet exists
   */
  walletExists(): boolean {
    return storageService.walletExists();
  }

  /**
   * Create a new account (derive next address)
   */
  async createAccount(label?: string): Promise<Account> {
    if (!this.isUnlocked()) {
      throw new Error('Wallet is locked. Please unlock first.');
    }

    const hdNode = sessionManager.getHDNode();
    if (!hdNode) {
      throw new Error('HD node not available');
    }

    // Load current wallet data
    const walletData = await storageService.loadWallet();
    if (!walletData) {
      throw new Error('Wallet data not found');
    }

    // Get next account index
    const nextIndex = walletData.accounts.length;

    // Derive new account
    const account = cryptoService.deriveAccount(hdNode, nextIndex);
    if (label) {
      account.label = label;
    }

    // Get private key
    const derivedAccount = hdNode.derivePath(account.derivationPath);
    const privateKey = derivedAccount.privateKey;

    // Encrypt private key
    const encryptionKey = sessionManager.getEncryptionKey();
    if (!encryptionKey) {
      throw new Error('Encryption key not available');
    }

    const encryptedPrivateKey = await cryptoService.encrypt(privateKey, encryptionKey);

    // Add to wallet data
    const encryptedAccount: EncryptedAccountData = {
      index: nextIndex,
      label: account.label,
      derivationPath: account.derivationPath,
      address: account.address,
      encryptedPrivateKey,
    };

    walletData.accounts.push(encryptedAccount);
    await storageService.saveWallet(walletData);

    return account;
  }

  /**
   * Get all accounts
   */
  async getAccounts(): Promise<Account[]> {
    const walletData = await storageService.loadWallet();
    if (!walletData) return [];

    return walletData.accounts.map((acc) => ({
      index: acc.index,
      address: acc.address,
      label: acc.label,
      derivationPath: acc.derivationPath,
      publicKey: '', // Public key not stored in encrypted data
    }));
  }

  /**
   * Get active account
   */
  async getActiveAccount(): Promise<Account | null> {
    const preferences = await storageService.loadPreferences();
    const accounts = await this.getAccounts();
    return accounts.find((acc) => acc.index === preferences.activeAccountIndex) || null;
  }

  /**
   * Switch active account
   */
  async switchAccount(accountIndex: number): Promise<void> {
    const preferences = await storageService.loadPreferences();
    preferences.activeAccountIndex = accountIndex;
    await storageService.savePreferences(preferences);
    window.dispatchEvent(new CustomEvent('wallet:accountChanged', { detail: { accountIndex } }));
  }

  /**
   * Rename account
   */
  async renameAccount(accountIndex: number, label: string): Promise<void> {
    const walletData = await storageService.loadWallet();
    if (!walletData) {
      throw new Error('Wallet data not found');
    }

    const account = walletData.accounts.find((acc) => acc.index === accountIndex);
    if (!account) {
      throw new Error('Account not found');
    }

    account.label = label;
    await storageService.saveWallet(walletData);
  }

  /**
   * Get mnemonic phrase (requires unlocked wallet)
   */
  getMnemonic(): string | null {
    if (!this.isUnlocked()) {
      throw new Error('Wallet is locked. Please unlock first.');
    }
    return sessionManager.getMnemonic();
  }

  /**
   * Mark wallet as backed up
   */
  async markAsBackedUp(): Promise<void> {
    const walletData = await storageService.loadWallet();
    if (!walletData) {
      throw new Error('Wallet data not found');
    }

    walletData.backedUp = true;
    await storageService.saveWallet(walletData);
  }

  /**
   * Get native token balance for an account on a network (Task 4.9)
   */
  async getBalance(accountAddress: string, network: Network): Promise<bigint> {
    const provider = networkManager.getProvider(network.id);
    const balance = await provider.getBalance(accountAddress);
    return balance;
  }

  /**
   * Get ERC-20 token balance for an account on a network (Task 4.10)
   */
  async getTokenBalance(
    accountAddress: string,
    tokenAddress: string,
    network: Network
  ): Promise<bigint> {
    const provider = networkManager.getProvider(network.id);
    // Minimal ERC-20 ABI for balanceOf
    const erc20Abi = ['function balanceOf(address owner) view returns (uint256)'];
    const contract = new ethers.Contract(tokenAddress, erc20Abi, provider);
    const balance: bigint = await contract.balanceOf(accountAddress);
    return balance;
  }
}

// Export singleton instance
export const walletService = new WalletService();
