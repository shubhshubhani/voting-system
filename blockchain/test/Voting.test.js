const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("Voting Smart Contract", function () {
  let voting, admin, voter1, voter2, unregistered;

  beforeEach(async function () {
    [admin, voter1, voter2, unregistered] = await ethers.getSigners();
    const Voting = await ethers.getContractFactory("Voting");
    voting = await Voting.deploy();
    await voting.waitForDeployment();
  });

  async function setupElection(startOffset = 60, duration = 3600) {
    const now = await time.latest();
    const startTime = now + startOffset;
    const endTime = startTime + duration;
    await voting.connect(admin).createElection("Student Council 2026", startTime, endTime);
    await voting.connect(admin).addCandidate(1, "Aarav Sharma", "Progressive Tech");
    await voting.connect(admin).addCandidate(1, "Priya Verma", "Campus Unity");
    return { startTime, endTime };
  }

  it("1. Allows admin to create an election successfully", async function () {
    const now = await time.latest();
    await expect(voting.connect(admin).createElection("BCA Elections", now + 100, now + 5000))
      .to.emit(voting, "ElectionCreated")
      .withArgs(1, "BCA Elections", now + 100, now + 5000);

    const details = await voting.getElectionDetails(1);
    expect(details.title).to.equal("BCA Elections");
    expect(await voting.electionCount()).to.equal(1);
  });

  it("2. Rejects unauthorized election creation", async function () {
    const now = await time.latest();
    await expect(
      voting.connect(voter1).createElection("Fake Election", now + 100, now + 5000)
    ).to.be.revertedWith("Unauthorized: Admin only");
  });

  it("3. Allows admin to register eligible voter wallets", async function () {
    await expect(voting.connect(admin).registerVoter(voter1.address))
      .to.emit(voting, "VoterRegistered");

    expect(await voting.isRegisteredVoter(voter1.address)).to.equal(true);
    expect(await voting.registeredVoterCount()).to.equal(1);
  });

  it("4. Rejects unauthorized candidate creation", async function () {
    await setupElection();
    await expect(
      voting.connect(voter1).addCandidate(1, "Rogue Candidate", "None")
    ).to.be.revertedWith("Unauthorized: Admin only");
  });

  it("5. Rejects voting before election starts", async function () {
    await setupElection(500, 3600);
    await voting.connect(admin).registerVoter(voter1.address);

    await expect(voting.connect(voter1).castVote(1, 1))
      .to.be.revertedWith("Election has not started yet");
  });

  it("6. Allows registered voter to cast a vote during active window", async function () {
    const { startTime } = await setupElection(60, 3600);
    await voting.connect(admin).registerVoter(voter1.address);
    await time.increaseTo(startTime + 10);

    await expect(voting.connect(voter1).castVote(1, 1))
      .to.emit(voting, "VoteCast");

    expect(await voting.hasVoted(1, voter1.address)).to.equal(true);
  });

  it("7. Prevents double voting from the same wallet", async function () {
    const { startTime } = await setupElection(60, 3600);
    await voting.connect(admin).registerVoter(voter1.address);
    await time.increaseTo(startTime + 10);

    await voting.connect(voter1).castVote(1, 1);
    await expect(voting.connect(voter1).castVote(1, 2))
      .to.be.revertedWith("Double voting not allowed");
  });

  it("8. Rejects voting after election ends", async function () {
    const { endTime } = await setupElection(60, 3600);
    await voting.connect(admin).registerVoter(voter1.address);
    await time.increaseTo(endTime + 10);

    await expect(voting.connect(voter1).castVote(1, 1))
      .to.be.revertedWith("Election has already ended");
  });

  it("9. Rejects unregistered voters and tallies votes accurately", async function () {
    const { startTime } = await setupElection(60, 3600);
    await voting.connect(admin).registerVoter(voter1.address);
    await voting.connect(admin).registerVoter(voter2.address);
    await time.increaseTo(startTime + 10);

    await expect(voting.connect(unregistered).castVote(1, 1))
      .to.be.revertedWith("Unauthorized: Wallet not registered to vote");

    await voting.connect(voter1).castVote(1, 1);
    await voting.connect(voter2).castVote(1, 1);

    const [candidates, totalVotes] = await voting.getResults(1);
    expect(totalVotes).to.equal(2);
    expect(candidates[0].voteCount).to.equal(2);
    expect(candidates[1].voteCount).to.equal(0);
  });
});
