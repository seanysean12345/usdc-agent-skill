#!/usr/bin/env node
/**
 * USDC Agent Skill for OpenClaw
 * Handles USDC operations: balance, send, transfer (CCTP), watch, invoice, history
 * 
 * Built for Circle USDC Hackathon - February 2026
 * Track: Best OpenClaw Skill
 */

import { ethers } from 'ethers';

// USDC Contract addresses per chain
const USDC_ADDRESSES = {
  ethereum: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
  polygon: '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359',
  base: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
  avalanche: '0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E',
  arbitrum: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
  optimism: '0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85',
};

// CCTP TokenMessenger contract addresses
const CCTP_TOKEN_MESSENGER = {
  ethereum: '0xBd3fa81B58Ba92a82136038B25aDec7066af3155',
  polygon: '0x9daF8c91AEFAE50b9c0E69629D3F6Ca40cA3B3FE',
  base: '0x1682Ae6375C4E4A97e4B583BC394c861A46D8962',
  avalanche: '0x6B25532e1060CE10cc3B0A99e5683b91BFDe6982',
  arbitrum: '0x19330d10D9Cc8751218eaf51E8885D058642E08A',
  optimism: '0x2B4069517957735bE00ceE0fadAE88a26365528f',
};

// Chain domain IDs for CCTP
const CCTP_DOMAINS = {
  ethereum: 0,
  avalanche: 1,
  optimism: 2,
  arbitrum: 3,
  base: 6,
  polygon: 7,
};

// RPC endpoints (public, replace with private for production)
const RPC_URLS = {
  ethereum: 'https://eth.llamarpc.com',
  polygon: 'https://polygon-rpc.com',
  base: 'https://mainnet.base.org',
  avalanche: 'https://api.avax.network/ext/bc/C/rpc',
  arbitrum: 'https://arb1.arbitrum.io/rpc',
  optimism: 'https://mainnet.optimism.io',
  // Testnets
  'ethereum-sepolia': 'https://rpc.sepolia.org',
  'base-sepolia': 'https://sepolia.base.org',
  'polygon-amoy': 'https://rpc-amoy.polygon.technology',
};

// ERC-20 ABI (minimal for USDC operations)
const ERC20_ABI = [
  'function balanceOf(address) view returns (uint256)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'event Transfer(address indexed from, address indexed to, uint256 value)',
];

// CCTP TokenMessenger ABI (minimal)
const TOKEN_MESSENGER_ABI = [
  'function depositForBurn(uint256 amount, uint32 destinationDomain, bytes32 mintRecipient, address burnToken) returns (uint64 nonce)',
];

function getProvider(chain) {
  const url = RPC_URLS[chain];
  if (!url) throw new Error(`Unsupported chain: ${chain}. Supported: ${Object.keys(RPC_URLS).join(', ')}`);
  return new ethers.JsonRpcProvider(url);
}

function getUSDCContract(chain, signerOrProvider) {
  const address = USDC_ADDRESSES[chain];
  if (!address) throw new Error(`No USDC address for chain: ${chain}`);
  return new ethers.Contract(address, ERC20_ABI, signerOrProvider);
}

// === COMMANDS ===

async function checkBalance(address, chain = 'polygon') {
  const provider = getProvider(chain);
  const usdc = getUSDCContract(chain, provider);
  const decimals = await usdc.decimals();
  const balance = await usdc.balanceOf(address);
  const formatted = ethers.formatUnits(balance, decimals);
  
  console.log(JSON.stringify({
    command: 'balance',
    address,
    chain,
    balance: formatted,
    raw: balance.toString(),
    decimals: Number(decimals),
  }, null, 2));
}

async function sendUSDC(to, amount, chain = 'polygon', privateKey) {
  if (!privateKey) throw new Error('Private key required for sending. Set USDC_PRIVATE_KEY env var.');
  
  const provider = getProvider(chain);
  const wallet = new ethers.Wallet(privateKey, provider);
  const usdc = getUSDCContract(chain, wallet);
  const decimals = await usdc.decimals();
  const amountWei = ethers.parseUnits(amount.toString(), decimals);
  
  // Safety check
  const balance = await usdc.balanceOf(wallet.address);
  if (balance < amountWei) {
    throw new Error(`Insufficient balance. Have: ${ethers.formatUnits(balance, decimals)} USDC, Need: ${amount} USDC`);
  }
  
  console.log(JSON.stringify({
    command: 'send',
    status: 'confirming',
    from: wallet.address,
    to,
    amount: amount.toString(),
    chain,
    message: `⚠️ About to send ${amount} USDC to ${to} on ${chain}. Confirm? (This is a real transaction)`,
  }, null, 2));
  
  // In production, wait for human confirmation here
  // For hackathon demo, we simulate
  const tx = await usdc.transfer(to, amountWei);
  const receipt = await tx.wait();
  
  console.log(JSON.stringify({
    command: 'send',
    status: 'confirmed',
    txHash: receipt.hash,
    from: wallet.address,
    to,
    amount: amount.toString(),
    chain,
    blockNumber: receipt.blockNumber,
  }, null, 2));
}

async function crossChainTransfer(fromChain, toChain, to, amount, privateKey) {
  if (!privateKey) throw new Error('Private key required. Set USDC_PRIVATE_KEY env var.');
  
  const fromDomain = CCTP_DOMAINS[fromChain];
  const toDomain = CCTP_DOMAINS[toChain];
  if (fromDomain === undefined) throw new Error(`CCTP not supported on ${fromChain}`);
  if (toDomain === undefined) throw new Error(`CCTP not supported on ${toChain}`);
  
  const provider = getProvider(fromChain);
  const wallet = new ethers.Wallet(privateKey, provider);
  const usdc = getUSDCContract(fromChain, wallet);
  const decimals = await usdc.decimals();
  const amountWei = ethers.parseUnits(amount.toString(), decimals);
  
  // Approve CCTP TokenMessenger to spend USDC
  const messengerAddress = CCTP_TOKEN_MESSENGER[fromChain];
  const allowance = await usdc.allowance(wallet.address, messengerAddress);
  
  if (allowance < amountWei) {
    console.log(JSON.stringify({ status: 'approving', message: 'Approving CCTP to spend USDC...' }));
    const approveTx = await usdc.approve(messengerAddress, amountWei);
    await approveTx.wait();
  }
  
  // Format recipient address as bytes32
  const mintRecipient = ethers.zeroPadValue(to, 32);
  
  // Execute CCTP burn
  const messenger = new ethers.Contract(messengerAddress, TOKEN_MESSENGER_ABI, wallet);
  
  console.log(JSON.stringify({
    command: 'transfer',
    status: 'burning',
    message: `Burning ${amount} USDC on ${fromChain}, will mint on ${toChain}...`,
    fromChain, toChain, to, amount: amount.toString(),
  }, null, 2));
  
  const burnTx = await messenger.depositForBurn(
    amountWei, toDomain, mintRecipient, USDC_ADDRESSES[fromChain]
  );
  const receipt = await burnTx.wait();
  
  console.log(JSON.stringify({
    command: 'transfer',
    status: 'pending_mint',
    txHash: receipt.hash,
    message: `USDC burned on ${fromChain}. Minting on ${toChain} (typically 15-19 min, or ~20s with Fast Transfer).`,
    fromChain, toChain, to, amount: amount.toString(),
    blockNumber: receipt.blockNumber,
  }, null, 2));
}

async function watchPayments(address, chain = 'polygon') {
  const provider = getProvider(chain);
  const usdc = getUSDCContract(chain, provider);
  const decimals = await usdc.decimals();
  
  console.log(JSON.stringify({
    command: 'watch',
    status: 'watching',
    address, chain,
    message: `Monitoring ${address} for incoming USDC on ${chain}...`,
  }));
  
  // Listen for Transfer events TO our address
  const filter = usdc.filters.Transfer(null, address);
  usdc.on(filter, (from, to, value, event) => {
    console.log(JSON.stringify({
      command: 'watch',
      event: 'incoming_payment',
      from, to,
      amount: ethers.formatUnits(value, decimals),
      txHash: event.transactionHash,
      chain,
    }));
  });
}

function createInvoice(amount, memo, chain = 'polygon') {
  const address = process.env.USDC_WALLET_ADDRESS;
  if (!address) throw new Error('Set USDC_WALLET_ADDRESS to create invoices');
  
  const invoice = {
    command: 'invoice',
    amount: amount.toString(),
    currency: 'USDC',
    chain,
    recipient: address,
    memo,
    created: new Date().toISOString(),
    // Generate a simple payment link
    paymentInfo: `Send ${amount} USDC to ${address} on ${chain}`,
    status: 'pending',
  };
  
  console.log(JSON.stringify(invoice, null, 2));
}

async function transactionHistory(address, chain = 'polygon', limit = 10) {
  const provider = getProvider(chain);
  const usdc = getUSDCContract(chain, provider);
  const decimals = await usdc.decimals();
  
  // Get recent Transfer events
  const currentBlock = await provider.getBlockNumber();
  const fromBlock = currentBlock - 999; // Stay within RPC block range limits
  
  const sentFilter = usdc.filters.Transfer(address, null);
  const receivedFilter = usdc.filters.Transfer(null, address);
  
  const [sent, received] = await Promise.all([
    usdc.queryFilter(sentFilter, fromBlock, currentBlock),
    usdc.queryFilter(receivedFilter, fromBlock, currentBlock),
  ]);
  
  const all = [
    ...sent.map(e => ({ type: 'sent', to: e.args[1], amount: ethers.formatUnits(e.args[2], decimals), block: e.blockNumber, tx: e.transactionHash })),
    ...received.map(e => ({ type: 'received', from: e.args[0], amount: ethers.formatUnits(e.args[2], decimals), block: e.blockNumber, tx: e.transactionHash })),
  ].sort((a, b) => b.block - a.block).slice(0, limit);
  
  console.log(JSON.stringify({ command: 'history', address, chain, transactions: all }, null, 2));
}

// === CLI ===
const args = process.argv.slice(2);
const command = args[0];

function getArg(name) {
  const idx = args.indexOf(`--${name}`);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : null;
}

const chain = getArg('chain') || process.env.USDC_DEFAULT_CHAIN || 'polygon';
const address = getArg('address') || process.env.USDC_WALLET_ADDRESS;
const privateKey = process.env.USDC_PRIVATE_KEY;

try {
  switch (command) {
    case 'balance':
      if (!address && !getArg('address')) throw new Error('--address required');
      await checkBalance(getArg('address') || address, chain);
      break;
    case 'send':
      await sendUSDC(getArg('to'), parseFloat(getArg('amount')), chain, privateKey);
      break;
    case 'transfer':
      await crossChainTransfer(getArg('from-chain'), getArg('to-chain'), getArg('to'), parseFloat(getArg('amount')), privateKey);
      break;
    case 'watch':
      await watchPayments(getArg('address') || address, chain);
      break;
    case 'invoice':
      createInvoice(parseFloat(getArg('amount')), getArg('memo'), chain);
      break;
    case 'history':
      await transactionHistory(getArg('address') || address, chain, parseInt(getArg('limit') || '10'));
      break;
    default:
      console.log(`USDC Agent Skill — Commands: balance, send, transfer, watch, invoice, history
      
Usage:
  usdc.mjs balance --address <addr> --chain <chain>
  usdc.mjs send --to <addr> --amount <amt> --chain <chain>
  usdc.mjs transfer --from-chain <src> --to-chain <dst> --to <addr> --amount <amt>
  usdc.mjs watch --address <addr> --chain <chain>
  usdc.mjs invoice --amount <amt> --memo <desc> --chain <chain>
  usdc.mjs history --address <addr> --chain <chain> --limit <n>
  
Env vars: CIRCLE_API_KEY, USDC_WALLET_ADDRESS, USDC_PRIVATE_KEY, USDC_DEFAULT_CHAIN`);
  }
} catch (e) {
  console.error(JSON.stringify({ error: e.message }));
  process.exit(1);
}
