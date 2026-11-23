const path = require("path");

// Load apps/api/.env for local development. In production the host injects
// real environment variables and no .env file exists.
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const isProduction = process.env.NODE_ENV === "production";

// Required in every environment: the app cannot sign tokens or store data
// without them.
const ALWAYS_REQUIRED = ["JWT_SECRET", "REFRESH_TOKEN_SECRET", "MONGODB_URI"];

// Additionally required when running in production.
const PRODUCTION_REQUIRED = [
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "CORS_ORIGINS",
];

const required = isProduction ? [...ALWAYS_REQUIRED, ...PRODUCTION_REQUIRED] : ALWAYS_REQUIRED;
const missing = required.filter((name) => !process.env[name] || !process.env[name].trim());

if (missing.length > 0) {
  console.error(
    `Missing required environment variable(s): ${missing.join(", ")}. ` +
      "See apps/api/.env.example for the full list."
  );
  process.exit(1);
}

const DEV_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"];

const corsOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const config = {
  isProduction,
  port: Number(process.env.PORT) || 3000,

  jwt: {
    accessSecret: process.env.JWT_SECRET,
    refreshSecret: process.env.REFRESH_TOKEN_SECRET,
    accessExpiresIn: process.env.JWT_EXPIRES_IN || "15m",
    refreshExpiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || "7d",
  },

  mongo: {
    uri: process.env.MONGODB_URI,
    dbName: process.env.MONGODB_DB || (isProduction ? "photobooth" : "photobooth_dev"),
  },

  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
    folderRoot: `photobooth/${isProduction ? "prod" : "dev"}`,
  },

  corsOrigins: isProduction ? corsOrigins : [...new Set([...corsOrigins, ...DEV_ORIGINS])],

  demo: {
    email: process.env.DEMO_EMAIL,
    password: process.env.DEMO_PASSWORD,
  },

  // Outgoing email (password reset). All optional: without SMTP settings the
  // reset request answers "email unavailable" in production, and prints the
  // link to the console in development.
  mail: {
    host: (process.env.SMTP_HOST || "").trim(),
    port: Number(process.env.SMTP_PORT) || 587,
    user: (process.env.SMTP_USER || "").trim(),
    pass: process.env.SMTP_PASS || "",
    from: (process.env.MAIL_FROM || "").trim(),
    // Address of the deployed web app, used to build the reset link
    webAppUrl: (process.env.WEB_APP_URL || (isProduction ? "" : "http://localhost:5173")).trim().replace(/\/+$/, ""),
    // Requests that send nothing wait this long, so response time does not
    // reveal whether an email is registered. Tests set it to 0.
    timingPadMs: process.env.RESET_TIMING_PAD_MS !== undefined ? Number(process.env.RESET_TIMING_PAD_MS) : 600,
  },
};

module.exports = config;
