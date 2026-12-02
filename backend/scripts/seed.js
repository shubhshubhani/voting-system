require("dotenv").config();
const bcrypt = require("bcryptjs");
const { pool, initDB } = require("../config/db");
const { getAdminContract } = require("../config/blockchain");

const HARDHAT_ADMIN = "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266";
const HARDHAT_VOTER_1 = "0x70997970c51812dc3a010c7d01b50e0d17dc79c8";
const HARDHAT_VOTER_2 = "0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc";

async function seed() {
  await initDB();
  console.log("Resetting PostgreSQL tables...");
  await pool.query("TRUNCATE TABLE candidates, elections, users RESTART IDENTITY CASCADE");

  const adminPass = await bcrypt.hash("Admin@123", 12);
  const voterPass = await bcrypt.hash("Voter@123", 12);

  await pool.query(
    `INSERT INTO users (name, email, password_hash, voter_id, role, wallet_address)
     VALUES
       ($1, $2, $3, $4, 'admin', $5),
       ($6, $7, $8, $9, 'voter', $10),
       ($11, $12, $13, $14, 'voter', $15)`,
    [
      "Shubhani Shubh (Admin)", "admin@college.edu", adminPass, "ADMIN-001", HARDHAT_ADMIN,
      "Ananya Verma", "ananya@college.edu", voterPass, "BCA-2026-101", HARDHAT_VOTER_1,
      "Rohan Das", "rohan@college.edu", voterPass, "BCA-2026-102", HARDHAT_VOTER_2
    ]
  );

  const contract = getAdminContract();
  const signer = contract.runner;
  let nextNonce = await signer.provider.getTransactionCount(signer.address, "latest");

  for (const addr of [HARDHAT_VOTER_1, HARDHAT_VOTER_2]) {
    const exists = await contract.isRegisteredVoter(addr);
    if (!exists) {
      const tx = await contract.registerVoter(addr, { nonce: nextNonce++ });
      await tx.wait();
      console.log("Registered voter on-chain:", addr);
    }
  }

  console.log("\n✅ Clean seed complete (0 elections created — ready for Admin demo)!");
  await pool.end();
}

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});