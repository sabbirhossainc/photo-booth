/**
 * Test setup: dummy environment plus an in-memory stand-in for config/database,
 * so tests never touch a real database. Require this file FIRST in every test.
 *
 * The fake supports the small query/update subset the models use:
 * equality, $lt/$lte/$gt/$gte/$in/$ne, $or/$and, and $set/$push/$pull/$addToSet.
 */
const path = require("path");

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-access-secret";
process.env.REFRESH_TOKEN_SECRET = "test-refresh-secret";
process.env.MONGODB_URI = "mongodb://127.0.0.1:1/never-used";
process.env.RESET_TIMING_PAD_MS = "0";
// Blank (not delete): dotenv never overrides a variable that already exists, so
// this keeps a developer's real apps/api/.env (e.g. live SMTP) out of the tests.
for (const name of ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "MAIL_FROM", "WEB_APP_URL", "DEMO_EMAIL", "DEMO_PASSWORD"]) {
  process.env[name] = "";
}

const sameValue = (a, b) => (a instanceof Date && b instanceof Date ? a.getTime() === b.getTime() : a === b);

const matches = (doc, query) =>
  Object.entries(query).every(([key, cond]) => {
    if (key === "$or") return cond.some((sub) => matches(doc, sub));
    if (key === "$and") return cond.every((sub) => matches(doc, sub));
    const value = doc[key];
    if (cond && typeof cond === "object" && !(cond instanceof Date) && !Array.isArray(cond)) {
      return Object.entries(cond).every(([op, arg]) => {
        switch (op) {
          case "$lt":
            return value < arg;
          case "$lte":
            return value <= arg;
          case "$gt":
            return value > arg;
          case "$gte":
            return value >= arg;
          case "$in":
            return arg.some((item) => sameValue(item, value));
          case "$ne":
            return !sameValue(value, arg);
          default:
            throw new Error(`fakeDb: unsupported operator ${op}`);
        }
      });
    }
    return sameValue(value, cond);
  });

const applyUpdate = (doc, update) => {
  for (const [op, fields] of Object.entries(update)) {
    for (const [field, arg] of Object.entries(fields)) {
      if (op === "$set") doc[field] = arg;
      else if (op === "$push") doc[field] = [...(doc[field] || []), arg];
      else if (op === "$pull") doc[field] = (doc[field] || []).filter((item) => !sameValue(item, arg));
      else if (op === "$addToSet") doc[field] = (doc[field] || []).includes(arg) ? doc[field] : [...(doc[field] || []), arg];
      else throw new Error(`fakeDb: unsupported update ${op}`);
    }
  }
};

const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

const createFakeDb = () => {
  let idCounter = 0;
  const calls = { total: 0 };
  const names = ["users", "posts", "comments", "notifications", "pokes", "tokens"];
  const store = Object.fromEntries(names.map((name) => [name, []]));
  const newId = () => String(++idCounter).padStart(24, "0");

  const wrap = (name) => {
    const rows = () => store[name];
    const hit = () => {
      calls.total += 1;
    };
    const sorted = (list, sort) => {
      if (!sort) return list;
      const keys = Object.entries(sort);
      return [...list].sort((a, b) => {
        for (const [key, dir] of keys) {
          const diff = compare(a[key], b[key]);
          if (diff) return diff * dir;
        }
        return 0;
      });
    };
    return {
      find: async (query = {}, params = {}) => {
        hit();
        let list = sorted(rows().filter((doc) => matches(doc, query)), params.sort);
        if (params.skip) list = list.slice(params.skip);
        if (params.limit) list = list.slice(0, params.limit);
        return list.map((doc) => structuredClone(doc));
      },
      findWithSort: async (query, sort, skip, limit) => {
        hit();
        return sorted(rows().filter((doc) => matches(doc, query)), sort)
          .slice(skip, skip + limit)
          .map((doc) => structuredClone(doc));
      },
      findOne: async (query) => {
        hit();
        const doc = rows().find((row) => matches(row, query));
        return doc ? structuredClone(doc) : null;
      },
      count: async (query = {}) => {
        hit();
        return rows().filter((doc) => matches(doc, query)).length;
      },
      groupCount: async (field, query = {}) => {
        hit();
        const result = {};
        for (const doc of rows().filter((row) => matches(row, query))) {
          result[doc[field]] = (result[doc[field]] || 0) + 1;
        }
        return result;
      },
      insert: async (doc) => {
        hit();
        const stored = { _id: newId(), ...structuredClone(doc) };
        rows().push(stored);
        return structuredClone(stored);
      },
      update: async (query, update, options = {}) => {
        hit();
        const targets = rows().filter((doc) => matches(doc, query));
        const chosen = options.multi ? targets : targets.slice(0, 1);
        chosen.forEach((doc) => applyUpdate(doc, update));
        return chosen.length;
      },
      remove: async (query) => {
        hit();
        const before = rows().length;
        store[name] = rows().filter((doc) => !matches(doc, query));
        return before - store[name].length;
      },
    };
  };

  const db = {
    calls,
    store,
    newId,
    connect: async () => {},
    close: async () => {},
    ping: async () => true,
    ...Object.fromEntries(names.map((name) => [name, wrap(name)])),
  };
  return db;
};

// Install one fake for the whole test process, before any model loads.
const fakeDb = createFakeDb();
const dbPath = require.resolve(path.join(__dirname, "../../config/database"));
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: fakeDb, children: [], paths: [] };

/** Empty every collection and reset counters between tests. */
const resetDb = () => {
  for (const name of Object.keys(fakeDb.store)) fakeDb.store[name].length = 0;
  fakeDb.calls.total = 0;
};

/** Minimal Express-like request/response doubles. */
const mockRes = () => {
  const res = {
    statusCode: 200,
    body: undefined,
    headers: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    set(name, value) {
      this.headers[name] = value;
      return this;
    },
  };
  return res;
};

module.exports = { fakeDb, resetDb, mockRes };
