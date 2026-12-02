// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/**
 * @title Decentralized Voting Smart Contract
 * @notice Authoritative on-chain state for elections, voter wallet eligibility, and vote tallying.
 * @dev Never stores passwords or personal identity strings on-chain.
 */
contract Voting {
    address public immutable admin;
    uint256 public electionCount;
    uint256 public registeredVoterCount;

    struct Candidate {
        uint256 id;
        string name;
        string party;
        uint256 voteCount;
    }

    struct Election {
        uint256 id;
        string title;
        uint256 startTime;
        uint256 endTime;
        uint256 candidateCount;
        uint256 totalVotes;
        bool exists;
    }

    mapping(uint256 => Election) private elections;
    mapping(uint256 => mapping(uint256 => Candidate)) private electionCandidates;
    mapping(address => bool) private registeredVoters;
    mapping(uint256 => mapping(address => bool)) private voterHasVoted;

    event ElectionCreated(
        uint256 indexed electionId,
        string title,
        uint256 startTime,
        uint256 endTime
    );

    event CandidateAdded(
        uint256 indexed electionId,
        uint256 indexed candidateId,
        string name,
        string party
    );

    event VoterRegistered(
        address indexed voter,
        uint256 timestamp
    );

    event VoteCast(
        uint256 indexed electionId,
        uint256 indexed candidateId,
        bytes32 indexed voterCommitment,
        uint256 timestamp
    );

    modifier onlyAdmin() {
        require(msg.sender == admin, "Unauthorized: Admin only");
        _;
    }

    modifier onlyRegisteredVoter() {
        require(registeredVoters[msg.sender], "Unauthorized: Wallet not registered to vote");
        _;
    }

    modifier electionExists(uint256 _electionId) {
        require(_electionId > 0 && _electionId <= electionCount && elections[_electionId].exists, "Election does not exist");
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    function createElection(
        string calldata _title,
        uint256 _startTime,
        uint256 _endTime
    ) external onlyAdmin returns (uint256) {
        require(bytes(_title).length > 0, "Title cannot be empty");
        require(_endTime > _startTime, "End time must be after start time");

        electionCount++;
        elections[electionCount] = Election({
            id: electionCount,
            title: _title,
            startTime: _startTime,
            endTime: _endTime,
            candidateCount: 0,
            totalVotes: 0,
            exists: true
        });

        emit ElectionCreated(electionCount, _title, _startTime, _endTime);
        return electionCount;
    }

    function addCandidate(
        uint256 _electionId,
        string calldata _name,
        string calldata _party
    ) external onlyAdmin electionExists(_electionId) returns (uint256) {
        require(bytes(_name).length > 0, "Candidate name cannot be empty");
        Election storage election = elections[_electionId];
        require(block.timestamp < election.endTime, "Cannot add candidates after election ends");
        require(election.totalVotes == 0, "Cannot modify candidates once voting has begun");

        election.candidateCount++;
        uint256 candidateId = election.candidateCount;

        electionCandidates[_electionId][candidateId] = Candidate({
            id: candidateId,
            name: _name,
            party: _party,
            voteCount: 0
        });

        emit CandidateAdded(_electionId, candidateId, _name, _party);
        return candidateId;
    }

    function registerVoter(address _voter) external onlyAdmin {
        require(_voter != address(0), "Invalid wallet address");
        require(!registeredVoters[_voter], "Voter wallet already registered");

        registeredVoters[_voter] = true;
        registeredVoterCount++;

        emit VoterRegistered(_voter, block.timestamp);
    }

    function castVote(
        uint256 _electionId,
        uint256 _candidateId
    ) external onlyRegisteredVoter electionExists(_electionId) {
        Election storage election = elections[_electionId];

        require(block.timestamp >= election.startTime, "Election has not started yet");
        require(block.timestamp <= election.endTime, "Election has already ended");
        require(!voterHasVoted[_electionId][msg.sender], "Double voting not allowed");
        require(_candidateId > 0 && _candidateId <= election.candidateCount, "Invalid candidate ID");

        voterHasVoted[_electionId][msg.sender] = true;
        electionCandidates[_electionId][_candidateId].voteCount++;
        election.totalVotes++;

        bytes32 commitment = keccak256(abi.encodePacked(msg.sender, _electionId));

        emit VoteCast(_electionId, _candidateId, commitment, block.timestamp);
    }

    function getElectionDetails(uint256 _electionId)
        external
        view
        electionExists(_electionId)
        returns (
            uint256 id,
            string memory title,
            uint256 startTime,
            uint256 endTime,
            uint256 candidateCount,
            uint256 totalVotes
        )
    {
        Election storage e = elections[_electionId];
        return (e.id, e.title, e.startTime, e.endTime, e.candidateCount, e.totalVotes);
    }

    function getCandidates(uint256 _electionId)
        external
        view
        electionExists(_electionId)
        returns (Candidate[] memory)
    {
        uint256 count = elections[_electionId].candidateCount;
        Candidate[] memory list = new Candidate[](count);
        for (uint256 i = 1; i <= count; i++) {
            list[i - 1] = electionCandidates[_electionId][i];
        }
        return list;
    }

    function getResults(uint256 _electionId)
        external
        view
        electionExists(_electionId)
        returns (Candidate[] memory candidates, uint256 totalVotes)
    {
        uint256 count = elections[_electionId].candidateCount;
        Candidate[] memory list = new Candidate[](count);
        for (uint256 i = 1; i <= count; i++) {
            list[i - 1] = electionCandidates[_electionId][i];
        }
        return (list, elections[_electionId].totalVotes);
    }

    function hasVoted(uint256 _electionId, address _voter)
        external
        view
        electionExists(_electionId)
        returns (bool)
    {
        return voterHasVoted[_electionId][_voter];
    }

    function isRegisteredVoter(address _voter) external view returns (bool) {
        return registeredVoters[_voter];
    }
}
