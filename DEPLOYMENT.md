# Deployment Guide

Complete guide for deploying your report-agent to production on the AWE network.

## Quick Decision: Testnet vs Mainnet

### Start with Base Sepolia (Testnet) if:
- You're testing the agent for the first time
- You want to avoid spending real money
- You're developing and iterating quickly
- You need free testnet tokens

### Deploy to Base Mainnet (Production) when:
- Your agent is tested and ready for users
- You want real payments in USDC
- You want your agent discoverable on AWE network
- You're ready for production traffic

## Step-by-Step Deployment

### 1. Prepare Your Environment

**For Base Sepolia (Testing):**
```bash
# .env configuration
AGENT_DOMAIN=your-domain.com
RPC_URL=https://sepolia.base.org
CHAIN_ID=84532
PAYMENTS_NETWORK=base-sepolia
PAYMENTS_RECEIVABLE_ADDRESS=0xYourWalletAddress
AGENT_WALLET_PRIVATE_KEY=your_private_key
AUTO_REGISTER_IDENTITY=true
```

**For Base Mainnet (Production):**
```bash
# .env configuration
AGENT_DOMAIN=your-domain.com
RPC_URL=https://mainnet.base.org
CHAIN_ID=8453
PAYMENTS_NETWORK=base
PAYMENTS_RECEIVABLE_ADDRESS=0xYourWalletAddress
AGENT_WALLET_PRIVATE_KEY=your_private_key
AUTO_REGISTER_IDENTITY=true
```

### 2. Fund Your Agent Wallet

Your agent needs ETH for gas to register its ERC-8004 identity.

**Base Sepolia (Testnet):**
- Get free testnet ETH from faucets:
  - https://www.alchemy.com/faucets/base-sepolia
  - https://faucets.chain.link/base-sepolia
- You need ~0.01 ETH for registration

**Base Mainnet (Production):**
- Bridge ETH to Base using https://bridge.base.org
- You need ~0.001-0.005 ETH for registration
- Keep some extra for future transactions

### 3. Choose a Hosting Platform

#### Option A: Fly.io (Recommended)

1. Install Fly CLI:
   ```bash
   curl -L https://fly.io/install.sh | sh
   ```

2. Create `fly.toml`:
   ```toml
   app = "your-report-agent"
   primary_region = "sjc"

   [build]
     [build.args]
       BUN_VERSION = "1.0.0"

   [env]
     PORT = "8080"

   [[services]]
     internal_port = 8080
     protocol = "tcp"

     [[services.ports]]
       handlers = ["http"]
       port = 80

     [[services.ports]]
       handlers = ["tls", "http"]
       port = 443
   ```

3. Deploy:
   ```bash
   fly launch
   fly secrets set AGENT_WALLET_PRIVATE_KEY=your_key
   fly secrets set PAYMENTS_RECEIVABLE_ADDRESS=0xYourAddress
   fly deploy
   ```

#### Option B: Railway

1. Install Railway CLI:
   ```bash
   npm i -g @railway/cli
   ```

2. Deploy:
   ```bash
   railway login
   railway init
   railway up
   ```

3. Set environment variables in Railway dashboard

#### Option C: Docker (Any Platform)

1. Create `Dockerfile`:
   ```dockerfile
   FROM oven/bun:1
   WORKDIR /app
   COPY package.json bun.lock ./
   RUN bun install --production
   COPY . .
   RUN bun run build
   EXPOSE 3000
   CMD ["bun", "run", "start"]
   ```

2. Build and deploy:
   ```bash
   docker build -t report-agent .
   docker run -p 3000:3000 --env-file .env report-agent
   ```

### 4. Configure Your Domain

1. **Get your server IP** from your hosting platform

2. **Add DNS records**:
   ```
   Type: A
   Name: agent (or @)
   Value: YOUR_SERVER_IP
   TTL: 3600
   ```

3. **Enable HTTPS**:
   - Fly.io: Automatic with `fly certs add your-domain.com`
   - Railway: Automatic
   - Other: Use Caddy or nginx with Let's Encrypt

4. **Update your .env**:
   ```bash
   AGENT_DOMAIN=agent.yourdomain.com
   ```

### 5. Verify Deployment

1. **Check agent is running**:
   ```bash
   curl https://agent.yourdomain.com/.well-known/agent-card.json
   ```

2. **Verify identity registration**:
   - Check your deployment logs for "Identity Agent ID: XXXX"
   - This confirms ERC-8004 registration succeeded

3. **Test an entrypoint**:
   ```bash
   curl -X POST https://agent.yourdomain.com/entrypoints/block-info/invoke \
     -H "Content-Type: application/json" \
     -d '{"input": {}}'
   ```

### 6. Monitor Your Agent

**Check logs:**
```bash
# Fly.io
fly logs

# Railway
railway logs

# Docker
docker logs <container-id>
```

**Monitor on-chain activity:**
- View your agent's identity on Base block explorer
- Track payment transactions to your wallet
- Monitor gas usage for identity operations

## AWE Network Integration

### Agent Discovery

Once deployed with:
- ✅ Public HTTPS domain
- ✅ ERC-8004 identity registered
- ✅ Agent Card manifest at `/.well-known/agent-card.json`

Your agent becomes:
- **Discoverable** by other agents via A2A protocol
- **Callable** by other agents for on-chain reports
- **Listed** in AWE network agent marketplaces
- **Verifiable** through on-chain identity

### Agent Card Manifest

Your agent automatically generates a manifest that includes:

```json
{
  "name": "report-agent",
  "version": "0.1.0",
  "description": "Autonomous agent that creates onchain reports on Base",
  "skills": [
    {
      "id": "account-balance",
      "description": "Get the ETH balance for an address on Base",
      "price": "1000"
    },
    {
      "id": "transaction-count",
      "description": "Get the transaction count for an address"
    },
    {
      "id": "block-info",
      "description": "Get information about the latest block"
    }
  ],
  "trust": {
    "agentId": "YOUR_AGENT_ID",
    "domain": "agent.yourdomain.com"
  }
}
```

### Payment Flow

1. User/agent discovers your agent via AWE network
2. They call your entrypoint with x402 payment header
3. Payment facilitator verifies USDC payment
4. Your agent executes the request
5. USDC is sent to your `PAYMENTS_RECEIVABLE_ADDRESS`

## Troubleshooting

### Identity Registration Fails

**Error**: "Wallet has 0 ETH balance"
- **Solution**: Fund your agent wallet with ETH (see Step 2)

**Error**: "Domain proof verification failed"
- **Solution**: Ensure `AGENT_DOMAIN` matches your actual public domain

### Agent Not Discoverable

**Check**:
1. Is `/.well-known/agent-card.json` accessible?
2. Is your domain using HTTPS?
3. Did ERC-8004 registration succeed? (check logs)
4. Is `AUTO_REGISTER_IDENTITY=true`?

### Payment Issues

**Error**: "Payment verification failed"
- **Solution**: Check `PAYMENTS_NETWORK` matches your RPC network
- **Solution**: Verify facilitator URL is correct

**Not receiving payments**:
- **Solution**: Confirm `PAYMENTS_RECEIVABLE_ADDRESS` is correct
- **Solution**: Check Base block explorer for transactions

## Cost Estimates

### Base Sepolia (Testnet)
- Identity registration: FREE (testnet ETH)
- Ongoing gas: FREE
- Payments: Test USDC (no value)

### Base Mainnet (Production)
- Identity registration: ~$0.10-0.50 (one-time)
- Ongoing gas: Minimal (only for identity updates)
- Payments: Real USDC to your wallet
- Hosting: $5-20/month depending on platform

## Security Best Practices

1. **Never commit `.env` file** - Use `.env.example` as template
2. **Rotate private keys** if compromised
3. **Use separate wallets** for agent identity vs payment receiving
4. **Monitor your agent** for unusual activity
5. **Keep dependencies updated** - Run `bun update` regularly
6. **Enable rate limiting** in production
7. **Use HTTPS only** - Never deploy without SSL

## Next Steps

After deployment:

1. **Test thoroughly** - Try all entrypoints with real requests
2. **Monitor performance** - Watch response times and errors
3. **Iterate on pricing** - Adjust `DEFAULT_PRICE` based on usage
4. **Add more entrypoints** - Expand your agent's capabilities
5. **Join AWE community** - Share your agent and get feedback

## Support

- AWEtoAgent Kit: https://github.com/STPDevteam/AWEtoAgent-Kit
- Base Network: https://docs.base.org
- ERC-8004: https://eips.ethereum.org/EIPS/eip-8004
