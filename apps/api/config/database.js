const { MongoClient, ObjectId } = require("mongodb");
const config = require("./env");

/**
 * MongoDB access layer.
 *
 * Exposes the same small collection API the models were written against
 * (find / findOne / insert / update / remove), so models stay simple.
 *
 * Every document id is a plain hex string, not an ObjectId: controllers and
 * the web client compare ids with === and !==, which would silently fail for
 * ObjectId instances.
 */

const COLLECTIONS = ["users", "posts", "comments", "notifications", "pokes", "tokens"];

let client = null;
let database = null;

const newId = () => new ObjectId().toHexString();

const getDb = () => {
  if (!database) {
    throw new Error("Database not connected. Call db.connect() before handling requests.");
  }
  return database;
};

/**
 * Wrap one collection in the promise-based API used by the models.
 * @param {String} name - Collection name
 */
const wrapCollection = (name) => {
  const col = () => getDb().collection(name);

  return {
    /**
     * Find documents.
     * @param {Object} query - Mongo query
     * @param {Object} params - Optional { sort, skip, limit }
     */
    find: (query = {}, params = {}) => {
      let cursor = col().find(query);
      if (params.sort && typeof params.sort === "object") cursor = cursor.sort(params.sort);
      if (typeof params.skip === "number" && params.skip >= 0) cursor = cursor.skip(params.skip);
      if (typeof params.limit === "number" && params.limit > 0) cursor = cursor.limit(params.limit);
      return cursor.toArray();
    },

    findWithSort: (query, sort, skip, limit) => col().find(query).sort(sort).skip(skip).limit(limit).toArray(),

    findOne: (query) => col().findOne(query),

    count: (query = {}) => col().countDocuments(query),

    /**
     * Count matching documents grouped by one field, in a single query.
     * @param {String} field - Field to group by
     * @param {Object} query - Mongo query
     * @returns {Object} Map of field value -> count (missing keys mean zero)
     */
    groupCount: async (field, query = {}) => {
      const rows = await col()
        .aggregate([{ $match: query }, { $group: { _id: "$" + field, count: { $sum: 1 } } }])
        .toArray();
      return Object.fromEntries(rows.map((row) => [row._id, row.count]));
    },

    /**
     * Insert a document. Assigns a string _id when none is given.
     * @returns {Object} The inserted document (including _id)
     */
    insert: async (doc) => {
      const toInsert = { _id: newId(), ...doc };
      await col().insertOne(toInsert);
      return toInsert;
    },

    /**
     * Update documents.
     * @param {Object} options - { multi: true } updates every match; otherwise only the first.
     *   { upsert: true } inserts the document when nothing matches (single update only).
     * @returns {Number} Number of matched documents
     */
    update: async (query, update, options = {}) => {
      const result = options.multi
        ? await col().updateMany(query, update)
        : await col().updateOne(query, update, { upsert: Boolean(options.upsert) });
      return result.matchedCount;
    },

    /**
     * Remove every document matching the query.
     * @returns {Number} Number of removed documents
     */
    remove: async (query) => {
      const result = await col().deleteMany(query);
      return result.deletedCount;
    },
  };
};

/**
 * Create the indexes the app relies on. Safe to run on every start.
 */
const ensureIndexes = async () => {
  const db = getDb();
  await Promise.all([
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("posts").createIndex({ userId: 1 }),
    db.collection("posts").createIndex({ createdAt: -1 }),
    // Keyset pagination of the feed: newest first, ties broken by id
    db.collection("posts").createIndex({ createdAt: -1, _id: -1 }),
    db.collection("comments").createIndex({ postId: 1 }),
    db.collection("notifications").createIndex({ userId: 1 }),
    db.collection("notifications").createIndex({ postId: 1 }),
    db.collection("pokes").createIndex({ toUserId: 1 }),
    db.collection("tokens").createIndex({ token: 1 }),
    // TTL index: Mongo removes token records once expiresAt has passed.
    db.collection("tokens").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]);
};

/**
 * Connect once and reuse the client for the life of the process.
 * @param {String} uri - Optional override (tests)
 * @param {String} dbName - Optional override (tests)
 */
const connect = async (uri = config.mongo.uri, dbName = config.mongo.dbName) => {
  if (database) return database;
  client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  database = client.db(dbName);
  await ensureIndexes();
  return database;
};

const close = async () => {
  if (client) await client.close();
  client = null;
  database = null;
};

/**
 * Health check: round-trip to the database server.
 */
const ping = async () => {
  await getDb().command({ ping: 1 });
  return true;
};

const collections = Object.fromEntries(COLLECTIONS.map((name) => [name, wrapCollection(name)]));

module.exports = {
  connect,
  close,
  ping,
  newId,
  ...collections,
};
