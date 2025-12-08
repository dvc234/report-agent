/**
 * Core type definitions for the report-agent
 */

import { z } from 'zod';

// ============================================
// Input/Output Schemas
// ============================================

/**
 * Schema for Ethereum address validation
 */
export const EthereumAddressSchema = z
  .string()
  .regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid Ethereum address');

export type EthereumAddress = z.infer<typeof EthereumAddressSchema>;

/**
 * Account balance input schema
 */
export const AccountBalanceInputSchema = z.object({
  address: EthereumAddressSchema,
});

export type AccountBalanceInput = z.infer<typeof AccountBalanceInputSchema>;

/**
 * Account balance output schema
 */
export const AccountBalanceOutputSchema = z.object({
  address: z.string(),
  balance: z.string(),
  balanceFormatted: z.string(),
  network: z.string(),
});

export type AccountBalanceOutput = z.infer<typeof AccountBalanceOutputSchema>;

/**
 * Transaction count input schema
 */
export const TransactionCountInputSchema = z.object({
  address: EthereumAddressSchema,
});

export type TransactionCountInput = z.infer<typeof TransactionCountInputSchema>;

/**
 * Transaction count output schema
 */
export const TransactionCountOutputSchema = z.object({
  address: z.string(),
  transactionCount: z.number(),
  network: z.string(),
});

export type TransactionCountOutput = z.infer<typeof TransactionCountOutputSchema>;

/**
 * Block info input schema (empty - no input required)
 */
export const BlockInfoInputSchema = z.object({});

export type BlockInfoInput = z.infer<typeof BlockInfoInputSchema>;

/**
 * Block info output schema
 */
export const BlockInfoOutputSchema = z.object({
  blockNumber: z.string(),
  timestamp: z.string(),
  transactionCount: z.number(),
  network: z.string(),
});

export type BlockInfoOutput = z.infer<typeof BlockInfoOutputSchema>;

// ============================================
// Configuration Types
// ============================================

/**
 * Agent configuration from environment
 */
export interface AgentConfig {
  name: string;
  description: string;
  version: string;
  domain: string;
  port: number;
}

/**
 * Network configuration
 */
export interface NetworkConfig {
  rpcUrl: string;
  chainId: number;
  paymentsNetwork: string;
}

/**
 * Payment configuration
 */
export interface PaymentConfig {
  receivableAddress: string;
  facilitatorUrl: string;
  defaultPrice: string;
}

// ============================================
// Error Types
// ============================================

/**
 * Custom error codes for the agent
 */
export enum ErrorCode {
  INVALID_ADDRESS = 'INVALID_ADDRESS',
  RPC_ERROR = 'RPC_ERROR',
  PAYMENT_REQUIRED = 'PAYMENT_REQUIRED',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
}

/**
 * Custom error class for agent errors
 */
export class AgentError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = 'AgentError';
  }
}
