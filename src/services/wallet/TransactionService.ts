import { ethers } from 'ethers';
import { networkManager } from './NetworkManager';
import { sessionManager } from './SessionManager';
import { walletService } from './WalletService';

export interface SendTransactionParams {
  to: string;
  value?: string;
  data?: string;
  gasLimit?: string;
  maxFeePerGas?: string;
  maxPriorityFeePerGas?: string;
  gasPrice?: string;
}

export interface TransactionResult {
  hash: string;
  from: string;
  to: string;
  value: string;
  gasLimit: string;
  gasPrice?: string;
  maxFeePerGas?: string;
  maxPriorityFeePerGas?: string;
}

export interface GasEstimate {
  gasLimit: string;
  maxFeePerGas: string;
  maxPriorityFeePerGas: string;
  totalCost: string;
}

/**
 * TransactionService handles transaction building, signing, and broadcasting
 */
export class TransactionService {
  // ERC-20 Transfer function signature
  private readonly ERC20_TRANSFER_ABI = [
    'function transfer(address to, uint256 amount) returns (bool)',
    'function balanceOf(address owner) view returns (uint256)',
    'function decimals() view returns (uint8)',
    'function symbol() view returns (string)',
    'function name() view returns (string)',
  ];

  /**
   * Get balance for native currency
   */
  async getBalance(address: string): Promise<string> {
    const provider = networkManager.getProvider();
    const balance = await provider.getBalance(address);
    return ethers.formatEther(balance);
  }

  /**
   * Get balance for ERC-20 token
   */
  async getTokenBalance(address: string, tokenAddress: string): Promise<string> {
    const provider = networkManager.getProvider();
    const contract = new ethers.Contract(tokenAddress, this.ERC20_TRANSFER_ABI, provider);
    
    try {
      const balance = await contract.balanceOf(address);
      const decimals = await contract.decimals();
      return ethers.formatUnits(balance, decimals);
    } catch (error) {
      console.error('Error fetching token balance:', error);
      return '0';
    }
  }

  /**
   * Get token metadata
   */
  async getTokenMetadata(tokenAddress: string): Promise<{
    name: string;
    symbol: string;
    decimals: number;
  }> {
    const provider = networkManager.getProvider();
    const contract = new ethers.Contract(tokenAddress, this.ERC20_TRANSFER_ABI, provider);

    const [name, symbol, decimals] = await Promise.all([
      contract.name(),
      contract.symbol(),
      contract.decimals(),
    ]);

    return { name, symbol, decimals };
  }

  /**
   * Estimate gas for a transaction
   */
  async estimateGas(params: SendTransactionParams, fromAddress: string): Promise<GasEstimate> {
    const provider = networkManager.getProvider();

    // Estimate gas limit
    const gasLimit = await provider.estimateGas({
      from: fromAddress,
      to: params.to,
      value: params.value ? ethers.parseEther(params.value) : undefined,
      data: params.data,
    });

    // Get fee data (EIP-1559)
    const feeData = await provider.getFeeData();

    const maxFeePerGas = feeData.maxFeePerGas || ethers.parseUnits('50', 'gwei');
    const maxPriorityFeePerGas = feeData.maxPriorityFeePerGas || ethers.parseUnits('2', 'gwei');

    // Calculate total cost
    const totalGasCost = gasLimit * maxFeePerGas;
    const transactionValue = params.value ? ethers.parseEther(params.value) : 0n;
    const totalCost = totalGasCost + transactionValue;

    return {
      gasLimit: gasLimit.toString(),
      maxFeePerGas: ethers.formatUnits(maxFeePerGas, 'gwei'),
      maxPriorityFeePerGas: ethers.formatUnits(maxPriorityFeePerGas, 'gwei'),
      totalCost: ethers.formatEther(totalCost),
    };
  }

  /**
   * Send native currency transaction
   */
  async sendTransaction(params: SendTransactionParams, accountIndex: number = 0): Promise<TransactionResult> {
    if (!sessionManager.isSessionActive()) {
      throw new Error('Wallet is locked. Please unlock first.');
    }

    // Get private key
    const privateKey = sessionManager.getPrivateKey(accountIndex);
    if (!privateKey) {
      throw new Error('Private key not found for account');
    }

    // Create wallet instance
    const provider = networkManager.getProvider();
    const wallet = new ethers.Wallet(privateKey, provider);

    // Validate address
    if (!ethers.isAddress(params.to)) {
      throw new Error('Invalid recipient address');
    }

    // Build transaction
    const tx: ethers.TransactionRequest = {
      to: params.to,
      value: params.value ? ethers.parseEther(params.value) : undefined,
      data: params.data,
    };

    // Add gas parameters if provided
    if (params.gasLimit) {
      tx.gasLimit = BigInt(params.gasLimit);
    }

    if (params.maxFeePerGas && params.maxPriorityFeePerGas) {
      tx.maxFeePerGas = ethers.parseUnits(params.maxFeePerGas, 'gwei');
      tx.maxPriorityFeePerGas = ethers.parseUnits(params.maxPriorityFeePerGas, 'gwei');
    } else if (params.gasPrice) {
      tx.gasPrice = ethers.parseUnits(params.gasPrice, 'gwei');
    }

    // Send transaction
    const txResponse = await wallet.sendTransaction(tx);

    return {
      hash: txResponse.hash,
      from: txResponse.from,
      to: txResponse.to || '',
      value: ethers.formatEther(txResponse.value),
      gasLimit: txResponse.gasLimit.toString(),
      maxFeePerGas: txResponse.maxFeePerGas
        ? ethers.formatUnits(txResponse.maxFeePerGas, 'gwei')
        : undefined,
      maxPriorityFeePerGas: txResponse.maxPriorityFeePerGas
        ? ethers.formatUnits(txResponse.maxPriorityFeePerGas, 'gwei')
        : undefined,
      gasPrice: txResponse.gasPrice ? ethers.formatUnits(txResponse.gasPrice, 'gwei') : undefined,
    };
  }

  /**
   * Send ERC-20 token transaction
   */
  async sendTokenTransaction(
    tokenAddress: string,
    toAddress: string,
    amount: string,
    accountIndex: number = 0
  ): Promise<TransactionResult> {
    if (!sessionManager.isSessionActive()) {
      throw new Error('Wallet is locked. Please unlock first.');
    }

    // Get private key
    const privateKey = sessionManager.getPrivateKey(accountIndex);
    if (!privateKey) {
      throw new Error('Private key not found for account');
    }

    // Create wallet instance
    const provider = networkManager.getProvider();
    const wallet = new ethers.Wallet(privateKey, provider);

    // Validate addresses
    if (!ethers.isAddress(tokenAddress)) {
      throw new Error('Invalid token contract address');
    }
    if (!ethers.isAddress(toAddress)) {
      throw new Error('Invalid recipient address');
    }

    // Create contract instance
    const contract = new ethers.Contract(tokenAddress, this.ERC20_TRANSFER_ABI, wallet);

    // Get token decimals
    const decimals = await contract.decimals();

    // Parse amount
    const amountWei = ethers.parseUnits(amount, decimals);

    // Send transaction
    const txResponse = await contract.transfer(toAddress, amountWei);

    return {
      hash: txResponse.hash,
      from: wallet.address,
      to: tokenAddress,
      value: amount,
      gasLimit: txResponse.gasLimit.toString(),
      maxFeePerGas: txResponse.maxFeePerGas
        ? ethers.formatUnits(txResponse.maxFeePerGas, 'gwei')
        : undefined,
      maxPriorityFeePerGas: txResponse.maxPriorityFeePerGas
        ? ethers.formatUnits(txResponse.maxPriorityFeePerGas, 'gwei')
        : undefined,
    };
  }

  /**
   * Sign a message
   */
  async signMessage(message: string, accountIndex: number = 0): Promise<string> {
    if (!sessionManager.isSessionActive()) {
      throw new Error('Wallet is locked. Please unlock first.');
    }

    const privateKey = sessionManager.getPrivateKey(accountIndex);
    if (!privateKey) {
      throw new Error('Private key not found for account');
    }

    const wallet = new ethers.Wallet(privateKey);
    return await wallet.signMessage(message);
  }

  /**
   * Sign typed data (EIP-712)
   */
  async signTypedData(
    domain: ethers.TypedDataDomain,
    types: Record<string, ethers.TypedDataField[]>,
    value: Record<string, any>,
    accountIndex: number = 0
  ): Promise<string> {
    if (!sessionManager.isSessionActive()) {
      throw new Error('Wallet is locked. Please unlock first.');
    }

    const privateKey = sessionManager.getPrivateKey(accountIndex);
    if (!privateKey) {
      throw new Error('Private key not found for account');
    }

    const wallet = new ethers.Wallet(privateKey);
    return await wallet.signTypedData(domain, types, value);
  }

  /**
   * Get transaction receipt
   */
  async getTransactionReceipt(txHash: string): Promise<ethers.TransactionReceipt | null> {
    const provider = networkManager.getProvider();
    return await provider.getTransactionReceipt(txHash);
  }

  /**
   * Wait for transaction confirmation
   */
  async waitForTransaction(txHash: string, confirmations: number = 1): Promise<ethers.TransactionReceipt | null> {
    const provider = networkManager.getProvider();
    return await provider.waitForTransaction(txHash, confirmations);
  }

  /**
   * Get transaction by hash
   */
  async getTransaction(txHash: string): Promise<ethers.TransactionResponse | null> {
    const provider = networkManager.getProvider();
    return await provider.getTransaction(txHash);
  }

  /**
   * Validate address format
   */
  validateAddress(address: string): boolean {
    return ethers.isAddress(address);
  }

  /**
   * Format address with checksum
   */
  formatAddress(address: string): string {
    try {
      return ethers.getAddress(address);
    } catch {
      return address;
    }
  }
}

// Export singleton instance
export const transactionService = new TransactionService();
