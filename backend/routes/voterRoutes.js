const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const {
  getElections,
  getElectionById,
  getElectionResults,
  getVoterStatus,
  linkWallet
} = require("../controllers/voterController");

const router = express.Router();

router.get("/elections", getElections);
router.get("/elections/:id", getElectionById);
router.get("/elections/:id/results", getElectionResults);
router.get("/voters/status", protect, getVoterStatus);
router.put("/voters/wallet", protect, linkWallet);

module.exports = router;
