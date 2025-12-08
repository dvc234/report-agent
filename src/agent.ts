import { z } from 'zod';
import { createAgentApp } from '@aweto-agent/hono';
import { createAgentIdentity, getTrustConfig } from '@aweto-agent/identity';
import { paymentsFromEnv } from '@aweto-agent/payments';
import { createPublicClient, http, formatEther } from 'viem';
import { base } from 'viem/chains';

// Initialize Base network client
const publicClient = createPublicClient({
  chain: base,
  transport: http(process.env.RPC_URL || 'https://mainnet.base.org'),
});

// Create agent identity (ERC-8004)
const identity = await createAgentIdentity({
  domain: process.env.AGENT_DOMAIN || 'localhost:3000',
  autoRegister: process.env.AUTO_REGISTER_IDENTITY === 'true',
});

// Create agent app with payments and identity
const { app, addEntrypoint } = createAgentApp(
  {
    name: process.env.AGENT_NAME || 'report-agent',
    version: process.env.AGENT_VERSION || '0.1.0',
    description: process.env.AGENT_DESCRIPTION || 'Autonomous agent that creates onchain reports on Base',
  },
  {
    config: {
      payments: paymentsFromEnv(),
    },
    useConfigPayments: true,
    trust: identity ? getTrustConfig(identity) : undefined,
  }
);

// Entrypoint: Get account balance report
addEntrypoint({
  key: 'account-balance',
  description: 'Get the ETH balance for an address on Base',
  input: z.object({
    address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid Ethereum address'),
  }),
  output: z.object({
    address: z.string(),
    balance: z.string(),
    balanceFormatted: z.string(),
    network: z.string(),
  }),
  price: process.env.DEFAULT_PRICE || '1000',
  async handler({ input }) {
    const balance = await publicClient.getBalance({
      address: input.address as `0x${string}`,
    });

    return {
      output: {
        address: input.address,
        balance: balance.toString(),
        balanceFormatted: `${formatEther(balance)} ETH`,
        network: 'Base',
      },
      usage: { total_tokens: 0 },
    };
  },
});

// Entrypoint: Get transaction count report
addEntrypoint({
  key: 'transaction-count',
  description: 'Get the transaction count (nonce) for an address on Base',
  input: z.object({
    address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid Ethereum address'),
  }),
  output: z.object({
    address: z.string(),
    transactionCount: z.number(),
    network: z.string(),
  }),
  price: process.env.DEFAULT_PRICE || '1000',
  async handler({ input }) {
    const txCount = await publicClient.getTransactionCount({
      address: input.address as `0x${string}`,
    });

    return {
      output: {
        address: input.address,
        transactionCount: txCount,
        network: 'Base',
      },
      usage: { total_tokens: 0 },
    };
  },
});

// Entrypoint: Get block information
addEntrypoint({
  key: 'block-info',
  description: 'Get information about the latest block on Base',
  input: z.object({}),
  output: z.object({
    blockNumber: z.string(),
    timestamp: z.string(),
    transactionCount: z.number(),
    network: z.string(),
  }),
  price: process.env.DEFAULT_PRICE || '1000',
  async handler() {
    const block = await publicClient.getBlock();

    return {
      output: {
        blockNumber: block.number.toString(),
        timestamp: new Date(Number(block.timestamp) * 1000).toISOString(),
        transactionCount: block.transactions.length,
        network: 'Base',
      },
      usage: { total_tokens: 0 },
    };
  },
});

export { app };
