---
name: usdc-agent
description: Send, receive, check balances, and transfer USDC across chains using Circle's APIs and CCTP. Enables OpenClaw agents to handle crypto payments autonomously.
metadata:
  clawdbot:
    emoji: "💰"
    requires:
      bins: ["node"]
    userInvocable: true
---

# USDC Agent Skill

Autonomous USDC payment handling for OpenClaw agents. Send, receive, check balances, and perform cross-chain transfers via Circle's CCTP.

## Commands

### Check Balance
```bash
node {baseDir}/scripts/usdc.mjs balance --address <wallet_address> --chain <ethereum|polygon|base|solana|avalanche>
```

### Send USDC  
```bash
node {baseDir}/scripts/usdc.mjs send --to <address> --amount <amount> --chain <chain>
```

### Cross-Chain Transfer (via CCTP)
```bash
node {baseDir}/scripts/usdc.mjs transfer --from-chain <source> --to-chain <destination> --to <address> --amount <amount>
```

### Monitor Payments (watch for incoming USDC)
```bash
node {baseDir}/scripts/usdc.mjs watch --address <wallet_address> --chain <chain> --callback <webhook_url>
```

### Create Invoice
```bash
node {baseDir}/scripts/usdc.mjs invoice --amount <amount> --memo <description> --chain <chain>
```

### Transaction History
```bash
node {baseDir}/scripts/usdc.mjs history --address <wallet_address> --chain <chain> --limit <n>
```

## Setup

1. Set `CIRCLE_API_KEY` environment variable (get from https://console.circle.com)
2. Optional: Set `USDC_WALLET_ADDRESS` for default wallet
3. Optional: Set `USDC_DEFAULT_CHAIN` (default: polygon)

## Use Cases

- **Agent-to-agent payments** — Pay other OpenClaw agents for services
- **Invoice clients** — Generate payment links for consulting/services
- **Cross-chain treasury** — Move USDC between chains for best rates
- **Payment monitoring** — Watch for incoming payments and trigger actions
- **Automated payroll** — Schedule recurring USDC payments

## Safety

- All sends require explicit human confirmation (unless `--auto` flag and amount < configurable threshold)
- Cross-chain transfers show estimated fees before executing
- Testnet mode available with `--testnet` flag
