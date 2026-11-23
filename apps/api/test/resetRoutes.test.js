const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { fakeDb } = require("./helpers/setup");
const config = require("../config/env");
const mailer = require("../libs/mailer");
const app = require("../app");

let server;
let base;

before(async () => {
  mailer.setTransport({ sendMail: async () => {} });
  await fakeDb.users.insert({ name: "Ada", email: "ada@example.com", password: "hash" });
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  mailer.setTransport(null);
  await new Promise((resolve) => server.close(resolve));
});

const post = (path, body) =>
  fetch(`${base}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

test("the reset endpoints work in production instead of answering 501", async () => {
  config.isProduction = true;
  try {
    const res = await post("/api/auth/reset-password", { token: "a".repeat(64), newPassword: "long-enough" });
    assert.equal(res.status, 400);
    assert.equal((await res.json()).code, "INVALID_RESET_TOKEN");
  } finally {
    config.isProduction = false;
  }
});

test("the 11th reset request in a window gets 429, and login still has its own allowance", async () => {
  // one reset-password request was already counted by the previous test
  for (let i = 0; i < 9; i++) {
    const res = await post("/api/auth/forgot-password", { email: "ada@example.com" });
    assert.equal(res.status, 200, `request ${i + 2} should pass`);
  }
  const limited = await post("/api/auth/forgot-password", { email: "ada@example.com" });
  assert.equal(limited.status, 429);
  assert.equal((await limited.json()).code, "RATE_LIMITED");

  const login = await post("/api/auth/login", { email: "ada@example.com", password: "wrong" });
  assert.equal(login.status, 401, "login is counted separately and not blocked");
});

test("the health endpoint is not rate limited", async () => {
  for (let i = 0; i < 25; i++) {
    const res = await fetch(`${base}/api/health`);
    assert.equal(res.status, 200);
  }
});
