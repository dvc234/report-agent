/**
 * Configuration management for the report-agent
 */

import type { AgentConfig, NetworkConfig, PaymentConfig } from '../types';

/**
 * Get agent configuration from environment variables
 */
export function getAgentConfig(): AgentConfig {
  return {
    name: process.env.AGENT_NAME ?? 'report-agent',
    description:
      process.env.AGENT_DESCRIPTION ?? 'Autonomous agent that creates onchain reports on Base',
    version: process.env.AGENT_VERSION ?? '0.1.0',
    domain: process.env.AGENT_DOMAIN ?? 'localhost:3000',
    port: Number(process.env.PORT ?? 3000),
  };
}

/**
 * Get network configuration from environment variables
 */
export function getNetworkConfig(): NetworkConfig {
  return {
    rpcUrl: process.env.RPC_URL ?? 'https://mainnet.base.org',
    chainId: Number(process.env.CHAIN_ID ?? 8453),
    paymentsNetwork: process.env.PAYMENTS_NETWORK ?? 'base',
  };
}

/**
 * Get payment configuration from environment variables
 */
export function getPaymentConfig(): PaymentConfig {
  const receivableAddress = process.env.PAYMENTS_RECEIVABLE_ADDRESS;

  if (!receivableAddress) {
    console.warn('[config] PAYMENTS_RECEIVABLE_ADDRESS not set - payments will not work');
  }

  return {
    receivableAddress: receivableAddress ?? '',
    facilitatorUrl: process.env.FACILITATOR_URL ?? 'https://facilitator.world.fun/',
    defaultPrice: process.env.DEFAULT_PRICE ?? '1000',
  };
}

/**
 * Validate that all required configuration is present
 */
export function validateConfig(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  const paymentConfig = getPaymentConfig();
  if (!paymentConfig.receivableAddress) {
    errors.push('PAYMENTS_RECEIVABLE_ADDRESS is required for production');
  }

  const networkConfig = getNetworkConfig();
  if (!networkConfig.rpcUrl) {
    errors.push('RPC_URL is required');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Check if running in development mode
 */
export function isDevelopment(): boolean {
  return process.env.NODE_ENV !== 'production';
}

/**
 * Check if auto-registration is enabled
 */
export function isAutoRegisterEnabled(): boolean {
  return process.env.AUTO_REGISTER_IDENTITY === 'true';
}
