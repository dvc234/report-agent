# Testing Your Agent Locally

This guide explains how to test your agent's on-chain identity (NFT) registration and verify it's working correctly.

## Understanding the Architecture

**Important**: AWE does NOT run your code. Here's how it actually works:

```
Your Server (Self-Hosted)          Blockchain (Base)           AWE Network
─────────────────────────          ─────────────────           ───────────
┌─────────────────────┐            ┌──────────────┐            
│  Your Agent Code    │            │  ERC-8004    │            
│  (Hono/Express)     │            │  Registry    │            
│                     │            │  (Smart      │            
│  - HTTP Server      │            │   Contract)  │            
│  - Entrypoints      │            │              │            
│  - Business Logic   │            │  NFT #123    │            
└─────────────────────┘            │  Owner: 0x.. │            
         ↑                         │  Domain: ... │            
         │                         └──────────────┘            
         │                                ↑                     
         │                                │                     
    User Request                    Registration Tx            
         │                                │                     
         └────────────────────────────────┘                     
                                                                
                                          ┌──────────────┐
                                          │ Facilitator  │
                                          │ world.fun    │
                                          │              │
                                          │ (x402        │
                                          │  payments)   │
                                          └──────────────┘
```

**Key Points**:
1. **Your code runs on YOUR server** (Fly.io, Railway, AWS, localhost, etc.)
2. **NFT is stored on blockchain** (Base network smart contract)
3. **AWE provides infrastructure**: Payment facilitator, not code hosting
4. **No code verification**: AWE doesn't check if your code matches the NFT metadata

## How Code Executes

Your agent runs as a standard Node.js/Bun HTTP server. Here's the execution flow:

### Startup Sequence:

```bash
$ bun run dev
# or
$ bun run start
```

**What happens:**

1. **Bun/Node starts** and executes `src/index.ts`
2. **src/index.ts imports src/agent.ts** (top-level await)
3. **src/agent.ts executes** (runs once at startup):
   ```typescript
   // These run ONCE when server starts:
   const publicClient = createPublicClient({ ... });
   const identity = await createAgentIdentity({ ... });
   const { app, addEntrypoint } = createAgentApp({ ... });
   
   // Entrypoints are REGISTERED (not executed yet):
   addEntrypoint({
     key: 'account-balance',
     async handler({ input }) { ... } // ← Registered, not called
   });
   ```
4. **HTTP server starts** listening on port 3000
5. **Server is ready** to handle requests

### Request Execution:

When someone calls your agent:

```bash
POST /entrypoints/account-balance/invoke
{
  "input": { "address": "0x..." }
}
```

**Execution flow:**

1. **HTTP request arrives** → Hono router receives it
2. **Payment check** (if enabled) → x402 middleware validates payment
3. **Input validation** → Zod schema validates input
4. **Handler executes** → Your business logic runs:
   ```typescript
   async handler({ input }) {
     // THIS CODE RUNS NOW (per request)
     const balance = await publicClient.getBalance({
       address: input.address
     });
     return { output: { balance: balance.toString() } };
   }
   ```
5. **Response sent** → JSON result returned to caller

### Code Lifecycle:

```
STARTUP (once)                    REQUEST (per call)
──────────────                    ──────────────────
Import modules                    Receive HTTP request
Create clients                    Validate payment
Register identity          →      Validate input
Create app                        Execute handler
Register entrypoints              Return response
Start HTTP server
```

### What Runs Where:

**Runs once at startup:**
- Module imports
- Client creation (viem, database connections)
- Identity registration (ERC-8004)
- Entrypoint registration

**Runs per request:**
- Handler functions (your business logic)
- External API calls (blockchain, AI, databases)
- Input validation
- Output formatting

**Never runs automatically:**
- Code updates (you must restart server)
- Re-registration (unless you restart with AUTO_REGISTER_IDENTITY=true)

## Testing Locally (Without Domain)

### Step 1: Run Agent Locally

```bash
# Configure for local testing
cp .env.example .env

# Edit .env:
AGENT_DOMAIN=localhost:3000
AUTO_REGISTER_IDENTITY=false  # Skip registration for now
PAYMENTS_NETWORK=base-sepolia  # Use testnet
RPC_URL=https://sepolia.base.org
CHAIN_ID=84532

# Install and run
bun install
bun run dev
```

### Step 2: Test Agent Endpoints

```bash
# Test agent manifest
curl http://localhost:3000/.well-known/agent-card.json

# Test entrypoints
curl http://localhost:3000/entrypoints

# Test account balance report
curl -X POST http://localhost:3000/entrypoints/account-balance/invoke \
  -H "Content-Type: application/json" \
  -d '{"input": {"address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb"}}'
```

## Testing NFT Registration (Testnet)

### Step 1: Get Testnet ETH

```bash
# Get your agent wallet address (will be generated on first run)
# Or create one manually:
# 1. Generate a private key
# 2. Get the address
# 3. Fund it with testnet ETH

# Faucets for Base Sepolia:
# - https://www.alchemy.com/faucets/base-sepolia
# - https://faucets.chain.link/base-sepolia
```

### Step 2: Enable Auto-Registration

```bash
# Edit .env:
AUTO_REGISTER_IDENTITY=true
AGENT_WALLET_PRIVATE_KEY=0xYourPrivateKeyHere
AGENT_DOMAIN=localhost:3000  # Still local for testing
```

### Step 3: Run and Check Registration

```bash
bun run dev

# Look for output like:
# [identity] Registering agent on-chain...
# [identity] Transaction hash: 0x...
# [identity] Agent ID: 123
# [identity] NFT minted to: 0xYourWallet
```

### Step 4: Verify NFT On-Chain

Create a test script to verify your NFT:

```typescript
// test-nft.ts
import { createPublicClient, http } from 'viem';
import { baseSepolia } from 'viem/chains';

const IDENTITY_REGISTRY = '0x8004AA63c570c570eBF15376c0dB199918BFe9Fb';

const client = createPublicClient({
  chain: baseSepolia,
  transport: http('https://sepolia.base.org'),
});

async function checkNFT(agentId: bigint) {
  // Read from ERC-721 contract
  const owner = await client.readContract({
    address: IDENTITY_REGISTRY,
    abi: [
      {
        name: 'ownerOf',
        type: 'function',
        stateMutability: 'view',
        inputs: [{ name: 'tokenId', type: 'uint256' }],
        outputs: [{ name: '', type: 'address' }],
      },
    ],
    functionName: 'ownerOf',
    args: [agentId],
  });

  console.log(`NFT #${agentId} is owned by: ${owner}`);
  
  // You can also check metadata URI
  const tokenURI = await client.readContract({
    address: IDENTITY_REGISTRY,
    abi: [
      {
        name: 'tokenURI',
        type: 'function',
        stateMutability: 'view',
        inputs: [{ name: 'tokenId', type: 'uint256' }],
        outputs: [{ name: '', type: 'string' }],
      },
    ],
    functionName: 'tokenURI',
    args: [agentId],
  });

  console.log(`Metadata URI: ${tokenURI}`);
}

// Replace with your agent ID from the logs
checkNFT(123n);
```

Run it:
```bash
bun test-nft.ts
```

### Step 5: View on Block Explorer

Visit Base Sepolia block explorer:
```
https://sepolia.basescan.org/address/0x8004AA63c570c570eBF15376c0dB199918BFe9Fb
```

Search for your transaction hash or wallet address to see the NFT mint transaction.

## Testing with Identity Package

Use the built-in identity client to verify:

```typescript
// verify-identity.ts
import { createAgentIdentity } from '@aweto-agent/identity';

async function verifyIdentity() {
  const identity = await createAgentIdentity({
    domain: 'localhost:3000',
    autoRegister: false, // Don't register, just check
  });

  console.log('Status:', identity.status);
  console.log('Agent ID:', identity.record?.agentId?.toString());
  console.log('Owner:', identity.record?.owner);
  console.log('Domain:', identity.record?.domain);

  if (identity.clients && identity.record?.agentId) {
    // Check reputation
    const reputation = await identity.clients.reputation.getSummary(
      identity.record.agentId
    );
    console.log('Reputation:', reputation);

    // Check validation
    const validation = await identity.clients.validation.getSummary(
      identity.record.agentId
    );
    console.log('Validation:', validation);
  }
}

verifyIdentity();
```

## Registry Contract Addresses

### Base Sepolia (Testnet - Chain ID: 84532)
- **Identity Registry**: `0x8004AA63c570c570eBF15376c0dB199918BFe9Fb`
- **Reputation Registry**: `0x8004bd8daB57f14Ed299135749a5CB5c42d341BF`
- **Validation Registry**: `0x8004C269D0A5647E51E121FeB226200ECE932d55`

### Base Mainnet (Production - Chain ID: 8453)
Currently not deployed. Check [ERC-8004 contracts repo](https://github.com/erc-8004/erc-8004-contracts) for updates.

## Common Issues

### Issue: "Chain ID not supported"

**Solution**: Base mainnet (8453) doesn't have ERC-8004 registries deployed yet. Use Base Sepolia (84532) for testing.

### Issue: "Insufficient funds for gas"

**Solution**: Fund your agent wallet with testnet ETH from faucets.

### Issue: "Domain metadata not found"

**Solution**: This is expected for localhost. The NFT is registered, but metadata hosting requires a public domain.

### Issue: "Transaction reverted"

**Solution**: Check:
- Wallet has enough ETH for gas
- Using correct chain ID (84532 for Base Sepolia)
- RPC URL is correct and accessible

## Production Testing

For production deployment with a real domain:

1. **Deploy to hosting platform** (Fly.io, Railway, etc.)
2. **Configure domain**: Point DNS to your server
3. **Enable HTTPS**: Required for production
4. **Update .env**:
   ```bash
   AGENT_DOMAIN=agent.yourdomain.com
   PAYMENTS_NETWORK=base-sepolia  # Still testnet for testing
   AUTO_REGISTER_IDENTITY=true
   ```
5. **Host metadata**: After registration, copy the logged JSON to:
   ```
   https://agent.yourdomain.com/.well-known/agent-metadata.json
   ```
6. **Verify**: Check that the metadata is accessible publicly

## What Code Does Your Agent Run?

Your agent runs **your own code** that you write and deploy. The AWEtoAgent Kit provides a framework, but you control the implementation.

### Required Code Structure

Your agent must follow this structure:

```typescript
// src/agent.ts
import { createAgentApp } from '@aweto-agent/hono'; // or express, tanstack
import { createAgentIdentity, getTrustConfig } from '@aweto-agent/identity';
import { paymentsFromEnv } from '@aweto-agent/payments';
import { z } from 'zod';

// 1. Create agent identity (optional but recommended)
const identity = await createAgentIdentity({
  domain: process.env.AGENT_DOMAIN || 'localhost:3000',
  autoRegister: process.env.AUTO_REGISTER_IDENTITY === 'true',
});

// 2. Create agent app
const { app, addEntrypoint } = createAgentApp(
  {
    name: 'my-agent',
    version: '1.0.0',
    description: 'What your agent does',
  },
  {
    payments: paymentsFromEnv(), // Optional: enable payments
    trust: getTrustConfig(identity), // Optional: include identity
  }
);

// 3. Define entrypoints (your agent's capabilities)
addEntrypoint({
  key: 'my-capability',
  description: 'What this entrypoint does',
  input: z.object({ /* your input schema */ }),
  output: z.object({ /* your output schema */ }),
  price: '1000', // Optional: 0.001 USDC
  async handler({ input }) {
    // YOUR BUSINESS LOGIC HERE
    // This is where you implement what your agent actually does
    return {
      output: { /* your result */ },
      usage: { total_tokens: 0 },
    };
  },
});

export { app };
```

### What You Control

**You write and deploy**:
- ✅ All business logic in entrypoint handlers
- ✅ What capabilities your agent offers (entrypoints)
- ✅ Input/output schemas and validation
- ✅ Pricing for each capability
- ✅ External API integrations (blockchain, AI models, databases, etc.)
- ✅ Error handling and edge cases
- ✅ Performance and optimization

**The framework provides**:
- HTTP server setup (Hono/Express/TanStack)
- Automatic manifest generation at `/.well-known/agent-card.json`
- Payment processing middleware (x402 protocol)
- Identity registration helpers (ERC-8004)
- Input/output validation (Zod schemas)

### Example: This Report Agent

This agent's business logic is in `src/agent.ts`:
- **account-balance**: Queries Base blockchain for ETH balance
- **transaction-count**: Gets transaction count for an address
- **block-info**: Retrieves latest block information

The handlers use `viem` to interact with Base network - that's custom code specific to this agent's purpose.

## Does AWE Check Your Code?

**No.** Here's what actually happens:

1. **You register NFT**: Links your wallet + domain on-chain
2. **You host code**: Your server runs at that domain
3. **Users/agents discover**: They read your manifest at `/.well-known/agent-card.json`
4. **Users/agents call**: They send HTTP requests to your domain
5. **Your code responds**: Whatever you deployed handles the request

**AWE does NOT**:
- ❌ Host your code
- ❌ Verify your code matches the NFT
- ❌ Run your agent
- ❌ Check if your domain is online
- ❌ Enforce any code standards
- ❌ Validate your business logic

**You are responsible for**:
- ✅ Hosting your agent code
- ✅ Keeping your server running
- ✅ Maintaining your domain
- ✅ Updating your code
- ✅ Ensuring your agent works correctly
- ✅ Implementing secure, reliable handlers

The NFT is just an **identity certificate** that says "wallet X owns agent at domain Y". What actually runs at that domain is entirely up to you.

## Testing Checklist

- [ ] Agent runs locally on localhost:3000
- [ ] All entrypoints respond correctly
- [ ] Manifest is accessible at `/.well-known/agent-card.json`
- [ ] Testnet wallet funded with ETH
- [ ] NFT registration successful (check logs for agent ID)
- [ ] NFT visible on Base Sepolia block explorer
- [ ] Can query NFT ownership using viem/ethers
- [ ] Identity client can read agent data
- [ ] Ready to deploy to production with real domain
