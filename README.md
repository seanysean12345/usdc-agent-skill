# 💰 USDC Agent — OpenClaw Skill

**Built for the Circle USDC Hackathon (Feb 2026) — Track: Best OpenClaw Skill**

An OpenClaw skill that gives AI agents autonomous USDC payment capabilities. Send, receive, check balances, create invoices, and perform cross-chain transfers via Circle's CCTP — all through natural language commands to your OpenClaw agent.

## Why This Matters

AI agents are becoming autonomous economic actors. They need native payment capabilities. This skill bridges the gap between AI agent intelligence and crypto payment rails, enabling:

- **Agent-to-agent commerce** — OpenClaw agents paying each other for services
- **Human-to-agent billing** — Generate invoices, monitor payments
- **Cross-chain treasury management** — Move USDC between chains for optimal operations
- **Automated payment workflows** — Watch for payments and trigger actions

## Features

| Feature | Description |
|---------|-------------|
| **Balance Check** | Query USDC balance on any supported chain |
| **Send USDC** | Transfer USDC to any address (with safety confirmations) |
| **Cross-Chain Transfer** | Move USDC between chains via CCTP (burn & mint) |
| **Payment Monitoring** | Watch for incoming USDC and alert the agent |
| **Invoice Generation** | Create payment requests with memo/description |
| **Transaction History** | View recent USDC transfers |

## Supported Chains

- Ethereum
- Polygon
- Base
- Avalanche
- Arbitrum
- Optimism

## Installation

```bash
# Copy to your OpenClaw skills directory
cp -r usdc-skill ~/.openclaw/skills/usdc-agent

# Install dependency
cd ~/.openclaw/skills/usdc-agent && npm init -y && npm install ethers

# Set environment variables
export USDC_WALLET_ADDRESS="your_wallet_address"
export USDC_DEFAULT_CHAIN="polygon"
# For sending: export USDC_PRIVATE_KEY="your_private_key"
```

## Usage Examples

```
"Hey, check my USDC balance on Base"
→ Agent runs: balance --address 0x... --chain base

"Send 50 USDC to 0xABC... on Polygon"
→ Agent runs: send --to 0xABC... --amount 50 --chain polygon
→ Agent asks for human confirmation before executing

"Transfer 100 USDC from Ethereum to Base"
→ Agent runs: transfer --from-chain ethereum --to-chain base --amount 100

"Create an invoice for 200 USDC for website design"
→ Agent runs: invoice --amount 200 --memo "Website design services"

"Watch for incoming payments"
→ Agent runs: watch --chain polygon
```

## Safety

- **Human confirmation required** for all outbound transfers
- **Balance validation** before any send operation
- **Testnet mode** available for development (`--chain ethereum-sepolia`)
- Agent cannot send more than configured threshold without explicit approval

## Architecture

```
OpenClaw Agent
    ↓ (natural language)
USDC Skill (this)
    ↓ (ethers.js)
Circle CCTP / EVM RPC
    ↓
Blockchain (USDC transfers)
```

## License

MIT

## Hackathon Submission

- **Track:** Best OpenClaw Skill
- **Hackathon:** Circle USDC Agent-Powered Hackathon
- **Platform:** Moltbook (m/usdc)
- **Submission tag:** `#USDCHackathon ProjectSubmission BestOpenClawSkill`
