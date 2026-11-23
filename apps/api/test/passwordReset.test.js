const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { fakeDb, resetDb, mockRes } = require("./helpers/setup");
const bcrypt = require("bcrypt");
const { createHash } = require("node:crypto");
const config = require("../config/env");
const mailer = require("../libs/mailer");
const Token = require("../models/Token");
const { generateTokens } = require("../config/jwt");
const authController = require("../controllers/authController");

let user;
let sent;
let logged;
let originalLog;
let originalError;

const NOT_A_TOKEN = "z".repeat(64);

const call = async (handler, body) => {
  const res = mockRes();
  await handler({ body, headers: {} }, res);
  return res;
};

const requestReset = (email) => call(authController.forgotPassword, { email });

/** The plain token from the most recent email "sent". */
const lastToken = () => {
  const match = /reset-password#token=([a-f0-9]{64})/.exec(sent[sent.length - 1].text);
  return match[1];
};

beforeEach(async () => {
  resetDb();
  sent = [];
  logged = [];
  originalLog = console.log;
  originalError = console.error;
  console.log = (...args) => logged.push(args.join(" "));
  console.error = (...args) => logged.push(args.join(" "));
  mailer.setTransport({ sendMail: async (message) => sent.push(message) });
  config.demo.email = "demo@example.com";
  user = await fakeDb.users.insert({
    name: "Ada",
    email: "ada@example.com",
    password: await bcrypt.hash("old-password", 4),
  });
});

afterEach(() => {
  console.log = originalLog;
  console.error = originalError;
  mailer.setTransport(null);
  config.isProduction = false;
  config.demo.email = undefined;
});

// 2.3 token handling ---------------------------------------------------------

test("only a hash of the token is stored, never the token itself", async () => {
  await requestReset("ada@example.com");
  const plain = lastToken();
  const stored = fakeDb.store.tokens.filter((t) => t.type === "password-reset");

  assert.equal(stored.length, 1);
  assert.notEqual(stored[0].token, plain);
  assert.equal(stored[0].token, createHash("sha256").update(plain).digest("hex"));
  assert.ok(!JSON.stringify(stored).includes(plain));
});

test("a token expires after one hour", async () => {
  await requestReset("ada@example.com");
  const plain = lastToken();
  const [doc] = fakeDb.store.tokens;
  const hourFromNow = doc.expiresAt.getTime() - Date.now();
  assert.ok(hourFromNow > 59 * 60_000 && hourFromNow <= 60 * 60_000);

  await Token.verifyPasswordResetToken(plain); // still fine
  doc.expiresAt = new Date(Date.now() - 1000);
  await assert.rejects(Token.verifyPasswordResetToken(plain), (e) => e.code === "INVALID_RESET_TOKEN");
});

test("a second request makes the first link stop working", async () => {
  await requestReset("ada@example.com");
  const first = lastToken();
  await requestReset("ada@example.com");
  const second = lastToken();

  assert.notEqual(first, second);
  await assert.rejects(Token.verifyPasswordResetToken(first), (e) => e.code === "INVALID_RESET_TOKEN");
  await Token.verifyPasswordResetToken(second);
});

test("malformed tokens are rejected before any database lookup", async () => {
  fakeDb.calls.total = 0;
  for (const bad of [undefined, null, 42, "", "short", "G".repeat(64), "a".repeat(63), "a".repeat(65)]) {
    await assert.rejects(Token.verifyPasswordResetToken(bad), (e) => e.code === "INVALID_RESET_TOKEN");
  }
  assert.equal(fakeDb.calls.total, 0);
});

// 2.4 forgot password ----------------------------------------------------------

test("a registered email gets one email with a link to the web app", async () => {
  const res = await requestReset("ada@example.com");
  assert.equal(res.statusCode, 200);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "ada@example.com");
  assert.ok(sent[0].text.includes(`${config.mail.webAppUrl}/reset-password#token=`));
});

test("registered, unknown, demo and missing-account requests get identical responses", async () => {
  await fakeDb.users.insert({ name: "Demo", email: "demo@example.com", password: "x", isDemo: true });

  const registered = await requestReset("ada@example.com");
  const unknown = await requestReset("nobody@example.com");
  const demo = await requestReset("demo@example.com");

  assert.equal(unknown.statusCode, registered.statusCode);
  assert.deepEqual(unknown.body, registered.body);
  assert.equal(demo.statusCode, registered.statusCode);
  assert.deepEqual(demo.body, registered.body);
});

test("no email is sent and no token is created for unknown or demo accounts", async () => {
  await fakeDb.users.insert({ name: "Demo", email: "demo@example.com", password: "x", isDemo: true });
  await requestReset("nobody@example.com");
  await requestReset("demo@example.com");
  assert.equal(sent.length, 0);
  assert.equal(fakeDb.store.tokens.length, 0);
});

test("the fourth request in an hour looks the same but sends nothing", async () => {
  const bodies = [];
  for (let i = 0; i < 4; i++) bodies.push((await requestReset("ada@example.com")).body);
  assert.equal(sent.length, 3);
  assert.deepEqual(bodies[3], bodies[0]);
});

test("nothing logged during a request contains the token", async () => {
  await requestReset("ada@example.com");
  const plain = lastToken();
  assert.ok(!logged.some((line) => line.includes(plain)));
});

test("a missing or non-string email is a 400", async () => {
  assert.equal((await call(authController.forgotPassword, {})).statusCode, 400);
  assert.equal((await call(authController.forgotPassword, { email: { $ne: "" } })).statusCode, 400);
});

test("a provider failure for a real account is a 503 and leaves no usable token behind", async () => {
  mailer.setTransport({
    sendMail: async () => {
      throw new Error("provider down");
    },
  });
  const res = await requestReset("ada@example.com");
  assert.equal(res.statusCode, 503);
  assert.equal(res.body.code, "EMAIL_UNAVAILABLE");
  assert.equal(fakeDb.store.tokens.length, 0);
  assert.equal(await Token.countRecentPasswordResets(user._id), 0, "a failed send does not count against the limit");
});

test("with email not configured in production the request says so, for every email alike", async () => {
  mailer.setTransport(null);
  config.isProduction = true;
  const known = await requestReset("ada@example.com");
  const unknown = await requestReset("nobody@example.com");
  assert.equal(known.statusCode, 503);
  assert.deepEqual(known.body, unknown.body);
  assert.equal(known.body.code, "EMAIL_UNAVAILABLE");
});

// 2.5 reset password -----------------------------------------------------------

test("a valid link sets the new password and cannot be used twice", async () => {
  await requestReset("ada@example.com");
  const token = lastToken();

  const res = await call(authController.resetPassword, { token, newPassword: "brand-new-pass" });
  assert.equal(res.statusCode, 200);

  const stored = await fakeDb.users.findOne({ _id: user._id });
  assert.equal(await bcrypt.compare("brand-new-pass", stored.password), true);
  assert.equal(await bcrypt.compare("old-password", stored.password), false);

  const again = await call(authController.resetPassword, { token, newPassword: "another-pass" });
  assert.equal(again.statusCode, 400);
  assert.equal(again.body.code, "INVALID_RESET_TOKEN");
  assert.equal(fakeDb.store.tokens.filter((t) => t.type === "password-reset").length, 0);
});

test("a reset ends every session: an old refresh token gets 401 afterwards", async () => {
  const { refreshToken } = generateTokens(user);
  await Token.storeRefreshToken(user._id, refreshToken);

  const before = await call(authController.refreshToken, { refreshToken });
  assert.equal(before.statusCode, 200, "the session works before the reset");

  // refreshing rotated the token; use the new one as "the stolen session"
  const stolen = before.body.refreshToken;
  await requestReset("ada@example.com");
  await call(authController.resetPassword, { token: lastToken(), newPassword: "brand-new-pass" });

  const after = await call(authController.refreshToken, { refreshToken: stolen });
  assert.equal(after.statusCode, 401);
});

test("a password shorter than 6 characters is rejected and the link stays valid", async () => {
  await requestReset("ada@example.com");
  const token = lastToken();
  const res = await call(authController.resetPassword, { token, newPassword: "12345" });
  assert.equal(res.statusCode, 400);
  await Token.verifyPasswordResetToken(token);
});

test("an unknown or malformed token is rejected with INVALID_RESET_TOKEN", async () => {
  for (const token of [NOT_A_TOKEN, "a".repeat(64), "nope"]) {
    const res = await call(authController.resetPassword, { token, newPassword: "long-enough" });
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.code, "INVALID_RESET_TOKEN");
  }
});

test("non-string input is a 400", async () => {
  const res = await call(authController.resetPassword, { token: { $ne: "" }, newPassword: ["x"] });
  assert.equal(res.statusCode, 400);
});

test("the demo account's password can never be reset", async () => {
  const demo = await fakeDb.users.insert({ name: "Demo", email: "demo@example.com", password: "x", isDemo: true });
  const token = "b".repeat(64);
  await fakeDb.tokens.insert({
    userId: demo._id,
    token: Token.hashResetToken(token),
    type: "password-reset",
    active: true,
    expiresAt: new Date(Date.now() + 60_000),
    createdAt: new Date(),
  });
  const res = await call(authController.resetPassword, { token, newPassword: "long-enough" });
  assert.equal(res.statusCode, 403);
  assert.equal((await fakeDb.users.findOne({ _id: demo._id })).password, "x");
});
