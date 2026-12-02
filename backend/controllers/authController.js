const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { validationResult } = require("express-validator");
const { ethers } = require("ethers");
const { pool } = require("../config/db");
const { formatUserRow } = require("../utils/helpers");

const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d"
  });

exports.register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const { name, email, password, voterId, walletAddress } = req.body;
    const cleanEmail = email.toLowerCase().trim();
    const cleanVoterId = voterId.toUpperCase().trim();

    const dup = await pool.query(
      "SELECT id FROM users WHERE email = $1 OR voter_id = $2",
      [cleanEmail, cleanVoterId]
    );
    if (dup.rows.length > 0) {
      return res.status(409).json({ message: "Email or Voter ID is already registered" });
    }

    let cleanWallet = "";
    if (walletAddress && walletAddress.trim()) {
      if (!ethers.isAddress(walletAddress.trim())) {
        return res.status(400).json({ message: "Invalid Ethereum wallet address" });
      }
      cleanWallet = walletAddress.trim().toLowerCase();
      const walletDup = await pool.query("SELECT id FROM users WHERE wallet_address = $1", [cleanWallet]);
      if (walletDup.rows.length > 0) {
        return res.status(409).json({ message: "Wallet address already linked to another voter" });
      }
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const { rows } = await pool.query(
      `INSERT INTO users (name, email, password_hash, voter_id, role, wallet_address)
       VALUES ($1, $2, $3, $4, 'voter', $5)
       RETURNING id, name, email, voter_id, role, wallet_address, created_at`,
      [name.trim(), cleanEmail, passwordHash, cleanVoterId, cleanWallet]
    );

    const user = formatUserRow(rows[0]);
    res.status(201).json({ token: signToken(user), user });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { email, password } = req.body;
    const { rows } = await pool.query(
      "SELECT id, name, email, password_hash, voter_id, role, wallet_address, created_at FROM users WHERE email = $1",
      [email.toLowerCase().trim()]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const valid = await bcrypt.compare(password, rows[0].password_hash);
    if (!valid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const user = formatUserRow(rows[0]);
    res.json({ token: signToken(user), user });
  } catch (err) {
    next(err);
  }
};

exports.getProfile = async (req, res) => {
  res.json({ user: req.user });
};
