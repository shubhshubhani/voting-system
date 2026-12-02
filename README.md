# Decentralized Blockchain-Based Voting System (PostgreSQL + Hardhat + React)

A complete BCA final-year project combining **React 19 + Vite + Tailwind CSS v4**, **Node.js + Express + PostgreSQL (`pg`)**, and **Solidity + Hardhat + Ethers.js v6 + MetaMask**.

## Architecture & On-Chain vs. Off-Chain Split
- **PostgreSQL (`users`, `elections`, `candidates`):** Stores off-chain authentication credentials (`bcrypt` hashes), voter profiles, election descriptions, and candidate UI metadata/images. **Never** acts as the source of truth for vote tallies.
- **Solidity Smart Contract (`Voting.sol`):** Enforces admin-only election/candidate creation, registered wallet eligibility, active voting windows (`startTime` to `endTime`), one-vote-per-wallet per election, and authoritative on-chain vote counts.

## Security & Academic Limitations
1. **Identity vs. Wallet:** Blockchain verifies cryptographic signatures from a wallet address, not real-world student/citizen identity. An admin must verify voter eligibility before whitelisting a wallet.
2. **Privacy & Ballot Secrecy:** Public blockchains expose transaction metadata and timestamps. Although `VoteCast` emits a `keccak256` commitment rather than a plaintext voter ID, this academic prototype does **not** implement zero-knowledge proofs or mixnets for full cryptographic ballot secrecy.

## Windows PowerShell Setup & Run Guide

### 1. Install Dependencies
```powershell
cd blockchain; npm install; cd ..
cd backend; npm install; cd ..
cd frontend; npm install; cd ..
```

### 2. Configure Environment & Create PostgreSQL Database
```powershell
Copy-Item .env.example backend\.env
# Ensure PostgreSQL service is running, then create the database:
psql -U postgres -c "CREATE DATABASE blockchain_voting_db;"
```

### 3. Start Local Hardhat Blockchain (Terminal 1)
```powershell
cd blockchain
npx hardhat node
```

### 4. Deploy Smart Contract & Run Tests (Terminal 2)
```powershell
cd blockchain
npx hardhat test
npm run deploy:local
```

### 5. Seed PostgreSQL & Blockchain Demo Data (Terminal 2)
```powershell
cd ..\backend
npm run seed
npm test
```

### 6. Configure MetaMask for Localhost
- Network Name: `Hardhat Localhost 8545`
- RPC URL: `http://127.0.0.1:8545`
- Chain ID: `31337`
- Currency Symbol: `ETH`
- Import Hardhat Account #1 private key (`0x59c699...` printed by `npx hardhat node`) into MetaMask to vote as **Ananya Verma** (`ananya@college.edu` / `Voter@123`).

### 7. Start Backend & Frontend
```powershell
# Terminal 2 - Backend API
cd backend
npm run dev

# Terminal 3 - React Frontend
cd frontend
npm run dev
```
Open `http://localhost:5173` in your browser.
Shubhani SHubh