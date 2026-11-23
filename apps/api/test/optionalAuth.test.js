const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { fakeDb, resetDb, mockRes } = require("./helpers/setup");
const jwt = require("jsonwebtoken");
const optionalAuth = require("../middleware/optionalAuth");

let user;

beforeEach(async () => {
  resetDb();
  user = await fakeDb.users.insert({ name: "Ada", email: "ada@example.com", password: "hash" });
});

const run = async (authorization) => {
  const req = { headers: authorization ? { authorization } : {} };
  const res = mockRes();
  let nextCalled = false;
  await optionalAuth(req, res, () => {
    nextCalled = true;
  });
  return { req, res, nextCalled };
};

const sign = (options) => jwt.sign({ id: user._id }, process.env.JWT_SECRET, options);

test("no token is treated as anonymous", async () => {
  const { req, nextCalled } = await run(undefined);
  assert.equal(nextCalled, true);
  assert.equal(req.user, undefined);
});

test("a malformed token is treated as anonymous", async () => {
  const { req, nextCalled } = await run("Bearer not-a-real-token");
  assert.equal(nextCalled, true);
  assert.equal(req.user, undefined);
});

test("a token signed with the wrong secret is treated as anonymous", async () => {
  const forged = jwt.sign({ id: user._id }, "some-other-secret");
  const { req, nextCalled } = await run(`Bearer ${forged}`);
  assert.equal(nextCalled, true);
  assert.equal(req.user, undefined);
});

test("an expired token gets 401 TOKEN_EXPIRED", async () => {
  const { res, nextCalled } = await run(`Bearer ${sign({ expiresIn: -10 })}`);
  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.code, "TOKEN_EXPIRED");
});

test("a valid token sets req.user without the password", async () => {
  const { req, nextCalled } = await run(`Bearer ${sign({ expiresIn: "5m" })}`);
  assert.equal(nextCalled, true);
  assert.equal(req.user._id, user._id);
  assert.equal(req.user.password, undefined);
});

test("a valid token for a deleted user is treated as anonymous", async () => {
  const token = sign({ expiresIn: "5m" });
  resetDb();
  const { req, nextCalled } = await run(`Bearer ${token}`);
  assert.equal(nextCalled, true);
  assert.equal(req.user, undefined);
});
