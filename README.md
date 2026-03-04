# RandX Full-Stack — Backend + Frontend

Deploy contracts, auto-export ABIs and addresses, and run the dApp end-to-end.

## Architecture

```
repo/
  backend/                          # Truffle project
    build/contracts/                # ABIs & network data (generated)
    scripts/export-artifacts.js     # Copies ABIs + writes addresses.json
  front/
    src/contracts/
      RandXIdentityRegistry.json    # ABI (auto-copied)
      RandXToken.json               # ABI (auto-copied)
      ReserveOracle.json            # ABI (auto-copied)
      addresses.json                # Deployed addresses per network (auto-generated)
```

## Prerequisites

- **Node.js** ≥ 18 and npm ≥ 8
- **Truffle**: `npm i -g truffle`
- **Local EVM**: Ganache GUI/CLI or Anvil
- **MetaMask**: connected to the same RPC as your local chain

## Quick Start

**1. Start a local chain**

```bash
# Ganache GUI — click Quickstart (RPC 127.0.0.1:7545)
# or Ganache CLI / Anvil:
npx ganache --port 8545 --chain.chainId 1337
```

**2. Install dependencies**

```bash
cd backend && npm install
cd ../front && npm install
```

**3. Deploy contracts and export artifacts**

```bash
cd backend
npm run deploy    # compile → migrate → export ABIs + addresses to front/src/contracts/
```

This single command compiles Solidity, deploys to your local network, and writes ABI files plus `addresses.json` into the frontend.

**4. Run the frontend**

```bash
cd front
npm start
```

Open `http://localhost:3000` and connect MetaMask to the same network.

## Network Configuration

Edit `backend/truffle-config.js` to match your local chain's RPC port and chain ID. Ganache GUI defaults to port `7545`; Ganache CLI and Anvil typically use `8545`. The Solidity compiler is set to `0.8.20` with the optimizer enabled.

For testnet deployment (e.g. Sepolia), add a network entry using `@truffle/hdwallet-provider`, then run:

```bash
truffle migrate --network sepolia
node scripts/export-artifacts.js
```

The export script automatically picks up the new network's addresses.

## Using Contracts in the Frontend

Import ABIs and addresses where you instantiate contracts (ethers v6 example):

```ts
import { BrowserProvider, Contract } from "ethers";
import registryAbi from "../contracts/RandXIdentityRegistry.json";
import tokenAbi    from "../contracts/RandXToken.json";
import oracleAbi   from "../contracts/ReserveOracle.json";
import addresses   from "../contracts/addresses.json";

export async function getContracts() {
  const provider = new BrowserProvider((window as any).ethereum);
  const signer   = await provider.getSigner();

  return {
    provider,
    signer,
    registry: new Contract(addresses.RandXIdentityRegistry, registryAbi.abi, signer),
    token:    new Contract(addresses.RandXToken, tokenAbi.abi, signer),
    oracle:   new Contract(addresses.ReserveOracle, oracleAbi.abi, signer),
  };
}
```

## Smoke Test

After deploying, open the Truffle console (`npm run console` from `backend/`) and walk through the core flow:

```js
const registry = await RandXIdentityRegistry.deployed();
const token    = await RandXToken.deployed();
const accounts = await web3.eth.getAccounts();

// Owner adds an issuer
await registry.addIssuer(accounts[1], { from: accounts[0] });

// Issuer verifies a user
await registry.confirmIdentity(accounts[3], { from: accounts[1] });

// Owner sets minter role
await token.setMinter(accounts[2], { from: accounts[0] });

// Minter mints to the verified user
await token.mint(accounts[3], web3.utils.toWei("1000"), { from: accounts[2] });
```

Then refresh the frontend to confirm the balance appears and transfers work between verified users.

## Troubleshooting

**Wrong network / no code at address** — MetaMask RPC must match your deployment node and chain ID.

**Addresses are null in `addresses.json`** — Contracts didn't deploy or `networks` is empty in the build artifacts. Ensure your chain is running, then re-run `npm run deploy`.

**"caller is not the owner"** — Role mismatch. Verify the calling account matches the expected role: `await registry.owner()` or `await token.owner()`.

**Checksum errors** — Use addresses from `web3.eth.getAccounts()` or `web3.utils.toChecksumAddress()`.

**Frontend shows stale addresses** — Re-run `npm run deploy` to refresh exported artifacts.

## Security Notes

- Never commit private keys. The frontend must not contain secrets.
- Privileged actions (adding issuers, setting minters) should only be callable from owner accounts.
- Always verify that both sender and recipient are registered before transfers.
