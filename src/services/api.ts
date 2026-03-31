const API_BASE_URL = 'http://localhost:5000/api';

// Helper function for API calls
const apiCall = async (endpoint: string, options: RequestInit = {}) => {
  const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'API request failed');
  }

  return response.json();
};

// Auth APIs
export const authAPI = {
  register: (data: { name: string; email: string; password: string }) =>
    apiCall('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  login: (data: { email: string; password: string }) =>
    apiCall('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  verify: () => apiCall('/auth/verify'),
};

// User APIs
export const userAPI = {
  getProfile: (userId: number) => apiCall(`/users/${userId}`),
  
  updateProfile: (userId: number, data: { name: string; email: string }) =>
    apiCall(`/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};

// Token APIs
export const tokenAPI = {
  getAll: () => apiCall('/tokens'),
  
  getBySymbol: (symbol: string) => apiCall(`/tokens/${symbol}`),
  
  getPriceHistory: (tokenId: number) => apiCall(`/tokens/${tokenId}/history`),
};

// Wallet APIs
export const walletAPI = {
  getUserWallets: (userId: number) => apiCall(`/wallets/user/${userId}`),
  
  createWallet: (data: { user_id: number; blockchain: string; address: string }) =>
    apiCall('/wallets', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  getBalance: (walletId: number) => apiCall(`/wallets/${walletId}/balance`),
};

// Transaction APIs
export const transactionAPI = {
  getUserTransactions: (userId: number, limit = 50, offset = 0) =>
    apiCall(`/transactions/user/${userId}?limit=${limit}&offset=${offset}`),
  
  getByHash: (hash: string) => apiCall(`/transactions/${hash}`),
  
  create: (data: any) =>
    apiCall('/transactions', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// NFT APIs
export const nftAPI = {
  getAll: (params?: { blockchain?: string; collection?: string; is_listed?: boolean }) => {
    const queryParams = new URLSearchParams();
    if (params?.blockchain) queryParams.append('blockchain', params.blockchain);
    if (params?.collection) queryParams.append('collection', params.collection);
    if (params?.is_listed !== undefined) queryParams.append('is_listed', String(params.is_listed));
    
    return apiCall(`/nfts?${queryParams.toString()}`);
  },
  
  getById: (nftId: number) => apiCall(`/nfts/${nftId}`),
  
  getUserNFTs: (userId: number) => apiCall(`/nfts/user/${userId}`),
  
  buy: (data: { user_id: number; nft_id: number; wallet_id: number; purchase_price: number }) =>
    apiCall('/nfts/buy', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// Swap APIs
export const swapAPI = {
  getUserSwaps: (userId: number) => apiCall(`/swaps/user/${userId}`),
  
  getExchangeRate: (fromSymbol: string, toSymbol: string) =>
    apiCall(`/swaps/rate/${fromSymbol}/${toSymbol}`),
  
  createSwap: (data: any) =>
    apiCall('/swaps', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

export default {
  auth: authAPI,
  user: userAPI,
  token: tokenAPI,
  wallet: walletAPI,
  transaction: transactionAPI,
  nft: nftAPI,
  swap: swapAPI,
};
