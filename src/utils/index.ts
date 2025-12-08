/**
 * Utility functions for the report-agent
 */

import { formatEther } from 'viem';
import { EthereumAddressSchema, AgentError, ErrorCode } from '../types';

/**
 * Validate an Ethereum address
 */
export function validateAddress(address: string): boolean {
  const result = EthereumAddressSchema.safeParse(address);
  return result.success;
}

/**
 * Format a balance from wei to ETH with proper formatting
 */
export function formatBalance(balanceWei: bigint): string {
  return `${formatEther(balanceWei)} ETH`;
}

/**
 * Truncate an address for display (0x1234...5678)
 */
export function truncateAddress(address: string, chars = 4): string {
  if (!validateAddress(address)) {
    return address;
  }
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

/**
 * Sleep for a specified number of milliseconds
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Retry a function with exponential backoff
 */
export async function retry<T>(
  fn: () => Promise<T>,
  options: {
    maxAttempts?: number;
    initialDelayMs?: number;
    maxDelayMs?: number;
    backoffMultiplier?: number;
  } = {}
): Promise<T> {
  const {
    maxAttempts = 3,
    initialDelayMs = 1000,
    maxDelayMs = 10000,
    backoffMultiplier = 2,
  } = options;

  let lastError: Error | undefined;
  let delay = initialDelayMs;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      if (attempt === maxAttempts) {
        break;
      }

      console.warn(`[retry] Attempt ${attempt} failed, retrying in ${delay}ms...`);
      await sleep(delay);
      delay = Math.min(delay * backoffMultiplier, maxDelayMs);
    }
  }

  throw new AgentError(
    ErrorCode.RPC_ERROR,
    `Failed after ${maxAttempts} attempts: ${lastError?.message}`,
    lastError
  );
}

/**
 * Safe JSON parse with type checking
 */
export function safeJsonParse<T>(json: string, fallback: T): T {
  try {
    return JSON.parse(json) as T;
  } catch {
    return fallback;
  }
}

/**
 * Create a timestamp in ISO format
 */
export function createTimestamp(): string {
  return new Date().toISOString();
}

/**
 * Convert Unix timestamp to ISO string
 */
export function unixToIso(unixTimestamp: bigint | number): string {
  return new Date(Number(unixTimestamp) * 1000).toISOString();
}
