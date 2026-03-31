import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";

const NEMO_TOKEN_ADDRESS = import.meta.env.VITE_NEMO_TOKEN_ADDRESS as string;

// Minimal ERC-20 ABI — only what we need
const ERC20_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)",
];

export interface NemoTokenState {
  account: string | null;
  balance: string;
  loading: boolean;
  error: string;
  connect: () => Promise<void>;
  disconnect: () => void;
  refresh: () => Promise<void>;
}

export function useNemoToken(): NemoTokenState {
  const [account, setAccount] = useState<string | null>(null);
  const [balance, setBalance] = useState("0");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const getProvider = () => {
    if (!(window as any).ethereum) throw new Error("MetaMask not found");
    return new ethers.BrowserProvider((window as any).ethereum);
  };

  const fetchBalance = useCallback(async (addr: string) => {
    if (!NEMO_TOKEN_ADDRESS || NEMO_TOKEN_ADDRESS === "") return;
    try {
      const provider = getProvider();
      const contract = new ethers.Contract(NEMO_TOKEN_ADDRESS, ERC20_ABI, provider);
      const raw = await contract.balanceOf(addr);
      const decimals = await contract.decimals();
      setBalance(ethers.formatUnits(raw, decimals));
    } catch (e: any) {
      console.warn("Balance fetch failed:", e.message);
    }
  }, []);

  const connect = async () => {
    setLoading(true);
    setError("");
    try {
      const provider = getProvider();
      const accounts = await provider.send("eth_requestAccounts", []);
      const addr = accounts[0];
      setAccount(addr);
      localStorage.setItem("metamask_account", addr);
      await fetchBalance(addr);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const disconnect = () => {
    setAccount(null);
    setBalance("0");
    localStorage.removeItem("metamask_account");
  };

  const refresh = async () => {
    if (account) await fetchBalance(account);
  };

  // Auto-reconnect on mount
  useEffect(() => {
    const saved = localStorage.getItem("metamask_account");
    if (saved && (window as any).ethereum) {
      setAccount(saved);
      fetchBalance(saved);
    }

    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length === 0) disconnect();
      else {
        setAccount(accounts[0]);
        localStorage.setItem("metamask_account", accounts[0]);
        fetchBalance(accounts[0]);
      }
    };

    if ((window as any).ethereum) {
      (window as any).ethereum.on("accountsChanged", handleAccountsChanged);
    }
    return () => {
      if ((window as any).ethereum) {
        (window as any).ethereum.removeListener("accountsChanged", handleAccountsChanged);
      }
    };
  }, [fetchBalance]);

  return { account, balance, loading, error, connect, disconnect, refresh };
}
