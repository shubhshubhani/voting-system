const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying Voting contract with Admin account:", deployer.address);

  const Voting = await hre.ethers.getContractFactory("Voting");
  const voting = await Voting.deploy();
  await voting.waitForDeployment();

  const contractAddress = await voting.getAddress();
  console.log("Voting contract deployed at:", contractAddress);

  const artifact = await hre.artifacts.readArtifact("Voting");
  const payload = {
    address: contractAddress,
    chainId: 31337,
    adminAddress: deployer.address,
    abi: artifact.abi
  };

  const targets = [
    path.join(__dirname, "../../backend/config/contractArtifact.json"),
    path.join(__dirname, "../../frontend/src/contracts/contractArtifact.json")
  ];

  for (const targetPath of targets) {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.writeFileSync(targetPath, JSON.stringify(payload, null, 2));
    console.log("Exported artifact to:", targetPath);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
