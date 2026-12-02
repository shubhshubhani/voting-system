import { ethers } from "ethers";
import contractArtifact from "../contracts/contractArtifact.json";

export const HARDHAT_CHAIN_ID = 31337;
export const HARDHAT_CHAIN_HEX = "0x7a69";

export function getContractWithSigner(signer) {
  return new ethers.Contract(contractArtifact.address, contractArtifact.abi, signer);
}

export function getReadOnlyContract() {
  const provider = window.ethereum
    ? new ethers.BrowserProvider(window.ethereum)
    : new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  return new ethers.Contract(contractArtifact.address, contractArtifact.abi, provider);
}

export async function checkVoterEligibilityOnChain(contractElectionId, walletAddress) {
  const contract = getReadOnlyContract();
  const [isRegistered, hasVoted] = await Promise.all([
    contract.isRegisteredVoter(walletAddress),
    contract.hasVoted(contractElectionId, walletAddress)
  ]);
  return { isRegistered, hasVoted };
}

export async function castVoteOnChain(signer, contractElectionId, contractCandidateId) {
  try {
    const rpc = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
    const latestBlock = await rpc.getBlock("latest");
    const nowSec = Math.floor(Date.now() / 1000);
    if (latestBlock && nowSec > Number(latestBlock.timestamp)) {
      await rpc.send("evm_setNextBlockTimestamp", [nowSec]);
    }
  } catch (_) {}

  const contract = getContractWithSigner(signer);
  const tx = await contract.castVote(contractElectionId, contractCandidateId);
  const receipt = await tx.wait();

  if (!receipt || receipt.status !== 1) {
    throw new Error("Blockchain transaction reverted.");
  }

  const voterAddress = await signer.getAddress();
  const confirmedVoted = await contract.hasVoted(contractElectionId, voterAddress);
  if (!confirmedVoted) {
    throw new Error("Vote confirmation check failed against smart contract state.");
  }

  return {
    txHash: receipt.hash,
    blockNumber: receipt.blockNumber,
    gasUsed: receipt.gasUsed.toString()
  };
}
