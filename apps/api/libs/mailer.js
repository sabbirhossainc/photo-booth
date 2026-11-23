const nodemailer = require("nodemailer");
const config = require("../config/env");

const APP_NAME = "Photo Booth";

/** Thrown when an email cannot be sent: not configured, or the provider failed. */
class EmailUnavailableError extends Error {
  constructor(message = "Email is unavailable") {
    super(message);
    this.name = "EmailUnavailableError";
    this.code = "EMAIL_UNAVAILABLE";
  }
}

let transport = null;

/** Replace the SMTP transport (tests). Pass null to go back to the configured one. */
const setTransport = (value) => {
  transport = value;
};

const smtpConfigured = () => Boolean(config.mail.host && config.mail.from && config.mail.webAppUrl);

/**
 * Whether a reset email can be sent or shown in this environment. In
 * production that needs SMTP settings; elsewhere the link is printed to the
 * console, so it is always possible.
 */
const isAvailable = () => Boolean(transport) || smtpConfigured() || !config.isProduction;

const getTransport = () => {
  if (transport) return transport;
  transport = nodemailer.createTransport({
    host: config.mail.host,
    port: config.mail.port,
    secure: config.mail.port === 465,
    auth: config.mail.user ? { user: config.mail.user, pass: config.mail.pass } : undefined,
    connectionTimeout: 10_000,
    socketTimeout: 15_000,
  });
  return transport;
};

/** Error details that tell a blocked port, a bad login and a rejected sender apart. Never includes credentials. */
const describeError = (error) =>
  [error.code || error.name, error.responseCode, error.command, error.message].filter(Boolean).join(" ");

/**
 * Check once (at startup) that the SMTP server is reachable and accepts the
 * login, and log the result. Never throws and sends nothing.
 *
 * @returns {Promise<Boolean>} true when the server answered and accepted the login
 */
const verifyConnection = async () => {
  if (!transport && !smtpConfigured()) {
    console.log(
      config.isProduction
        ? "[mail] SMTP is not configured: password reset email is unavailable"
        : "[mail] SMTP is not configured: reset links will be printed to the console"
    );
    return false;
  }
  const where = `${config.mail.host}:${config.mail.port}`;
  try {
    await getTransport().verify();
    console.log(`[mail] SMTP ready (${where})`);
    return true;
  } catch (error) {
    console.error(`[mail] SMTP check failed (${where}):`, describeError(error));
    return false;
  }
};

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

/**
 * Link the user opens to choose a new password. The token sits in the URL
 * fragment, so it is never sent to a server or written to access logs.
 */
const resetLink = (token) => `${config.mail.webAppUrl}/reset-password#token=${token}`;

/** Subject, plain text and HTML for the reset email. */
const buildResetEmail = ({ name, link }) => {
  const greeting = name ? `Hi ${name},` : "Hi,";
  const subject = `Reset your ${APP_NAME} password`;

  const text = [
    greeting,
    "",
    `Someone asked to reset the password for your ${APP_NAME} account. To choose a new password, open this link:`,
    "",
    link,
    "",
    "The link works once and expires in 1 hour.",
    "",
    "If you did not ask for this, you can ignore this email. Your password will not change.",
    "",
    `The ${APP_NAME} team`,
  ].join("\n");

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f5f5f5;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#101010;">
    <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px;">
      <h1 style="margin:0 0 16px;font-size:20px;">${escapeHtml(APP_NAME)}</h1>
      <p style="margin:0 0 12px;">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 20px;line-height:1.5;">Someone asked to reset the password for your ${escapeHtml(APP_NAME)} account. Choose a new password with the button below.</p>
      <p style="margin:0 0 24px;"><a href="${escapeHtml(link)}" style="display:inline-block;background:#101010;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:999px;">Reset password</a></p>
      <p style="margin:0 0 8px;font-size:13px;color:#555555;">Or copy this link into your browser:</p>
      <p style="margin:0 0 20px;font-size:13px;word-break:break-all;"><a href="${escapeHtml(link)}" style="color:#555555;">${escapeHtml(link)}</a></p>
      <p style="margin:0 0 8px;font-size:13px;color:#555555;">The link works once and expires in 1 hour.</p>
      <p style="margin:0;font-size:13px;color:#555555;">If you did not ask for this, you can ignore this email. Your password will not change.</p>
    </div>
  </body>
</html>`;

  return { subject, text, html };
};

/**
 * Send the password-reset email.
 *
 * - With SMTP settings (or an injected transport): sends it.
 * - Without them outside production: prints the link to the console only.
 * - Without them in production: throws EmailUnavailableError.
 *
 * The reset link is never logged in production, and a provider failure is
 * logged without the message body.
 *
 * @param {Object} options
 * @param {String} options.to - Recipient address
 * @param {String} [options.name] - Recipient name
 * @param {String} options.token - Plain reset token
 */
const sendPasswordResetEmail = async ({ to, name, token }) => {
  const link = resetLink(token);

  if (!transport && !smtpConfigured()) {
    if (config.isProduction) {
      throw new EmailUnavailableError("Email is not configured");
    }
    console.log(`[mail] SMTP is not configured, so no email was sent. Reset link for ${to}:\n${link}`);
    return { delivered: "console" };
  }

  const { subject, text, html } = buildResetEmail({ name, link });
  try {
    await getTransport().sendMail({ from: config.mail.from, to, subject, text, html });
    return { delivered: "smtp" };
  } catch (error) {
    console.error("Password reset email failed:", describeError(error));
    throw new EmailUnavailableError("The email provider rejected the message");
  }
};

module.exports = {
  EmailUnavailableError,
  isAvailable,
  buildResetEmail,
  resetLink,
  sendPasswordResetEmail,
  setTransport,
  verifyConnection,
};
