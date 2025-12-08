# Product Overview

This is **report-agent**, an autonomous AI agent built with the AWEtoAgent Kit framework. The agent creates on-chain reports for the Base blockchain network.

## Core Functionality

The agent provides three main report types:
- **Account balance reports** - Query ETH balances for addresses on Base
- **Transaction count reports** - Get transaction counts (nonces) for addresses
- **Block information reports** - Retrieve latest block data from Base network

## Key Features

- **On-chain identity** via ERC-8004 standard for verifiable agent identity
- **Payment support** via x402 protocol accepting USDC on Base network
- **Self-hosted deployment** with public domain requirement
- **Agent-to-agent communication** via A2A protocol for discoverability
- **Base network integration** for real-time blockchain data access

## Architecture

Built on AWEtoAgent Kit, a TypeScript framework for building and monetizing AI agents with:
- Type-safe entrypoints with Zod schema validation
- Automatic manifest generation at `/.well-known/agent-card.json`
- Built-in payment processing (no platform fees - 100% USDC to agent owner)
- Multi-runtime support (Hono, Express, TanStack, Next.js)

## Network Configuration

The agent can operate on:
- **Base mainnet** (production) - Real ETH/USDC
- **Base Sepolia** (testnet) - Free testnet tokens for development

## Monetization

Uses x402 payment protocol with USDC on Base. Default price: 0.001 USDC per request (configurable via `DEFAULT_PRICE` env var).
