const express = require("express");
const { getTransactions, getTransactionByHash } = require("../controllers/blockchainController");

const router = express.Router();

router.get("/transactions", getTransactions);
router.get("/tx/:hash", getTransactionByHash);

module.exports = router;
