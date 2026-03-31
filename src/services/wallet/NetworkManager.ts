import { ethers } from 'ethers';
import { storageService } from './StorageService';

export interface Network {
  id: string;
  name: string;
  chainId: number;
  rpcUrl: string;
  currencySymbol: string;
  blockExplorerUrl?: string;
  isTestnet: boolean;
  isCustom: boolean;
}

export interface CustomNetworkConfig {
  name: string;
  rpcUrl: string;
  chainId: number;
  currencySymbol: string;
  blockExplorerUrl?: string;
}

/**
 * NetworkManager handles blockchain network configurations and RPC connections
 */
export class NetworkManager {
  private networks: Network[] = [];
  private activeNetworkId: string = 'ethereum-mainnet';
  private providers: Map<string, ethers.JsonRpcProvider> = new Map();

  // Default networks
  private readonly DEFAULT_NETWORKS: Network[] = [
    {
      id: 'ethereum-mainnet',
      name: 'Ethereum Mainnet',
      chainId: 1,
      rpcUrl: 'https://eth.llamarpc.com',
      currencySymbol: 'ETH',
      blockExplorerUrl: 'https://etherscan.io',
      isTestnet: false,
      isCustom: false,
    },
    {
      id: 'polygon-mainnet',
      name: 'Polygon',
      chainId: 137,
      rpcUrl: 'https://polygon-rpc.com',
      currencySymbol: 'MATIC',
      blockExplorerUrl: 'https://polygonscan.com',
      isTestnet: false,
      isCustom: false,
    },
    {
      id: 'bsc-mainnet',
      name: 'BNB Smart Chain',
      chainId: 56,
      rpcUrl: 'https://bsc-dataseed.binance.org',
      currencySymbol: 'BNB',
      blockExplorerUrl: 'https://bscscan.com',
      isTestnet: false,
      isCustom: false,
    },
    {
      id: 'sepolia-testnet',
      name: 'Sepolia Testnet',
      chainId: 11155111,
      rpcUrl: 'https://rpc.sepolia.org',
      currencySymbol: 'ETH',
      blockExplorerUrl: 'https://sepolia.etherscan.io',
      isTestnet: true,
      isCustom: false,
    },
    {
      id: 'arbitrum-mainnet',
      name: 'Arbitrum One',
      chainId: 42161,
      rpcUrl: 'https://arb1.arbitrum.io/rpc',
      currencySymbol: 'ETH',
      blockExplorerUrl: 'https://arbiscan.io',
      isTestnet: false,
      isCustom: false,
    },
    {
      id: 'optimism-mainnet',
      name: 'Optimism',
      chainId: 10,
      rpcUrl: 'https://mainnet.optimism.io',
      currencySymbol: 'ETH',
      blockExplorerUrl: 'https://optimistic.etherscan.io',
      isTestnet: false,
      isCustom: false,
    },
  ];

  constructor() {
    this.networks = [...this.DEFAULT_NETWORKS];
  }

  /**
   * Initialize network manager and load saved networks
   */
  async initialize(): Promise<void> {
    const preferences = await storageService.loadPreferences();
    this.activeNetworkId = preferences.activeNetworkId;

    // Load custom networks from storage
    const customNetworksJson = localStorage.getItem('nemo_custom_networks');
    if (customNetworksJson) {
      const customNetworks = JSON.parse(customNetworksJson) as Network[];
      this.networks.push(...customNetworks);
    }
  }

  /**
   * Get all available networks
   */
  getNetworks(): Network[] {
    return [...this.networks];
  }

  /**
   * Get currently active network
   */
  getActiveNetwork(): Network {
    const network = this.networks.find((n) => n.id === this.activeNetworkId);
    if (!network) {
      return this.networks[0]; // Fallback to first network
    }
    return network;
  }

  /**
   * Switch to a different network
   */
  async switchNetwork(networkId: string): Promise<void> {
    const network = this.networks.find((n) => n.id === networkId);
    if (!network) {
      throw new Error(`Network ${networkId} not found`);
    }

    this.activeNetworkId = networkId;

    // Save to preferences
    const preferences = await storageService.loadPreferences();
    preferences.activeNetworkId = networkId;
    await storageService.savePreferences(preferences);

    // Emit network changed event
    window.dispatchEvent(
      new CustomEvent('wallet:networkChanged', {
        detail: { network },
      })
    );
  }

  /**
   * Add a custom network
   */
  async addCustomNetwork(config: CustomNetworkConfig): Promise<void> {
    // Test RPC connection first
    const isValid = await this.testRPCConnection(config.rpcUrl);
    if (!isValid) {
      throw new Error('Cannot connect to RPC endpoint. Please check the URL.');
    }

    // Check if network with same chain ID already exists
    const existing = this.networks.find((n) => n.chainId === config.chainId);
    if (existing && !existing.isCustom) {
      throw new Error(`A network with chain ID ${config.chainId} already exists`);
    }

    // Create network ID
    const networkId = `custom-${config.chainId}`;

    const network: Network = {
      id: networkId,
      name: config.name,
      chainId: config.chainId,
      rpcUrl: config.rpcUrl,
      currencySymbol: config.currencySymbol,
      blockExplorerUrl: config.blockExplorerUrl,
      isTestnet: false,
      isCustom: true,
    };

    this.networks.push(network);

    // Save custom networks
    await this.saveCustomNetworks();
  }

  /**
   * Remove a custom network
   */
  async removeNetwork(networkId: string): Promise<void> {
    const network = this.networks.find((n) => n.id === networkId);
    if (!network) {
      throw new Error('Network not found');
    }

    if (!network.isCustom) {
      throw new Error('Cannot remove default networks');
    }

    this.networks = this.networks.filter((n) => n.id !== networkId);

    // If active network was removed, switch to default
    if (this.activeNetworkId === networkId) {
      await this.switchNetwork('ethereum-mainnet');
    }

    // Save custom networks
    await this.saveCustomNetworks();
  }

  /**
   * Get RPC provider for a network
   */
  getProvider(networkId?: string): ethers.JsonRpcProvider {
    const id = networkId || this.activeNetworkId;
    
    // Check if provider already exists
    if (this.providers.has(id)) {
      return this.providers.get(id)!;
    }

    // Create new provider
    const network = this.networks.find((n) => n.id === id);
    if (!network) {
      throw new Error(`Network ${id} not found`);
    }

    const provider = new ethers.JsonRpcProvider(network.rpcUrl);
    this.providers.set(id, provider);

    return provider;
  }

  /**
   * Test RPC connection
   */
  async testRPCConnection(rpcUrl: string): Promise<boolean> {
    try {
      const provider = new ethers.JsonRpcProvider(rpcUrl);
      await provider.getBlockNumber();
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get chain ID for a network
   */
  getChainId(networkId?: string): number {
    const id = networkId || this.activeNetworkId;
    const network = this.networks.find((n) => n.id === id);
    return network?.chainId || 1;
  }

  /**
   * Get block explorer URL for a network
   */
  getBlockExplorerUrl(networkId?: string): string | null {
    const id = networkId || this.activeNetworkId;
    const network = this.networks.find((n) => n.id === id);
    return network?.blockExplorerUrl || null;
  }

  /**
   * Get transaction URL in block explorer
   */
  getTransactionUrl(txHash: string, networkId?: string): string | null {
    const explorerUrl = this.getBlockExplorerUrl(networkId);
    if (!explorerUrl) return null;
    return `${explorerUrl}/tx/${txHash}`;
  }

  /**
   * Get address URL in block explorer
   */
  getAddressUrl(address: string, networkId?: string): string | null {
    const explorerUrl = this.getBlockExplorerUrl(networkId);
    if (!explorerUrl) return null;
    return `${explorerUrl}/address/${address}`;
  }

  /**
   * Save custom networks to storage
   */
  private async saveCustomNetworks(): Promise<void> {
    const customNetworks = this.networks.filter((n) => n.isCustom);
    localStorage.setItem('nemo_custom_networks', JSON.stringify(customNetworks));
  }

  /**
   * Get network by chain ID
   */
  getNetworkByChainId(chainId: number): Network | null {
    return this.networks.find((n) => n.chainId === chainId) || null;
  }
}

// Export singleton instance
export const networkManager = new NetworkManager();
