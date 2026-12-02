const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgresql://postgres:postgres@127.0.0.1:5432/blockchain_voting_db"
});

const initDB = async () => {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        email VARCHAR(160) UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        voter_id VARCHAR(60) UNIQUE NOT NULL,
        role VARCHAR(20) NOT NULL DEFAULT 'voter' CHECK (role IN ('admin', 'voter')),
        wallet_address VARCHAR(64) DEFAULT '',
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS elections (
        id SERIAL PRIMARY KEY,
        title VARCHAR(200) NOT NULL,
        description TEXT NOT NULL,
        start_time TIMESTAMPTZ NOT NULL,
        end_time TIMESTAMPTZ NOT NULL,
        contract_election_id INTEGER UNIQUE NOT NULL,
        tx_hash VARCHAR(100) DEFAULT '',
        status VARCHAR(20) NOT NULL DEFAULT 'Upcoming' CHECK (status IN ('Upcoming', 'Active', 'Completed')),
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS candidates (
        id SERIAL PRIMARY KEY,
        name VARCHAR(140) NOT NULL,
        party VARCHAR(140) NOT NULL,
        symbol VARCHAR(20) DEFAULT '🗳️',
        image TEXT DEFAULT '',
        election_id INTEGER NOT NULL REFERENCES elections(id) ON DELETE CASCADE,
        contract_candidate_id INTEGER NOT NULL,
        tx_hash VARCHAR(100) DEFAULT '',
        UNIQUE (election_id, contract_candidate_id)
      );
    `);
    console.log("PostgreSQL connected & schema verified.");
  } finally {
    client.release();
  }
};

module.exports = { pool, initDB };
