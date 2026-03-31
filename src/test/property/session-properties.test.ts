import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import * as fc from "fast-check";
import { SessionManager, DecryptedWalletData, DecryptedAccount } from "@/services/wallet/SessionManager";
import { ethers } from "ethers";

// Feature: nemo-crypto-wallet, Property 36: Session Activity Timeout
// Feature: nemo-crypto-wallet, Property 37: Extended Session Timeout
// Feature: nemo-crypto-wallet, Property 38: Locked Wallet Authentication Requirement
// Feature: nemo-crypto-wallet, Property 25: Session Cleanup on Logout

// ---------------------------------------------------------------------------
// Helpers / Generators
// ---------------------------------------------------------------------------

/** Build a minimal mock CryptoKey (not used for real crypto in these tests). */
function makeMockCryptoKey(): CryptoKey {
  return {} as CryptoKey;
}

/** Build a DecryptedAccount with the given index and a recognisable private key. */
function makeAccount(index: number): DecryptedAccount {
  return {
    index,
    address: `0x${"a".repeat(40)}`,
    privateKey: `0xprivkey_account_${index}`,
    publicKey: `0xpubkey_account_${index}`,
  };
}

/** Build a minimal DecryptedWalletData with `accountCount` accounts. */
function makeWalletData(accountCount: number = 1): DecryptedWalletData {
  return {
    mnemonic: "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about",
    accounts: Array.from({ length: accountCount }, (_, i) => makeAccount(i)),
    hdNode: {} as ethers.HDNodeWallet,
  };
}

/** Arbitrary for a valid session timeout in minutes (1–1440). */
const timeoutMinutesArb = fc.integer({ min: 1, max: 1440 });

/** Arbitrary for a number of accounts (1–5). */
const accountCountArb = fc.integer({ min: 1, max: 5 });

/** Arbitrary for an account index within a wallet of `count` accounts. */
const accountIndexArb = (count: number) => fc.integer({ min: 0, max: count - 1 });

// ---------------------------------------------------------------------------
// Test setup – fake timers
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

// ---------------------------------------------------------------------------
// Property 36: Session Activity Timeout
// ---------------------------------------------------------------------------

/**
 * Validates: Requirements 19.1, 19.2
 *
 * Property 36: For any active session with 30-minute timeout, if no activity
 * occurs for 30 minutes, the session SHALL be locked and decrypted keys SHALL
 * be cleared.
 */
describe("Property 36: Session Activity Timeout", () => {
  it("session is locked after the configured timeout elapses with no activity", () => {
    // Feature: nemo-crypto-wallet, Property 36: Session Activity Timeout
    fc.assert(
      fc.property(timeoutMinutesArb, (timeoutMinutes) => {
        const manager = new SessionManager();
        const walletData = makeWalletData(1);
        const key = makeMockCryptoKey();

        manager.startSession(walletData, key, timeoutMinutes);
        expect(manager.isSessionActive()).toBe(true);

        // Advance time past the timeout
        vi.advanceTimersByTime(timeoutMinutes * 60 * 1000 + 1);

        expect(manager.isSessionActive()).toBe(false);
      }),
      { numRuns: 100 }
    );
  });

  it("session remains active just before the timeout elapses", () => {
    // Feature: nemo-crypto-wallet, Property 36: Session Activity Timeout
    fc.assert(
      fc.property(timeoutMinutesArb, (timeoutMinutes) => {
        const manager = new SessionManager();
        manager.startSession(makeWalletData(), makeMockCryptoKey(), timeoutMinutes);

        // Advance to 1 ms before the timeout
        vi.advanceTimersByTime(timeoutMinutes * 60 * 1000 - 1);

        expect(manager.isSessionActive()).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  it("private keys are cleared (null) after session timeout", () => {
    // Feature: nemo-crypto-wallet, Property 36: Session Activity Timeout
    fc.assert(
      fc.property(timeoutMinutesArb, accountCountArb, (timeoutMinutes, accountCount) => {
        const manager = new SessionManager();
        const walletData = makeWalletData(accountCount);
        manager.startSession(walletData, makeMockCryptoKey(), timeoutMinutes);

        // Verify keys are accessible before timeout
        for (let i = 0; i < accountCount; i++) {
          expect(manager.getPrivateKey(i)).not.toBeNull();
        }

        vi.advanceTimersByTime(timeoutMinutes * 60 * 1000 + 1);

        // After timeout all private keys must be inaccessible
        for (let i = 0; i < accountCount; i++) {
          expect(manager.getPrivateKey(i)).toBeNull();
        }
      }),
      { numRuns: 100 }
    );
  });

  it("mnemonic is cleared (null) after session timeout", () => {
    // Feature: nemo-crypto-wallet, Property 36: Session Activity Timeout
    fc.assert(
      fc.property(timeoutMinutesArb, (timeoutMinutes) => {
        const manager = new SessionManager();
        manager.startSession(makeWalletData(), makeMockCryptoKey(), timeoutMinutes);

        expect(manager.getMnemonic()).not.toBeNull();

        vi.advanceTimersByTime(timeoutMinutes * 60 * 1000 + 1);

        expect(manager.getMnemonic()).toBeNull();
      }),
      { numRuns: 100 }
    );
  });

  it("auto-lock callback is invoked exactly once when the timeout fires", () => {
    // Feature: nemo-crypto-wallet, Property 36: Session Activity Timeout
    fc.assert(
      fc.property(timeoutMinutesArb, (timeoutMinutes) => {
        const manager = new SessionManager();
        let callCount = 0;
        manager.onAutoLock(() => { callCount++; });

        manager.startSession(makeWalletData(), makeMockCryptoKey(), timeoutMinutes);
        vi.advanceTimersByTime(timeoutMinutes * 60 * 1000 + 1);

        expect(callCount).toBe(1);
      }),
      { numRuns: 100 }
    );
  });

  it("recording activity resets the timeout so the session stays alive", () => {
    // Feature: nemo-crypto-wallet, Property 36: Session Activity Timeout
    fc.assert(
      fc.property(
        fc.integer({ min: 2, max: 60 }), // timeout in minutes
        fc.integer({ min: 1, max: 10 }),  // number of activity events
        (timeoutMinutes, activityCount) => {
          const manager = new SessionManager();
          manager.startSession(makeWalletData(), makeMockCryptoKey(), timeoutMinutes);

          const halfTimeout = (timeoutMinutes * 60 * 1000) / 2;

          // Repeatedly advance half the timeout and record activity
          for (let i = 0; i < activityCount; i++) {
            vi.advanceTimersByTime(halfTimeout);
            manager.recordActivity();
          }

          // Session should still be active because each activity reset the timer
          expect(manager.isSessionActive()).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  it("default timeout is 30 minutes when none is specified", () => {
    // Feature: nemo-crypto-wallet, Property 36: Session Activity Timeout
    fc.assert(
      fc.property(fc.constant(null), () => {
        const manager = new SessionManager();
        manager.startSession(makeWalletData(), makeMockCryptoKey()); // no timeout arg

        // 29 min 59 s → still active
        vi.advanceTimersByTime(29 * 60 * 1000 + 59 * 1000);
        expect(manager.isSessionActive()).toBe(true);

        // 1 more ms → locked
        vi.advanceTimersByTime(1001);
        expect(manager.isSessionActive()).toBe(false);
      }),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 37: Extended Session Timeout
// ---------------------------------------------------------------------------

/**
 * Validates: Requirements 19.4
 *
 * Property 37: For any session with "stay logged in" enabled, the session
 * timeout SHALL be 24 hours instead of 30 minutes.
 */
describe("Property 37: Extended Session Timeout", () => {
  const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
  const THIRTY_MINUTES_MS = 30 * 60 * 1000;

  it("session with 24-hour timeout remains active after 30 minutes", () => {
    // Feature: nemo-crypto-wallet, Property 37: Extended Session Timeout
    fc.assert(
      fc.property(fc.constant(null), () => {
        const manager = new SessionManager();
        // 24 * 60 = 1440 minutes represents "stay logged in"
        manager.startSession(makeWalletData(), makeMockCryptoKey(), 1440);

        vi.advanceTimersByTime(THIRTY_MINUTES_MS + 1);

        expect(manager.isSessionActive()).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  it("session with 24-hour timeout remains active just before 24 hours", () => {
    // Feature: nemo-crypto-wallet, Property 37: Extended Session Timeout
    fc.assert(
      fc.property(fc.constant(null), () => {
        const manager = new SessionManager();
        manager.startSession(makeWalletData(), makeMockCryptoKey(), 1440);

        vi.advanceTimersByTime(TWENTY_FOUR_HOURS_MS - 1);

        expect(manager.isSessionActive()).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  it("session with 24-hour timeout locks after 24 hours of inactivity", () => {
    // Feature: nemo-crypto-wallet, Property 37: Extended Session Timeout
    fc.assert(
      fc.property(fc.constant(null), () => {
        const manager = new SessionManager();
        manager.startSession(makeWalletData(), makeMockCryptoKey(), 1440);

        vi.advanceTimersByTime(TWENTY_FOUR_HOURS_MS + 1);

        expect(manager.isSessionActive()).toBe(false);
      }),
      { numRuns: 100 }
    );
  });

  it("24-hour timeout is strictly longer than the default 30-minute timeout", () => {
    // Feature: nemo-crypto-wallet, Property 37: Extended Session Timeout
    fc.assert(
      fc.property(fc.constant(null), () => {
        // Default session (30 min) locks after 30 min
        const defaultManager = new SessionManager();
        defaultManager.startSession(makeWalletData(), makeMockCryptoKey(), 30);
        vi.advanceTimersByTime(THIRTY_MINUTES_MS + 1);
        expect(defaultManager.isSessionActive()).toBe(false);

        // Extended session (24 h) is still alive at the same point
        const extendedManager = new SessionManager();
        extendedManager.startSession(makeWalletData(), makeMockCryptoKey(), 1440);
        // Time has already advanced 30 min + 1 ms; session should still be active
        expect(extendedManager.isSessionActive()).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  it("setAutoLockTimeout to 1440 minutes keeps session alive past 30 minutes", () => {
    // Feature: nemo-crypto-wallet, Property 37: Extended Session Timeout
    fc.assert(
      fc.property(fc.constant(null), () => {
        const manager = new SessionManager();
        manager.startSession(makeWalletData(), makeMockCryptoKey(), 30);

        // Upgrade to 24-hour timeout before the 30-minute mark
        manager.setAutoLockTimeout(1440);

        vi.advanceTimersByTime(THIRTY_MINUTES_MS + 1);

        expect(manager.isSessionActive()).toBe(true);
      }),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 38: Locked Wallet Authentication Requirement
// ---------------------------------------------------------------------------

/**
 * Validates: Requirements 19.5
 *
 * Property 38: For any locked wallet, unlock operations SHALL require either
 * valid password authentication or successful biometric authentication.
 *
 * The SessionManager enforces this by only exposing private keys and mnemonics
 * when a session is active (i.e., after successful authentication). When the
 * session is not active, all sensitive accessors return null.
 */
describe("Property 38: Locked Wallet Authentication Requirement", () => {
  it("getPrivateKey returns null when no session is active (wallet locked)", () => {
    // Feature: nemo-crypto-wallet, Property 38: Locked Wallet Authentication Requirement
    fc.assert(
      fc.property(accountCountArb, (accountCount) => {
        const manager = new SessionManager();
        // No session started – wallet is locked

        for (let i = 0; i < accountCount; i++) {
          expect(manager.getPrivateKey(i)).toBeNull();
        }
      }),
      { numRuns: 100 }
    );
  });

  it("getMnemonic returns null when no session is active (wallet locked)", () => {
    // Feature: nemo-crypto-wallet, Property 38: Locked Wallet Authentication Requirement
    fc.assert(
      fc.property(fc.constant(null), () => {
        const manager = new SessionManager();
        expect(manager.getMnemonic()).toBeNull();
      }),
      { numRuns: 100 }
    );
  });

  it("getPrivateKey returns null after session is explicitly ended", () => {
    // Feature: nemo-crypto-wallet, Property 38: Locked Wallet Authentication Requirement
    fc.assert(
      fc.property(accountCountArb, (accountCount) => {
        const manager = new SessionManager();
        const walletData = makeWalletData(accountCount);
        manager.startSession(walletData, makeMockCryptoKey(), 30);

        // Verify accessible while session is active
        for (let i = 0; i < accountCount; i++) {
          expect(manager.getPrivateKey(i)).not.toBeNull();
        }

        manager.endSession();

        // After ending the session, keys must be inaccessible
        for (let i = 0; i < accountCount; i++) {
          expect(manager.getPrivateKey(i)).toBeNull();
        }
      }),
      { numRuns: 100 }
    );
  });

  it("getMnemonic returns null after session is explicitly ended", () => {
    // Feature: nemo-crypto-wallet, Property 38: Locked Wallet Authentication Requirement
    fc.assert(
      fc.property(fc.constant(null), () => {
        const manager = new SessionManager();
        manager.startSession(makeWalletData(), makeMockCryptoKey(), 30);
        expect(manager.getMnemonic()).not.toBeNull();

        manager.endSession();
        expect(manager.getMnemonic()).toBeNull();
      }),
      { numRuns: 100 }
    );
  });

  it("sensitive data is inaccessible after timeout-triggered lock", () => {
    // Feature: nemo-crypto-wallet, Property 38: Locked Wallet Authentication Requirement
    fc.assert(
      fc.property(timeoutMinutesArb, accountCountArb, (timeoutMinutes, accountCount) => {
        const manager = new SessionManager();
        manager.startSession(makeWalletData(accountCount), makeMockCryptoKey(), timeoutMinutes);

        vi.advanceTimersByTime(timeoutMinutes * 60 * 1000 + 1);

        expect(manager.getMnemonic()).toBeNull();
        for (let i = 0; i < accountCount; i++) {
          expect(manager.getPrivateKey(i)).toBeNull();
        }
      }),
      { numRuns: 100 }
    );
  });

  it("starting a new session after lock restores access to sensitive data", () => {
    // Feature: nemo-crypto-wallet, Property 38: Locked Wallet Authentication Requirement
    fc.assert(
      fc.property(timeoutMinutesArb, (timeoutMinutes) => {
        const manager = new SessionManager();
        const walletData = makeWalletData(1);
        manager.startSession(walletData, makeMockCryptoKey(), timeoutMinutes);

        // Lock via timeout
        vi.advanceTimersByTime(timeoutMinutes * 60 * 1000 + 1);
        expect(manager.isSessionActive()).toBe(false);

        // Re-authenticate (simulate successful password/biometric auth)
        const newWalletData = makeWalletData(1);
        manager.startSession(newWalletData, makeMockCryptoKey(), timeoutMinutes);

        expect(manager.isSessionActive()).toBe(true);
        expect(manager.getMnemonic()).not.toBeNull();
        expect(manager.getPrivateKey(0)).not.toBeNull();
      }),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 25: Session Cleanup on Logout
// ---------------------------------------------------------------------------

/**
 * Validates: Requirements 12.5
 *
 * Property 25: For any active session, after logout, the session data SHALL
 * NOT contain decrypted private keys or mnemonics in memory.
 */
describe("Property 25: Session Cleanup on Logout", () => {
  it("endSession clears the mnemonic from memory", () => {
    // Feature: nemo-crypto-wallet, Property 25: Session Cleanup on Logout
    fc.assert(
      fc.property(fc.constant(null), () => {
        const manager = new SessionManager();
        manager.startSession(makeWalletData(), makeMockCryptoKey(), 30);

        expect(manager.getMnemonic()).not.toBeNull();
        manager.endSession();
        expect(manager.getMnemonic()).toBeNull();
      }),
      { numRuns: 100 }
    );
  });

  it("endSession clears all private keys from memory", () => {
    // Feature: nemo-crypto-wallet, Property 25: Session Cleanup on Logout
    fc.assert(
      fc.property(accountCountArb, (accountCount) => {
        const manager = new SessionManager();
        manager.startSession(makeWalletData(accountCount), makeMockCryptoKey(), 30);

        for (let i = 0; i < accountCount; i++) {
          expect(manager.getPrivateKey(i)).not.toBeNull();
        }

        manager.endSession();

        for (let i = 0; i < accountCount; i++) {
          expect(manager.getPrivateKey(i)).toBeNull();
        }
      }),
      { numRuns: 100 }
    );
  });

  it("isSessionActive returns false immediately after endSession", () => {
    // Feature: nemo-crypto-wallet, Property 25: Session Cleanup on Logout
    fc.assert(
      fc.property(timeoutMinutesArb, (timeoutMinutes) => {
        const manager = new SessionManager();
        manager.startSession(makeWalletData(), makeMockCryptoKey(), timeoutMinutes);
        expect(manager.isSessionActive()).toBe(true);

        manager.endSession();
        expect(manager.isSessionActive()).toBe(false);
      }),
      { numRuns: 100 }
    );
  });

  it("getSessionDuration returns 0 after endSession", () => {
    // Feature: nemo-crypto-wallet, Property 25: Session Cleanup on Logout
    fc.assert(
      fc.property(timeoutMinutesArb, (timeoutMinutes) => {
        const manager = new SessionManager();
        manager.startSession(makeWalletData(), makeMockCryptoKey(), timeoutMinutes);

        // Advance time so duration is non-zero
        vi.advanceTimersByTime(5000);

        manager.endSession();
        expect(manager.getSessionDuration()).toBe(0);
      }),
      { numRuns: 100 }
    );
  });

  it("encryption key is cleared after endSession", () => {
    // Feature: nemo-crypto-wallet, Property 25: Session Cleanup on Logout
    fc.assert(
      fc.property(fc.constant(null), () => {
        const manager = new SessionManager();
        manager.startSession(makeWalletData(), makeMockCryptoKey(), 30);

        expect(manager.getEncryptionKey()).not.toBeNull();
        manager.endSession();
        expect(manager.getEncryptionKey()).toBeNull();
      }),
      { numRuns: 100 }
    );
  });

  it("multiple consecutive logouts do not throw and leave session inactive", () => {
    // Feature: nemo-crypto-wallet, Property 25: Session Cleanup on Logout
    fc.assert(
      fc.property(fc.integer({ min: 2, max: 5 }), (logoutCount) => {
        const manager = new SessionManager();
        manager.startSession(makeWalletData(), makeMockCryptoKey(), 30);

        for (let i = 0; i < logoutCount; i++) {
          expect(() => manager.endSession()).not.toThrow();
        }

        expect(manager.isSessionActive()).toBe(false);
        expect(manager.getMnemonic()).toBeNull();
      }),
      { numRuns: 100 }
    );
  });

  it("auto-lock timer is cancelled after endSession (no spurious callbacks)", () => {
    // Feature: nemo-crypto-wallet, Property 25: Session Cleanup on Logout
    fc.assert(
      fc.property(timeoutMinutesArb, (timeoutMinutes) => {
        const manager = new SessionManager();
        let callCount = 0;
        manager.onAutoLock(() => { callCount++; });

        manager.startSession(makeWalletData(), makeMockCryptoKey(), timeoutMinutes);
        manager.endSession(); // logout before timeout

        // Advance past the original timeout
        vi.advanceTimersByTime(timeoutMinutes * 60 * 1000 + 1);

        // The auto-lock callback must NOT fire because the session was already ended
        expect(callCount).toBe(0);
      }),
      { numRuns: 100 }
    );
  });
});
