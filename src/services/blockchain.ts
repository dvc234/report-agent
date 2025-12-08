/**
 * Blockchain service for interacting with Base network
 */

import { createPublicClient, http, formatEther, type PublicClient } from 'viem';
import { base, baseSepolia } from 'viem/chains';
import { getNetworkConfig } from '../config';
import { retry } from '../utils';
import type { AccountBalanceOutput, TransactionCountOutput, BlockInfoOutput } from '../types';

// Singleton client instance
let publicClient: PublicClient | null = null;

/**
 * Get or create the blockchain client
 */
export function getBlockchainClient(): PublicClient {
  if (!publicClient) {
    const config = getNetworkConfig();
    const chain = config.chainId === 84532 ? baseSepolia : base;

    publicClient = createPublicClient({
      chain,
      transport: http(config.rpcUrl),
    });
  }

  return publicClient;
}

/**
 * Get account balance for an address
 */
export async function getAccountBalance(address: `0x${string}`): Promise<AccountBalanceOutput> {
  const client = getBlockchainClient();
  const config = getNetworkConfig();

  const balance = await retry(async () => {
    return client.getBalance({ address });
  });

  return {
    address,
    balance: balance.toString(),
    balanceFormatted: `${formatEther(balance)} ETH`,
    network: config.chainId === 84532 ? 'Base Sepolia' : 'Base',
  };
}

/**
 * Get transaction count (nonce) for an address
 */
export async function getTransactionCount(
  address: `0x${string}`
): Promise<TransactionCountOutput> {
  const client = getBlockchainClient();
  const config = getNetworkConfig();

  const txCount = await retry(async () => {
    return client.getTransactionCount({ address });
  });

  return {
    address,
    transactionCount: txCount,
    network: config.chainId === 84532 ? 'Base Sepolia' : 'Base',
  };
}

/**
 * Get latest block information
 */
export async function getBlockInfo(): Promise<BlockInfoOutput> {
  const client = getBlockchainClient();
  const config = getNetworkConfig();

  const block = await retry(async () => {
    return client.getBlock();
  });

  return {
    blockNumber: block.number.toString(),
    timestamp: new Date(Number(block.timestamp) * 1000).toISOString(),
    transactionCount: block.transactions.length,
    network: config.chainId === 84532 ? 'Base Sepolia' : 'Base',
  };
}

/**
 * Check if the blockchain client is connected
 */
export async function isConnected(): Promise<boolean> {
  try {
    const client = getBlockchainClient();
    await client.getBlockNumber();
    return true;
  } catch {
    return false;
  }
}
