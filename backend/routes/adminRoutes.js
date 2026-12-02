const express = require("express");
const { body } = require("express-validator");
const { protect, authorize } = require("../middleware/authMiddleware");
const {
  createElection,
  getAdminElections,
  addCandidate,
  getVoters,
  registerVoterOnChain,
  getAdminResults
} = require("../controllers/adminController");

const router = express.Router();

router.use(protect, authorize("admin"));

router.post(
  "/elections",
  [
    body("title").trim().notEmpty().withMessage("Title is required"),
    body("description").trim().notEmpty().withMessage("Description is required"),
    body("startTime").notEmpty().withMessage("Start time is required"),
    body("endTime").notEmpty().withMessage("End time is required")
  ],
  createElection
);

router.get("/elections", getAdminElections);

router.post(
  "/candidates",
  [
    body("electionId").notEmpty().withMessage("Election ID is required"),
    body("name").trim().notEmpty().withMessage("Candidate name is required"),
    body("party").trim().notEmpty().withMessage("Party name is required")
  ],
  addCandidate
);

router.get("/voters", getVoters);
router.post("/voters/register", registerVoterOnChain);
router.get("/results", getAdminResults);

module.exports = router;
