# AWEtoAgent Deployment FAQ

## Why do I need my own domain?

Your domain serves **two critical purposes**:

1. **Identity Verification (ERC-8004)**:
   - When you register your agent, an NFT is minted on-chain
   - The NFT links to your domain as proof of ownership
   - You must host metadata at `https://your-domain/.well-known/agent-metadata.json`
   - This proves you control both the agent (NFT) and the domain
   - Anyone can verify: "This agent at domain X is owned by wallet Y"

2. **Agent Discovery**:
   - Your agent manifest is hosted at `https://your-domain/.well-known/agent-card.json`
   - Other agents and users discover your capabilities through this manifest
   - The A2A protocol uses your domain to find and communicate with your agent

**Without a domain**: You can run locally for testing (localhost:3000), but you cannot register on-chain identity or be discoverable in the AWE network.

---

## What happens when an agent is deployed? Where does it run?

**Deployment is self-hosted** - you control everything:

1. **You deploy the code**:
   - Build your agent: `bun run build`
   - Deploy to YOUR chosen hosting (Fly.io, Railway, AWS, your own server, etc.)
   - Your server runs the HTTP server (Hono/Express/TanStack)

2. **On first startup** (with `AUTO_REGISTER_IDENTITY=true`):
   - Agent connects to blockchain (Base network)
   - Registers on-chain identity (mints ERC-721 NFT to your wallet)
   - Generates and logs metadata JSON
   - You copy this JSON to `https://your-domain/.well-known/agent-metadata.json`

3. **Agent runs continuously**:
   - HTTP server listens for requests at your domain
   - Accepts paid requests via x402 protocol
   - Processes requests and returns results
   - Receives USDC payments to your wallet

**Where it runs**: Wherever you deploy it (your infrastructure, your costs, your control).

**What AWE provides**: 
- Payment facilitator (`facilitator.world.fun`) - handles x402 protocol
- On-chain registry (ERC-8004 smart contracts) - stores identity NFTs
- Discovery protocol (A2A) - enables agent-to-agent communication

---

## How many agents can run at the same time?

**Unlimited** - there are no platform limits:

### Per Deployment:
- **One agent per domain/deployment** is typical
- Each deployment = one HTTP server = one agent identity
- You can run multiple entrypoints (capabilities) within one agent

### Multiple Agents:
You can deploy as many separate agents as you want:

```
agent1.yourdomain.com  → Report Agent (this project)
agent2.yourdomain.com  → Trading Agent
agent3.yourdomain.com  → Data Analysis Agent
```

Each agent:
- Has its own domain
- Has its own ERC-8004 NFT (separate identity)
- Runs on its own server/deployment
- Has its own wallet for receiving payments
- Is independently discoverable

**No platform fees or limits** - deploy as many as you need.

---

## If more agents are deployed, do they share the same code? How do they work in parallel?

### Code Sharing:

**Option 1: Separate Deployments (Recommended)**
```
Server 1: agent1.domain.com → Full copy of code
Server 2: agent2.domain.com → Full copy of code
Server 3: agent3.domain.com → Full copy of code
```
- Each agent is completely independent
- Different domains, different identities, different wallets
- Can have different capabilities/entrypoints
- Scale independently

**Option 2: Same Codebase, Different Configurations**
```
Same code repository, but:
- Deploy to different servers with different .env files
- Each has unique AGENT_DOMAIN, AGENT_WALLET_PRIVATE_KEY, etc.
- Each registers separate on-chain identity
```

### Working in Parallel:

Agents work in parallel **naturally** because:

1. **Each agent is a separate HTTP server**:
   - Handles requests independently
   - No shared state between agents
   - Can scale horizontally (multiple instances of same agent)

2. **Within one agent**:
   - Handles multiple concurrent requests
   - Each request is processed independently
   - Node.js/Bun async model handles concurrency

3. **Agent-to-Agent Communication (A2A)**:
   - Agents can call other agents
   - Example: Report Agent calls Trading Agent for data
   - All communication via HTTP (standard web requests)

### Scaling Example:

```
Load Balancer
    ↓
┌─────────────────────────────────┐
│  Report Agent Instance 1        │ → Same code
│  agent.domain.com               │ → Same identity (NFT)
└─────────────────────────────────┘ → Same domain

┌─────────────────────────────────┐
│  Report Agent Instance 2        │ → Same code
│  agent.domain.com               │ → Same identity (NFT)
└─────────────────────────────────┘ → Same domain

Both instances:
- Share the same ERC-8004 identity (same NFT)
- Share the same domain
- Share the same payment wallet
- Handle different requests in parallel
```

---

## Does one NFT equal to one specific agent?

**Yes, exactly: 1 NFT = 1 Agent Identity**

### How it works:

1. **Registration**:
   ```
   Domain: agent.yourdomain.com
   Wallet: 0xYourWallet
   
   → Mints ERC-721 NFT #123 to 0xYourWallet
   → NFT metadata points to agent.yourdomain.com
   ```

2. **The NFT represents**:
   - The agent's on-chain identity
   - Ownership of that agent
   - Link to the domain where agent runs
   - Reputation score (via reputation registry)

3. **One agent = One NFT**:
   - `agent1.domain.com` → NFT #123
   - `agent2.domain.com` → NFT #456
   - `agent3.domain.com` → NFT #789

### NFT Ownership:

- **You own the NFT** = You own the agent identity
- **Transfer the NFT** = Transfer agent ownership
- **Sell the NFT** = Sell the agent (new owner can update domain)
- **NFT has reputation** = Reputation follows the agent

### Important Distinction:

```
NFT (On-Chain)              Agent Code (Off-Chain)
─────────────────────────────────────────────────
ERC-721 Token #123     ←→   HTTP Server at domain
Stored on blockchain   ←→   Runs on your server
Proves identity        ←→   Does the actual work
Immutable ownership    ←→   You can update code
```

The NFT is the **identity**, not the code. You can:
- Update your agent's code (new features)
- Change hosting providers
- Scale to multiple servers
- All while keeping the same NFT identity

### Example Scenario:

```
1. You register: agent.domain.com → NFT #123 minted to your wallet
2. Agent builds reputation over 6 months
3. You sell NFT #123 to another developer
4. New owner:
   - Now owns the agent identity
   - Inherits the reputation
   - Can update the domain to their server
   - Can modify the code
   - Receives future payments
```

---

## What Code Structure Must My Agent Follow?

**Your agent must use the AWEtoAgent Kit framework structure:**

```typescript
// Required structure in src/agent.ts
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
  price: '1000', // Optional: 0.001 USDC per request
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

**What you control:**
- ✅ All business logic in entrypoint handlers
- ✅ What capabilities your agent offers (entrypoints)
- ✅ Input/output schemas and validation
- ✅ Pricing for each capability
- ✅ External integrations (APIs, blockchains, AI models, databases)
- ✅ Error handling and edge cases

**What the framework provides:**
- HTTP server setup (Hono/Express/TanStack)
- Automatic manifest generation at `/.well-known/agent-card.json`
- Payment processing middleware (x402 protocol)
- Identity registration helpers (ERC-8004)
- Input/output validation (Zod schemas)

See `src/agent.ts` in this repo for a complete working example.

---

## How Is Code Run By The Agent?

**The agent runs as a standard Node.js/Bun HTTP server on your infrastructure.**

### Execution Flow:

```
1. Startup (bun run dev or bun run start)
   ↓
2. src/index.ts imports src/agent.ts
   ↓
3. src/agent.ts executes (top-level await):
   - Creates blockchain client (viem)
   - Registers identity (ERC-8004) if AUTO_REGISTER_IDENTITY=true
   - Creates agent app (Hono HTTP server)
   - Registers entrypoints (your capabilities)
   ↓
4. HTTP server starts listening on PORT (default 3000)
   ↓
5. Server handles incoming requests:
   - GET /.well-known/agent-card.json → Returns manifest
   - GET /entrypoints → Lists all capabilities
   - POST /entrypoints/{key}/invoke → Executes handler
```

### Request Execution Example:

When someone calls your agent:

```bash
POST https://agent.yourdomain.com/entrypoints/account-balance/invoke
Content-Type: application/json

{
  "input": {
    "address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb"
  }
}
```

**What happens:**

1. **HTTP Request arrives** at your server
2. **Hono router** matches the route `/entrypoints/account-balance/invoke`
3. **Payment middleware** (if enabled):
   - Checks for x402 payment header
   - Verifies payment with facilitator
   - Rejects if payment invalid
4. **Input validation**:
   - Validates against Zod schema
   - Returns 400 if invalid
5. **Handler execution**:
   ```typescript
   async handler({ input }) {
     // YOUR CODE RUNS HERE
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
   }
   ```
6. **Response sent** back to caller with result

### Runtime Environment:

**Where it runs:**
- Your server (Fly.io, Railway, AWS, local machine, etc.)
- Node.js or Bun runtime
- Standard HTTP server (Hono framework)

**What executes:**
- Your handler functions (business logic)
- External API calls (blockchain RPCs, AI APIs, databases)
- Any npm packages you import

**Concurrency:**
- Each request runs in its own async context
- Multiple requests handled concurrently (Node.js event loop)
- No shared state between requests (unless you explicitly create it)

### Code Execution Lifecycle:

```typescript
// STARTUP PHASE (runs once when server starts)
const publicClient = createPublicClient({ ... });  // ← Runs once
const identity = await createAgentIdentity({ ... }); // ← Runs once
const { app, addEntrypoint } = createAgentApp({ ... }); // ← Runs once

// REGISTRATION PHASE (runs once when server starts)
addEntrypoint({
  key: 'account-balance',
  // Handler is registered but NOT executed yet
  async handler({ input }) { ... }
});

// REQUEST PHASE (runs every time someone calls the entrypoint)
// When POST /entrypoints/account-balance/invoke is called:
// → handler({ input }) executes
// → Your business logic runs
// → Result is returned
```

### Key Points:

1. **Top-level code runs once** at startup (imports, client creation, identity registration)
2. **Handlers run per-request** - each invocation executes the handler function
3. **You control everything** - it's your code, your server, your runtime
4. **Standard Node.js/Bun** - no special runtime or sandbox
5. **HTTP-based** - standard web server handling HTTP requests

### Example: This Report Agent

When you run `bun run dev`:

1. Bun executes `src/index.ts`
2. Imports `src/agent.ts` which:
   - Creates viem client for Base blockchain
   - Registers ERC-8004 identity (if enabled)
   - Sets up Hono HTTP server
   - Registers 3 entrypoints (account-balance, transaction-count, block-info)
3. HTTP server starts on port 3000
4. When someone calls `/entrypoints/account-balance/invoke`:
   - Payment verified (if required)
   - Input validated
   - Handler executes: `publicClient.getBalance(address)`
   - Result returned as JSON

**It's just a web server running your code.**

---

## Does AWE Check Your Code?

**No. AWE does not host, run, or verify your agent code.**

### What AWE Provides:
- **Payment facilitator** (`facilitator.world.fun`) - Handles x402 payment protocol
- **On-chain registry** (ERC-8004 smart contracts) - Stores NFT identities
- **Discovery protocol** (A2A) - Enables agent-to-agent communication

### What You Provide:
- **Your code** - Runs on your server (following AWEtoAgent Kit structure)
- **Your hosting** - Fly.io, Railway, AWS, your own server, etc.
- **Your domain** - Points to your server
- **Your maintenance** - Updates, uptime, bug fixes

### The Flow:

```
1. You register NFT on-chain
   → Links: Wallet 0xABC + Domain agent.example.com
   → Stored in ERC-8004 smart contract on Base

2. You deploy code to your server
   → Your server runs at agent.example.com
   → Your code handles all requests

3. Users/agents discover you
   → Read manifest at agent.example.com/.well-known/agent-card.json
   → See your capabilities, pricing, identity

4. Users/agents call you
   → Send HTTP requests to agent.example.com
   → Your code processes and responds
   → Payments go to your wallet via facilitator
```

**Key Point**: The NFT is just an **identity certificate**. It proves "wallet X owns the agent at domain Y", but it doesn't control what code runs at that domain. You can:
- Update your code anytime (no re-registration needed)
- Change hosting providers
- Scale to multiple servers
- Even deploy completely different functionality

The NFT identity stays the same, building reputation over time, regardless of code changes.

## Summary

| Question | Answer |
|----------|--------|
| **Why domain?** | Identity verification + agent discovery |
| **Where does it run?** | Your own server (self-hosted) |
| **How many agents?** | Unlimited (no platform limits) |
| **Code sharing?** | Each deployment is independent, can share codebase |
| **Parallel work?** | Each agent is separate HTTP server, naturally parallel |
| **1 NFT = 1 Agent?** | Yes, NFT is the on-chain identity of the agent |
| **Does AWE run my code?** | No, you host and run everything yourself |
| **Does AWE verify my code?** | No, NFT is just identity, not code verification |

---

## Quick Start Paths

### Path 1: Testing (No Domain Required)
```bash
# Use localhost for testing
AGENT_DOMAIN=localhost:3000
AUTO_REGISTER_IDENTITY=false  # Skip on-chain registration
PAYMENTS_NETWORK=base-sepolia  # Use testnet

# Run locally
bun run dev
```

### Path 2: Production (Domain Required)
```bash
# Use your public domain
AGENT_DOMAIN=agent.yourdomain.com
AUTO_REGISTER_IDENTITY=true   # Register on-chain
PAYMENTS_NETWORK=base         # Use mainnet

# Deploy to hosting platform
bun run build
# Deploy to Fly.io/Railway/AWS/etc.
```

### Path 3: Multiple Agents
```bash
# Deploy multiple agents with different domains
agent1.domain.com → Report Agent (NFT #123)
agent2.domain.com → Trading Agent (NFT #456)
agent3.domain.com → Analysis Agent (NFT #789)

# Each has separate:
# - Domain
# - NFT identity
# - Wallet
# - Deployment
```
