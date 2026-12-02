const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");

const artifactPath = path.join(__dirname, "contractArtifact.json");

function loadArtifact() {
  if (!fs.existsSync(artifactPath)) {
    throw new Error("Contract artifact not found. Run 'npm run deploy:local' inside /blockchain first.");
  }
  return JSON.parse(fs.readFileSync(artifactPath, "utf8"));
}

function getProvider() {
  return new ethers.JsonRpcProvider(process.env.RPC_URL || "http://127.0.0.1:8545");
}

function getReadContract() {
  const { address, abi } = loadArtifact();
  return new ethers.Contract(address, abi, getProvider());
}

function getAdminContract() {
  const { address, abi } = loadArtifact();
  const privateKey = process.env.ADMIN_PRIVATE_KEY;
  if (!privateKey) {
    throw new Error("ADMIN_PRIVATE_KEY missing in backend/.env");
  }
  const wallet = new ethers.Wallet(privateKey, getProvider());
  return new ethers.Contract(address, abi, wallet);
}

function getContractInfo() {
  const { address, chainId, adminAddress } = loadArtifact();
  return { address, chainId, adminAddress };
}

module.exports = {
  getProvider,
  getReadContract,
  getAdminContract,
  getContractInfo
};
