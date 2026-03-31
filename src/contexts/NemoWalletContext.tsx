import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { walletService, WalletCreationResult } from '../services/wallet/WalletService';
import { networkManager, Network } from '../services/wallet/NetworkManager';
import { transactionService, SendTransactionParams, TransactionResult } from '../services/wallet/TransactionService';
import { storageService, TokenInfo } from '../services/wallet/StorageService';
import { Account } from '../services/wallet/CryptoService';

interface NemoWalletContextType {
  // Wallet state
  isUnlocked: boolean;
  walletExists: boolean;
  accounts: Account[];
  activeAccount: Account | null;
  activeNetwork: Network;
  networks: Network[];
  balance: string;
  tokens: TokenInfo[];
  
  // Wallet actions
  createWallet: (password: string, wordCount?: 12 | 24) => Promise<WalletCreationResult>;
  importWallet: (mnemonic: string, password: string) => Promise<void>;
  unlockWallet: (password: string) => Promise<void>;
  lockWallet: () => void;
  
  // Account actions
  createAccount: (label?: string) => Promise<Account>;
  switchAccount: (accountIndex: number) => Promise<void>;
  
  // Network actions
  switchNetwork: (networkId: string) => Promise<void>;
  addCustomNetwork: (config: any) => Promise<void>;
  
  // Transaction actions
  sendTransaction: (params: SendTransactionParams) => Promise<TransactionResult>;
  sendTokenTransaction: (tokenAddress: string, to: string, amount: string) => Promise<TransactionResult>;
  
  // Token actions
  addToken: (tokenAddress: string) => Promise<void>;
  removeToken: (tokenId: string) => Promise<void>;
  
  // Balance actions
  refreshBalance: () => Promise<void>;
  
  // Utility
  getMnemonic: () => string | null;
  getTransactionUrl: (txHash: string) => string | null;
}

const NemoWalletContext = createContext<NemoWalletContextType | undefined>(undefined);

export const NemoWalletProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [walletExists, setWalletExists] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [activeAccount, setActiveAccount] = useState<Account | null>(null);
  const [activeNetwork, setActiveNetwork] = useState<Network | null>(null);
  const [networks, setNetworks] = useState<Network[]>([]);
  const [balance, setBalance] = useState('0');
  const [tokens, setTokens] = useState<TokenInfo[]>([]);

  // Initialize wallet service
  useEffect(() => {
    const init = async () => {
      await walletService.initialize();
      await networkManager.initialize();
      
      setWalletExists(walletService.walletExists());
      setIsUnlocked(walletService.isUnlocked());
      setNetworks(networkManager.getNetworks());
      setActiveNetwork(networkManager.getActiveNetwork());

      if (walletService.isUnlocked()) {
        await loadWalletData();
      }
    };

    init();

    // Listen for wallet events
    const handleLocked = () => {
      setIsUnlocked(false);
      setAccounts([]);
      setActiveAccount(null);
      setBalance('0');
    };

    const handleNetworkChanged = (event: any) => {
      setActiveNetwork(event.detail.network);
      if (activeAccount) {
        refreshBalance();
      }
    };

    const handleAccountChanged = async () => {
      const account = await walletService.getActiveAccount();
      setActiveAccount(account);
      if (account) {
        await loadBalanceForAccount(account.address);
      }
    };

    window.addEventListener('wallet:locked', handleLocked);
    window.addEventListener('wallet:networkChanged', handleNetworkChanged as EventListener);
    window.addEventListener('wallet:accountChanged', handleAccountChanged as EventListener);

    return () => {
      window.removeEventListener('wallet:locked', handleLocked);
      window.removeEventListener('wallet:networkChanged', handleNetworkChanged as EventListener);
      window.removeEventListener('wallet:accountChanged', handleAccountChanged as EventListener);
    };
  }, []);

  const loadWalletData = async () => {
    const accs = await walletService.getAccounts();
    setAccounts(accs);

    const activeAcc = await walletService.getActiveAccount();
    setActiveAccount(activeAcc);

    if (activeAcc) {
      await loadBalanceForAccount(activeAcc.address);
    }

    // Load tokens for active network
    const network = networkManager.getActiveNetwork();
    const tokenList = await storageService.loadTokenList(network.id);
    setTokens(tokenList);
  };

  const loadBalanceForAccount = async (address: string) => {
    try {
      const bal = await transactionService.getBalance(address);
      setBalance(bal);
    } catch (error) {
      console.error('Error loading balance:', error);
      setBalance('0');
    }
  };

  const createWallet = async (password: string, wordCount: 12 | 24 = 12): Promise<WalletCreationResult> => {
    const result = await walletService.createWallet(password, wordCount);
    setWalletExists(true);
    setIsUnlocked(true);
    await loadWalletData();
    return result;
  };

  const importWallet = async (mnemonic: string, password: string): Promise<void> => {
    await walletService.importWallet(mnemonic, password);
    setWalletExists(true);
    setIsUnlocked(true);
    await loadWalletData();
  };

  const unlockWallet = async (password: string): Promise<void> => {
    await walletService.unlockWallet(password);
    setIsUnlocked(true);
    await loadWalletData();
  };

  const lockWallet = () => {
    walletService.lockWallet();
    setIsUnlocked(false);
    setAccounts([]);
    setActiveAccount(null);
    setBalance('0');
  };

  const createAccount = async (label?: string): Promise<Account> => {
    const account = await walletService.createAccount(label);
    const accs = await walletService.getAccounts();
    setAccounts(accs);
    return account;
  };

  const switchAccount = async (accountIndex: number): Promise<void> => {
    await walletService.switchAccount(accountIndex);
    const account = await walletService.getActiveAccount();
    setActiveAccount(account);
    if (account) {
      await loadBalanceForAccount(account.address);
    }
  };

  const switchNetwork = async (networkId: string): Promise<void> => {
    await networkManager.switchNetwork(networkId);
    const network = networkManager.getActiveNetwork();
    setActiveNetwork(network);
    
    // Reload tokens for new network
    const tokenList = await storageService.loadTokenList(network.id);
    setTokens(tokenList);
    
    // Refresh balance
    if (activeAccount) {
      await loadBalanceForAccount(activeAccount.address);
    }
  };

  const addCustomNetwork = async (config: any): Promise<void> => {
    await networkManager.addCustomNetwork(config);
    setNetworks(networkManager.getNetworks());
  };

  const sendTransaction = async (params: SendTransactionParams): Promise<TransactionResult> => {
    if (!activeAccount) {
      throw new Error('No active account');
    }
    const result = await transactionService.sendTransaction(params, activeAccount.index);
    
    // Refresh balance after transaction
    setTimeout(() => refreshBalance(), 2000);
    
    return result;
  };

  const sendTokenTransaction = async (
    tokenAddress: string,
    to: string,
    amount: string
  ): Promise<TransactionResult> => {
    if (!activeAccount) {
      throw new Error('No active account');
    }
    const result = await transactionService.sendTokenTransaction(
      tokenAddress,
      to,
      amount,
      activeAccount.index
    );
    
    // Refresh balance after transaction
    setTimeout(() => refreshBalance(), 2000);
    
    return result;
  };

  const addToken = async (tokenAddress: string): Promise<void> => {
    if (!activeNetwork) return;

    // Validate token contract
    if (!transactionService.validateAddress(tokenAddress)) {
      throw new Error('Invalid token contract address');
    }

    // Get token metadata
    const metadata = await transactionService.getTokenMetadata(tokenAddress);

    // Create token info
    const tokenInfo: TokenInfo = {
      id: `${activeNetwork.id}-${tokenAddress}`,
      address: tokenAddress,
      symbol: metadata.symbol,
      name: metadata.name,
      decimals: metadata.decimals,
      network: activeNetwork.id,
    };

    // Add to list
    const currentTokens = await storageService.loadTokenList(activeNetwork.id);
    
    // Check if already exists
    if (currentTokens.some(t => t.address.toLowerCase() === tokenAddress.toLowerCase())) {
      throw new Error('Token already added');
    }

    currentTokens.push(tokenInfo);
    await storageService.saveTokenList(activeNetwork.id, currentTokens);
    setTokens(currentTokens);
  };

  const removeToken = async (tokenId: string): Promise<void> => {
    if (!activeNetwork) return;

    const currentTokens = await storageService.loadTokenList(activeNetwork.id);
    const filtered = currentTokens.filter(t => t.id !== tokenId);
    await storageService.saveTokenList(activeNetwork.id, filtered);
    setTokens(filtered);
  };

  const refreshBalance = async (): Promise<void> => {
    if (activeAccount) {
      await loadBalanceForAccount(activeAccount.address);
    }
  };

  const getMnemonic = (): string | null => {
    return walletService.getMnemonic();
  };

  const getTransactionUrl = (txHash: string): string | null => {
    return networkManager.getTransactionUrl(txHash);
  };

  const value: NemoWalletContextType = {
    isUnlocked,
    walletExists,
    accounts,
    activeAccount,
    activeNetwork: activeNetwork || networks[0],
    networks,
    balance,
    tokens,
    createWallet,
    importWallet,
    unlockWallet,
    lockWallet,
    createAccount,
    switchAccount,
    switchNetwork,
    addCustomNetwork,
    sendTransaction,
    sendTokenTransaction,
    addToken,
    removeToken,
    refreshBalance,
    getMnemonic,
    getTransactionUrl,
  };

  return <NemoWalletContext.Provider value={value}>{children}</NemoWalletContext.Provider>;
};

export const useNemoWallet = (): NemoWalletContextType => {
  const context = useContext(NemoWalletContext);
  if (!context) {
    throw new Error('useNemoWallet must be used within NemoWalletProvider');
  }
  return context;
};
