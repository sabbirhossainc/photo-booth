const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
require("./helpers/setup");
const nodemailer = require("nodemailer");
const config = require("../config/env");
const mailer = require("../libs/mailer");

const TOKEN = "a".repeat(64);

let logs;
let errors;
let originalLog;
let originalError;

beforeEach(() => {
  logs = [];
  errors = [];
  originalLog = console.log;
  originalError = console.error;
  console.log = (...args) => logs.push(args.join(" "));
  console.error = (...args) => errors.push(args.join(" "));
});

afterEach(() => {
  console.log = originalLog;
  console.error = originalError;
  mailer.setTransport(null);
  config.isProduction = false;
});

test("the reset link carries the token in the URL fragment of the web app", () => {
  const link = mailer.resetLink(TOKEN);
  assert.equal(link, `${config.mail.webAppUrl}/reset-password#token=${TOKEN}`);
  assert.equal(new URL(link).search, "", "the token must not be in the query string");
});

test("the email names the app, the expiry, a link and an ignore line, and escapes the name", () => {
  const { subject, text, html } = mailer.buildResetEmail({ name: '<b>"Ada"</b>', link: mailer.resetLink(TOKEN) });
  assert.match(subject, /Photo Booth/);
  for (const body of [text, html]) {
    assert.match(body, /Photo Booth/);
    assert.match(body, /1 hour/);
    assert.match(body, /ignore this email/);
    assert.ok(body.includes(`reset-password#token=${TOKEN}`));
  }
  assert.ok(html.includes("Reset password"));
  assert.ok(!html.includes("<b>"), "user-supplied name must be escaped in HTML");
});

test("sending uses the configured transport and delivers to the recipient", async () => {
  const transport = nodemailer.createTransport({ jsonTransport: true });
  mailer.setTransport(transport);
  const result = await mailer.sendPasswordResetEmail({ to: "ada@example.com", name: "Ada", token: TOKEN });
  assert.equal(result.delivered, "smtp");
});

test("the message handed to the transport has both text and HTML parts", async () => {
  const sent = [];
  mailer.setTransport({ sendMail: async (message) => sent.push(message) });
  await mailer.sendPasswordResetEmail({ to: "ada@example.com", name: "Ada", token: TOKEN });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "ada@example.com");
  assert.ok(sent[0].text.includes(TOKEN));
  assert.ok(sent[0].html.includes(TOKEN));
});

test("without SMTP outside production the link is printed to the console and nothing is sent", async () => {
  assert.equal(mailer.isAvailable(), true);
  const result = await mailer.sendPasswordResetEmail({ to: "ada@example.com", name: "Ada", token: TOKEN });
  assert.equal(result.delivered, "console");
  assert.ok(logs.some((line) => line.includes(TOKEN)));
});

test("without SMTP in production it is unavailable, throws EMAIL_UNAVAILABLE and never logs the token", async () => {
  config.isProduction = true;
  assert.equal(mailer.isAvailable(), false);
  await assert.rejects(
    mailer.sendPasswordResetEmail({ to: "ada@example.com", name: "Ada", token: TOKEN }),
    (error) => error.code === "EMAIL_UNAVAILABLE"
  );
  assert.ok(![...logs, ...errors].some((line) => line.includes(TOKEN)));
});

test("a provider failure becomes EMAIL_UNAVAILABLE and the token is not logged", async () => {
  config.isProduction = true;
  mailer.setTransport({
    sendMail: async () => {
      throw Object.assign(new Error("550 sender not verified"), { code: "EENVELOPE" });
    },
  });
  await assert.rejects(
    mailer.sendPasswordResetEmail({ to: "ada@example.com", name: "Ada", token: TOKEN }),
    (error) => error.code === "EMAIL_UNAVAILABLE"
  );
  assert.ok(errors.length > 0, "the failure is logged");
  assert.ok(![...logs, ...errors].some((line) => line.includes(TOKEN)));
});

test("the startup check logs when the SMTP server accepts the login", async () => {
  mailer.setTransport({ verify: async () => true });
  assert.equal(await mailer.verifyConnection(), true);
  assert.ok(logs.some((line) => line.includes("[mail] SMTP ready")));
});

test("the startup check logs a failure with its code, never throws, and never logs the password", async () => {
  const original = { ...config.mail };
  Object.assign(config.mail, { host: "smtp.example.com", port: 587, user: "login@example.com", pass: "secret-smtp-key" });
  try {
    mailer.setTransport({
      verify: async () => {
        throw Object.assign(new Error("Connection timeout"), { code: "ETIMEDOUT", command: "CONN" });
      },
    });
    assert.equal(await mailer.verifyConnection(), false);
    assert.ok(errors.some((line) => line.includes("SMTP check failed") && line.includes("ETIMEDOUT") && line.includes("smtp.example.com:587")));
    assert.ok(![...logs, ...errors].some((line) => line.includes("secret-smtp-key")));
  } finally {
    Object.assign(config.mail, original);
  }
});

test("the startup check says so when SMTP is not configured", async () => {
  assert.equal(await mailer.verifyConnection(), false);
  assert.ok(logs.some((line) => line.includes("SMTP is not configured")));
});
