/**
 * Tests for type definitions and schemas
 */

import { describe, expect, it } from 'bun:test';
import * as fc from 'fast-check';
import {
  EthereumAddressSchema,
  AccountBalanceInputSchema,
  TransactionCountInputSchema,
  BlockInfoInputSchema,
  AgentError,
  ErrorCode,
} from './index';

describe('EthereumAddressSchema', () => {
  it('should accept valid addresses', () => {
    const validAddresses = [
      '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0',
      '0x0000000000000000000000000000000000000000',
      '0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
      '0xabcdef1234567890abcdef1234567890abcdef12',
    ];

    for (const address of validAddresses) {
      const result = EthereumAddressSchema.safeParse(address);
      expect(result.success).toBe(true);
    }
  });

  it('should reject invalid addresses', () => {
    const invalidAddresses = [
      '',
      '0x',
      '0x123',
      'not-an-address',
      '742d35Cc6634C0532925a3b844Bc9e7595f0bEb0', // Missing 0x
      '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb', // Too short
      '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb00', // Too long
      '0xGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG', // Invalid hex
    ];

    for (const address of invalidAddresses) {
      const result = EthereumAddressSchema.safeParse(address);
      expect(result.success).toBe(false);
    }
  });
});

describe('AccountBalanceInputSchema', () => {
  it('should accept valid input', () => {
    const input = { address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0' };
    const result = AccountBalanceInputSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it('should reject missing address', () => {
    const result = AccountBalanceInputSchema.safeParse({});
    expect(result.success).toBe(false);
  });

  it('should reject invalid address', () => {
    const result = AccountBalanceInputSchema.safeParse({ address: 'invalid' });
    expect(result.success).toBe(false);
  });
});

describe('TransactionCountInputSchema', () => {
  it('should accept valid input', () => {
    const input = { address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0' };
    const result = TransactionCountInputSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it('should reject invalid input', () => {
    const result = TransactionCountInputSchema.safeParse({ address: '' });
    expect(result.success).toBe(false);
  });
});

describe('BlockInfoInputSchema', () => {
  it('should accept empty object', () => {
    const result = BlockInfoInputSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it('should strip extra properties', () => {
    const result = BlockInfoInputSchema.safeParse({ extra: 'property' });
    expect(result.success).toBe(true);
  });
});

describe('AgentError', () => {
  it('should create error with code and message', () => {
    const error = new AgentError(ErrorCode.INVALID_ADDRESS, 'Invalid address provided');
    expect(error.code).toBe(ErrorCode.INVALID_ADDRESS);
    expect(error.message).toBe('Invalid address provided');
    expect(error.name).toBe('AgentError');
  });

  it('should include details when provided', () => {
    const details = { address: '0x123' };
    const error = new AgentError(ErrorCode.INVALID_ADDRESS, 'Invalid address', details);
    expect(error.details).toEqual(details);
  });

  it('should be instanceof Error', () => {
    const error = new AgentError(ErrorCode.RPC_ERROR, 'RPC failed');
    expect(error instanceof Error).toBe(true);
  });
});

// Property-based tests
describe('Property-based schema tests', () => {
  it('EthereumAddressSchema should accept any valid hex string of correct length', () => {
    fc.assert(
      fc.property(fc.hexaString({ minLength: 40, maxLength: 40 }), hex => {
        const address = `0x${hex}`;
        const result = EthereumAddressSchema.safeParse(address);
        return result.success === true;
      }),
      { numRuns: 100 }
    );
  });

  it('EthereumAddressSchema should reject strings that are too short', () => {
    fc.assert(
      fc.property(fc.hexaString({ minLength: 1, maxLength: 39 }), hex => {
        const address = `0x${hex}`;
        const result = EthereumAddressSchema.safeParse(address);
        return result.success === false;
      }),
      { numRuns: 100 }
    );
  });

  it('EthereumAddressSchema should reject strings that are too long', () => {
    fc.assert(
      fc.property(fc.hexaString({ minLength: 41, maxLength: 100 }), hex => {
        const address = `0x${hex}`;
        const result = EthereumAddressSchema.safeParse(address);
        return result.success === false;
      }),
      { numRuns: 100 }
    );
  });
});
