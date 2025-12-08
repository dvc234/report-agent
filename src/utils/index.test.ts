/**
 * Tests for utility functions
 */

import { describe, expect, it } from 'bun:test';
import * as fc from 'fast-check';
import {
  validateAddress,
  formatBalance,
  truncateAddress,
  sleep,
  safeJsonParse,
  createTimestamp,
  unixToIso,
} from './index';

describe('validateAddress', () => {
  it('should return true for valid Ethereum addresses', () => {
    expect(validateAddress('0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0')).toBe(true);
    expect(validateAddress('0x0000000000000000000000000000000000000000')).toBe(true);
    expect(validateAddress('0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF')).toBe(true);
  });

  it('should return false for invalid addresses', () => {
    expect(validateAddress('')).toBe(false);
    expect(validateAddress('0x')).toBe(false);
    expect(validateAddress('0x123')).toBe(false);
    expect(validateAddress('not-an-address')).toBe(false);
    expect(validateAddress('0xGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG')).toBe(false);
  });

  it('should handle addresses with mixed case', () => {
    expect(validateAddress('0xAbCdEf1234567890AbCdEf1234567890AbCdEf12')).toBe(true);
  });
});

describe('formatBalance', () => {
  it('should format zero balance', () => {
    expect(formatBalance(0n)).toBe('0 ETH');
  });

  it('should format 1 ETH correctly', () => {
    expect(formatBalance(1000000000000000000n)).toBe('1 ETH');
  });

  it('should format fractional ETH', () => {
    expect(formatBalance(500000000000000000n)).toBe('0.5 ETH');
  });

  it('should format small amounts', () => {
    const result = formatBalance(1000000000000000n);
    expect(result).toBe('0.001 ETH');
  });
});

describe('truncateAddress', () => {
  it('should truncate valid addresses', () => {
    const address = '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0';
    expect(truncateAddress(address)).toBe('0x742d...bEb0');
  });

  it('should use custom character count', () => {
    const address = '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0';
    expect(truncateAddress(address, 6)).toBe('0x742d35...f0bEb0');
  });

  it('should return invalid addresses unchanged', () => {
    expect(truncateAddress('invalid')).toBe('invalid');
  });
});

describe('sleep', () => {
  it('should delay execution', async () => {
    const start = Date.now();
    await sleep(50);
    const elapsed = Date.now() - start;
    expect(elapsed).toBeGreaterThanOrEqual(45); // Allow some tolerance
  });
});

describe('safeJsonParse', () => {
  it('should parse valid JSON', () => {
    expect(safeJsonParse('{"key": "value"}', {})).toEqual({ key: 'value' });
  });

  it('should return fallback for invalid JSON', () => {
    expect(safeJsonParse('invalid', { default: true })).toEqual({ default: true });
  });

  it('should return fallback for empty string', () => {
    expect(safeJsonParse('', [])).toEqual([]);
  });
});

describe('createTimestamp', () => {
  it('should return ISO format timestamp', () => {
    const timestamp = createTimestamp();
    expect(timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z$/);
  });

  it('should return current time', () => {
    const before = Date.now();
    const timestamp = createTimestamp();
    const after = Date.now();
    const parsed = new Date(timestamp).getTime();
    expect(parsed).toBeGreaterThanOrEqual(before);
    expect(parsed).toBeLessThanOrEqual(after);
  });
});

describe('unixToIso', () => {
  it('should convert Unix timestamp to ISO string', () => {
    const unix = 1704067200; // 2024-01-01T00:00:00Z
    expect(unixToIso(unix)).toBe('2024-01-01T00:00:00.000Z');
  });

  it('should handle bigint timestamps', () => {
    const unix = 1704067200n;
    expect(unixToIso(unix)).toBe('2024-01-01T00:00:00.000Z');
  });
});

// Property-based tests
describe('Property-based tests', () => {
  it('validateAddress should accept any valid hex address', () => {
    fc.assert(
      fc.property(fc.hexaString({ minLength: 40, maxLength: 40 }), hex => {
        const address = `0x${hex}`;
        return validateAddress(address) === true;
      }),
      { numRuns: 100 }
    );
  });

  it('truncateAddress should preserve address prefix and suffix', () => {
    fc.assert(
      fc.property(fc.hexaString({ minLength: 40, maxLength: 40 }), hex => {
        const address = `0x${hex}`;
        const truncated = truncateAddress(address, 4);
        return truncated.startsWith('0x') && truncated.includes('...');
      }),
      { numRuns: 100 }
    );
  });

  it('safeJsonParse should never throw', () => {
    fc.assert(
      fc.property(fc.string(), str => {
        const result = safeJsonParse(str, null);
        return result !== undefined; // Should always return something
      }),
      { numRuns: 100 }
    );
  });
});
