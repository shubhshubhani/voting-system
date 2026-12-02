require("dotenv").config();
const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { pool, initDB } = require("../config/db");
const app = require("../server");

describe("Backend Authentication & RBAC Tests (PostgreSQL)", () => {
  let voterToken = "";
  const testEmail = `testvoter_${Date.now()}@college.edu`;

  before(async () => {
    await initDB();
  });

  after(async () => {
    await pool.query("DELETE FROM users WHERE email = $1", [testEmail]);
    await pool.end();
  });

  it("Registers a new voter and hashes password", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Test Student",
      email: testEmail,
      password: "Password123",
      voterId: `TEST-${Date.now()}`
    });
    assert.equal(res.statusCode, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.user.role, "voter");
    voterToken = res.body.token;
  });

  it("Logs in registered voter and accesses /api/auth/profile", async () => {
    const loginRes = await request(app).post("/api/auth/login").send({
      email: testEmail,
      password: "Password123"
    });
    assert.equal(loginRes.statusCode, 200);
    assert.ok(loginRes.body.token);

    const profileRes = await request(app)
      .get("/api/auth/profile")
      .set("Authorization", `Bearer ${loginRes.body.token}`);
    assert.equal(profileRes.statusCode, 200);
    assert.equal(profileRes.body.user.email, testEmail);
  });

  it("Blocks voter token from accessing admin-only routes (403 Forbidden)", async () => {
    const res = await request(app)
      .get("/api/admin/voters")
      .set("Authorization", `Bearer ${voterToken}`);
    assert.equal(res.statusCode, 403);
  });

  it("Blocks unauthenticated requests to protected routes (401 Unauthorized)", async () => {
    const res = await request(app).get("/api/auth/profile");
    assert.equal(res.statusCode, 401);
  });
});
