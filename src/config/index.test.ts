/**
 * Tests for configuration management
 */

import { describe, expect, it, beforeEach, afterEach } from 'bun:test';
import { getAgentConfig, getNetworkConfig, getPaymentConfig, validateConfig } from './index';

describe('getAgentConfig', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('should return default values when env vars not set', () => {
    delete process.env.AGENT_NAME;
    delete process.env.AGENT_DESCRIPTION;
    delete process.env.AGENT_VERSION;
    delete process.env.AGENT_DOMAIN;
    delete process.env.PORT;

    const config = getAgentConfig();

    expect(config.name).toBe('report-agent');
    expect(config.description).toBe('Autonomous agent that creates onchain reports on Base');
    expect(config.version).toBe('0.1.0');
    expect(config.domain).toBe('localhost:3000');
    expect(config.port).toBe(3000);
  });

  it('should use environment variables when set', () => {
    process.env.AGENT_NAME = 'custom-agent';
    process.env.AGENT_DESCRIPTION = 'Custom description';
    process.env.AGENT_VERSION = '1.0.0';
    process.env.AGENT_DOMAIN = 'agent.example.com';
    process.env.PORT = '8080';

    const config = getAgentConfig();

    expect(config.name).toBe('custom-agent');
    expect(config.description).toBe('Custom description');
    expect(config.version).toBe('1.0.0');
    expect(config.domain).toBe('agent.example.com');
    expect(config.port).toBe(8080);
  });
});

describe('getNetworkConfig', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('should return default mainnet values', () => {
    delete process.env.RPC_URL;
    delete process.env.CHAIN_ID;
    delete process.env.PAYMENTS_NETWORK;

    const config = getNetworkConfig();

    expect(config.rpcUrl).toBe('https://mainnet.base.org');
    expect(config.chainId).toBe(8453);
    expect(config.paymentsNetwork).toBe('base');
  });

  it('should use testnet values when configured', () => {
    process.env.RPC_URL = 'https://sepolia.base.org';
    process.env.CHAIN_ID = '84532';
    process.env.PAYMENTS_NETWORK = 'base-sepolia';

    const config = getNetworkConfig();

    expect(config.rpcUrl).toBe('https://sepolia.base.org');
    expect(config.chainId).toBe(84532);
    expect(config.paymentsNetwork).toBe('base-sepolia');
  });
});

describe('getPaymentConfig', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('should return default values', () => {
    delete process.env.PAYMENTS_RECEIVABLE_ADDRESS;
    delete process.env.FACILITATOR_URL;
    delete process.env.DEFAULT_PRICE;

    const config = getPaymentConfig();

    expect(config.receivableAddress).toBe('');
    expect(config.facilitatorUrl).toBe('https://facilitator.world.fun/');
    expect(config.defaultPrice).toBe('1000');
  });

  it('should use environment variables when set', () => {
    process.env.PAYMENTS_RECEIVABLE_ADDRESS = '0x1234567890123456789012345678901234567890';
    process.env.FACILITATOR_URL = 'https://custom-facilitator.com/';
    process.env.DEFAULT_PRICE = '5000';

    const config = getPaymentConfig();

    expect(config.receivableAddress).toBe('0x1234567890123456789012345678901234567890');
    expect(config.facilitatorUrl).toBe('https://custom-facilitator.com/');
    expect(config.defaultPrice).toBe('5000');
  });
});

describe('validateConfig', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('should return errors when required config is missing', () => {
    delete process.env.PAYMENTS_RECEIVABLE_ADDRESS;

    const result = validateConfig();

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('PAYMENTS_RECEIVABLE_ADDRESS is required for production');
  });

  it('should return valid when all required config is present', () => {
    process.env.PAYMENTS_RECEIVABLE_ADDRESS = '0x1234567890123456789012345678901234567890';
    process.env.RPC_URL = 'https://mainnet.base.org';

    const result = validateConfig();

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });
});
