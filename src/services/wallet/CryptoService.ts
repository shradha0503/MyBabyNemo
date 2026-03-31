import { ethers } from 'ethers';
import * as bip39 from 'bip39';

export interface EncryptedData {
  ciphertext: string;
  iv: string;
  salt: string;
  authTag: string;
}

export interface Account {
  index: number;
  address: string;
  label: string;
  derivationPath: string;
  publicKey: string;
}

/**
 * CryptoService handles all cryptographic operations for the Nemo wallet
 * including mnemonic generation, key derivation, and encryption/decryption
 */
export class CryptoService {
  private static readonly PBKDF2_ITERATIONS = 100000;
  private static readonly SALT_LENGTH = 16;
  private static readonly IV_LENGTH = 12;
  private static readonly KEY_LENGTH = 256;

  /**
   * Generate a BIP39 mnemonic phrase
   * @param wordCount Number of words (12 or 24)
   * @returns Mnemonic phrase as string
   */
  generateMnemonic(wordCount: 12 | 24 = 12): string {
    const strength = wordCount === 12 ? 128 : 256;
    return bip39.generateMnemonic(strength);
  }

  /**
   * Validate a BIP39 mnemonic phrase
   * @param mnemonic Mnemonic phrase to validate
   * @returns True if valid, false otherwise
   */
  validateMnemonic(mnemonic: string): boolean {
    return bip39.validateMnemonic(mnemonic);
  }

  /**
   * Convert mnemonic to seed bytes
   * @param mnemonic Mnemonic phrase
   * @param passphrase Optional passphrase
   * @returns Seed as Uint8Array
   */
  async mnemonicToSeed(mnemonic: string, passphrase?: string): Promise<Uint8Array> {
    const seed = await bip39.mnemonicToSeed(mnemonic, passphrase);
    return new Uint8Array(seed);
  }

  /**
   * Derive HD wallet from seed
   * @param seed Seed bytes
   * @returns HD node wallet
   */
  deriveHDNode(seed: Uint8Array): ethers.HDNodeWallet {
    return ethers.HDNodeWallet.fromSeed(seed);
  }

  /**
   * Derive account from HD node using BIP44 path
   * @param hdNode HD node wallet
   * @param index Account index
   * @returns Account object
   */
  deriveAccount(hdNode: ethers.HDNodeWallet, index: number): Account {
    // BIP44 path: m/44'/60'/0'/0/index
    const path = `m/44'/60'/0'/0/${index}`;
    return this.deriveAccountFromPath(hdNode, path, index);
  }

  /**
   * Derive account from HD node using custom path
   * @param hdNode HD node wallet
   * @param path Derivation path
   * @param index Account index for labeling
   * @returns Account object
   */
  deriveAccountFromPath(
    hdNode: ethers.HDNodeWallet,
    path: string,
    index: number = 0
  ): Account {
    const derived = hdNode.derivePath(path);
    return {
      index,
      address: derived.address,
      label: `Account ${index + 1}`,
      derivationPath: path,
      publicKey: derived.publicKey,
    };
  }

  /**
   * Derive encryption key from password using PBKDF2
   * @param password User password
   * @param salt Salt bytes
   * @returns CryptoKey for AES-GCM
   */
  async deriveEncryptionKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
    const encoder = new TextEncoder();
    const passwordBuffer = encoder.encode(password);

    // Import password as key material
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      passwordBuffer,
      'PBKDF2',
      false,
      ['deriveBits', 'deriveKey']
    );

    // Derive AES-GCM key
    return crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt,
        iterations: CryptoService.PBKDF2_ITERATIONS,
        hash: 'SHA-256',
      },
      keyMaterial,
      { name: 'AES-GCM', length: CryptoService.KEY_LENGTH },
      false,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Encrypt data using AES-256-GCM
   * @param data Data to encrypt
   * @param key Encryption key
   * @returns Encrypted data object
   */
  async encrypt(data: string, key: CryptoKey): Promise<EncryptedData> {
    const encoder = new TextEncoder();
    const dataBuffer = encoder.encode(data);

    const iv = this.generateIV();
    const salt = this.generateSalt();

    const encryptedBuffer = await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv,
      },
      key,
      dataBuffer
    );

    // AES-GCM includes auth tag in the encrypted buffer
    const encryptedArray = new Uint8Array(encryptedBuffer);

    return {
      ciphertext: this.arrayBufferToBase64(encryptedArray),
      iv: this.arrayBufferToBase64(iv),
      salt: this.arrayBufferToBase64(salt),
      authTag: '', // GCM auth tag is included in ciphertext
    };
  }

  /**
   * Decrypt data using AES-256-GCM
   * @param encryptedData Encrypted data object
   * @param key Decryption key
   * @returns Decrypted data as string
   */
  async decrypt(encryptedData: EncryptedData, key: CryptoKey): Promise<string> {
    const ciphertext = this.base64ToArrayBuffer(encryptedData.ciphertext);
    const iv = this.base64ToArrayBuffer(encryptedData.iv);

    const decryptedBuffer = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv,
      },
      key,
      ciphertext
    );

    const decoder = new TextDecoder();
    return decoder.decode(decryptedBuffer);
  }

  /**
   * Generate cryptographically secure random salt
   * @returns Salt as Uint8Array
   */
  generateSalt(): Uint8Array {
    return crypto.getRandomValues(new Uint8Array(CryptoService.SALT_LENGTH));
  }

  /**
   * Generate cryptographically secure random IV
   * @returns IV as Uint8Array
   */
  generateIV(): Uint8Array {
    return crypto.getRandomValues(new Uint8Array(CryptoService.IV_LENGTH));
  }

  /**
   * Convert ArrayBuffer to Base64 string
   */
  arrayBufferToBase64(buffer: Uint8Array): string {
    const binary = String.fromCharCode(...buffer);
    return btoa(binary);
  }

  /**
   * Convert Base64 string to ArrayBuffer
   */
  base64ToArrayBuffer(base64: string): Uint8Array {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  /**
   * Validate password strength
   * @param password Password to validate
   * @returns True if password meets requirements
   */
  validatePassword(password: string): boolean {
    if (password.length < 8) return false;
    if (!/[A-Z]/.test(password)) return false;
    if (!/[a-z]/.test(password)) return false;
    if (!/[0-9]/.test(password)) return false;
    return true;
  }
}

// Export singleton instance
export const cryptoService = new CryptoService();
