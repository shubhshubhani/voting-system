const jwt = require("jsonwebtoken");
const { pool } = require("../config/db");
const { formatUserRow } = require("../utils/helpers");

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Not authorized: missing token" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const { rows } = await pool.query(
      "SELECT id, name, email, voter_id, role, wallet_address, created_at FROM users WHERE id = $1",
      [decoded.id]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: "Not authorized: user not found" });
    }

    req.user = formatUserRow(rows[0]);
    next();
  } catch (err) {
    return res.status(401).json({ message: "Not authorized: invalid or expired token" });
  }
};

const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: "Forbidden: insufficient role permissions" });
  }
  next();
};

module.exports = { protect, authorize };
