/**
 * Seed (and reset) the demo content.
 *
 *   npm run seed            (from the repo root)
 *
 * - Creates or updates the demo account (DEMO_EMAIL / DEMO_PASSWORD) and three
 *   sample users, seven sample posts with likes and comments, and a few
 *   notifications for the demo account.
 * - Safe to re-run: everything uses fixed ids, so nothing is duplicated.
 * - Each run also resets the demo account: its profile and password are
 *   restored, and posts visitors created as the demo user are deleted.
 *   Real users' data is never touched.
 *
 * Photos are free, Unsplash-licensed images from Picsum (fixed ids, so the
 * same pictures every time), uploaded to Cloudinary under fixed public ids.
 */
const crypto = require("crypto");
const bcrypt = require("bcrypt");

const DEMO_ID = "5eed00000000000000000d00";
const ago = (now, hours) => new Date(now.getTime() - hours * 3600 * 1000);

// --- Seed data -------------------------------------------------------------

const IMAGES = {
  "avatar-demo": 237, // black puppy
  "avatar-maya": 102, // raspberries
  "avatar-leo": 1062, // pug under a blanket
  "avatar-sam": 1016, // sunset rocks
  "post-fjord": 1015,
  "post-pug": 1025,
  "post-waterfall": 1039,
  "post-strawberries": 1080,
  "post-mountains": 29,
  "post-sunset": 1016,
  "post-valley": 1043,
};

const SAMPLE_USERS = [
  {
    _id: "5eed00000000000000000a01",
    name: "Maya Chen",
    email: "maya@photobooth.dev",
    bio: "Chasing fjords and farmers' markets.",
    avatar: "avatar-maya",
  },
  {
    _id: "5eed00000000000000000a02",
    name: "Leo Park",
    email: "leo@photobooth.dev",
    bio: "Mostly mountains. Sometimes my dog.",
    avatar: "avatar-leo",
  },
  {
    _id: "5eed00000000000000000a03",
    name: "Sam Rivera",
    email: "sam@photobooth.dev",
    bio: "Golden hour enthusiast.",
    avatar: "avatar-sam",
  },
];

const [MAYA, LEO, SAM] = SAMPLE_USERS.map((u) => u._id);

const DEMO_PROFILE = {
  name: "Demo Visitor",
  bio: "This is the shared demo account. Look around, like, comment and post!",
  avatar: "avatar-demo",
};

// hoursAgo keeps a stable, newest-first order on the first seed
const POSTS = [
  { _id: "5eed00000000000000000b01", userId: DEMO_ID, image: "post-valley", hoursAgo: 2, likes: [MAYA, SAM],
    caption: "Morning by the river. Try posting a photo of your own to see it here!" },
  { _id: "5eed00000000000000000b02", userId: MAYA, image: "post-fjord", hoursAgo: 5, likes: [LEO, SAM, DEMO_ID],
    caption: "Stood at the edge of the fjord for an hour and still couldn't take it all in." },
  { _id: "5eed00000000000000000b03", userId: LEO, image: "post-pug", hoursAgo: 9, likes: [MAYA, SAM],
    caption: "Forest walk, but make it cosy. He refused to go any further without his blanket." },
  { _id: "5eed00000000000000000b04", userId: SAM, image: "post-waterfall", hoursAgo: 20, likes: [MAYA],
    caption: "Found this waterfall after a three-hour hike. Totally worth the wet boots." },
  { _id: "5eed00000000000000000b05", userId: MAYA, image: "post-strawberries", hoursAgo: 30, likes: [LEO, DEMO_ID],
    caption: "Saturday market haul. These did not make it home." },
  { _id: "5eed00000000000000000b06", userId: LEO, image: "post-mountains", hoursAgo: 52, likes: [SAM, MAYA],
    caption: "Above the clouds and out of breath for a good reason." },
  { _id: "5eed00000000000000000b07", userId: SAM, image: "post-sunset", hoursAgo: 76, likes: [LEO],
    caption: "Golden hour does all the work." },
];

const COMMENTS = [
  { _id: "5eed00000000000000000c01", postId: "5eed00000000000000000b01", userId: MAYA, hoursAgo: 1, text: "So peaceful!" },
  { _id: "5eed00000000000000000c02", postId: "5eed00000000000000000b01", userId: SAM, hoursAgo: 1, text: "Love the light here." },
  { _id: "5eed00000000000000000c03", postId: "5eed00000000000000000b02", userId: LEO, hoursAgo: 4, text: "Adding this to my list." },
  { _id: "5eed00000000000000000c04", postId: "5eed00000000000000000b03", userId: MAYA, hoursAgo: 8, text: "That face!" },
  { _id: "5eed00000000000000000c05", postId: "5eed00000000000000000b03", userId: SAM, hoursAgo: 7, text: "Relatable." },
  { _id: "5eed00000000000000000c06", postId: "5eed00000000000000000b04", userId: LEO, hoursAgo: 18, text: "Where is this?" },
  { _id: "5eed00000000000000000c07", postId: "5eed00000000000000000b06", userId: MAYA, hoursAgo: 50, text: "Unreal view." },
];

// Notifications for the demo account, matching the likes/comments on its post
const NOTIFICATIONS = [
  { _id: "5eed00000000000000000e01", type: "like", fromUserId: MAYA, postId: "5eed00000000000000000b01", hoursAgo: 2 },
  { _id: "5eed00000000000000000e02", type: "like", fromUserId: SAM, postId: "5eed00000000000000000b01", hoursAgo: 2 },
  { _id: "5eed00000000000000000e03", type: "comment", fromUserId: MAYA, postId: "5eed00000000000000000b01", hoursAgo: 1 },
  { _id: "5eed00000000000000000e04", type: "comment", fromUserId: SAM, postId: "5eed00000000000000000b01", hoursAgo: 1 },
];

// --- Seeding ---------------------------------------------------------------

/**
 * Run the seed against an already-connected database.
 *
 * @param {Object} deps
 * @param {Object} deps.db - The database layer (config/database)
 * @param {(img: {key: string, sourceUrl: string, publicId: string}) => Promise<{url: string, publicId: string}>} deps.upload
 * @param {(publicId: string) => Promise<void>} deps.removeImage - Best-effort media delete
 * @param {{email: string, password: string}} deps.demo - Demo credentials
 * @param {String} deps.folderRoot - e.g. photobooth/prod
 * @param {Date} [deps.now] - Clock (tests)
 * @returns {Object} Summary counts
 */
const runSeed = async ({ db, upload, removeImage, demo, folderRoot, now = new Date() }) => {
  if (!demo?.email || !demo?.password) {
    throw new Error("DEMO_EMAIL and DEMO_PASSWORD must be set to seed the demo account.");
  }

  // The demo email must not belong to a real account
  const emailOwner = await db.users.findOne({ email: demo.email });
  if (emailOwner && emailOwner._id !== DEMO_ID) {
    throw new Error(`${demo.email} already belongs to a real account. Choose another DEMO_EMAIL.`);
  }

  // 1. Images
  const images = {};
  for (const [key, picsumId] of Object.entries(IMAGES)) {
    images[key] = await upload({
      key,
      sourceUrl: `https://picsum.photos/id/${picsumId}/1080/1080`,
      publicId: `${folderRoot}/seed/${key}`,
    });
  }

  // 2. Users. Sample users get a random password nobody knows; the demo
  //    account is restored to its seeded profile and configured password.
  for (const user of SAMPLE_USERS) {
    await db.users.update(
      { _id: user._id },
      {
        $set: {
          name: user.name,
          email: user.email,
          bio: user.bio,
          avatar: images[user.avatar].url,
          avatarPublicId: images[user.avatar].publicId,
          isSeed: true,
        },
        $setOnInsert: {
          password: await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 10),
          createdAt: now,
        },
      },
      { upsert: true }
    );
  }

  await db.users.update(
    { _id: DEMO_ID },
    {
      $set: {
        name: DEMO_PROFILE.name,
        email: demo.email,
        bio: DEMO_PROFILE.bio,
        website: "",
        gender: "",
        avatar: images[DEMO_PROFILE.avatar].url,
        avatarPublicId: images[DEMO_PROFILE.avatar].publicId,
        password: await bcrypt.hash(demo.password, 10),
        isDemo: true,
        isSeed: true,
      },
      $setOnInsert: { createdAt: now },
    },
    { upsert: true }
  );

  // 3. Reset: delete posts visitors created as the demo user
  const visitorPosts = await db.posts.find({ userId: DEMO_ID, isSeed: { $ne: true } });
  for (const post of visitorPosts) {
    await db.comments.remove({ postId: post._id });
    await db.notifications.remove({ postId: post._id });
    await db.posts.remove({ _id: post._id });
    await removeImage(post.imagePublicId);
  }

  // 4. Posts (likes and captions restored; first-seed timestamps kept)
  for (const post of POSTS) {
    const createdAt = ago(now, post.hoursAgo);
    await db.posts.update(
      { _id: post._id },
      {
        $set: {
          userId: post.userId,
          caption: post.caption,
          image: images[post.image].url,
          imagePublicId: images[post.image].publicId,
          likes: post.likes,
          isSeed: true,
        },
        $setOnInsert: { createdAt, updatedAt: createdAt },
      },
      { upsert: true }
    );
  }

  // 5. Comments
  for (const comment of COMMENTS) {
    await db.comments.update(
      { _id: comment._id },
      {
        $set: { postId: comment.postId, userId: comment.userId, text: comment.text, isSeed: true },
        $setOnInsert: { createdAt: ago(now, comment.hoursAgo) },
      },
      { upsert: true }
    );
  }

  // 6. Notifications for the demo account (marked unread again on each run)
  for (const note of NOTIFICATIONS) {
    await db.notifications.update(
      { _id: note._id },
      {
        $set: { type: note.type, userId: DEMO_ID, fromUserId: note.fromUserId, postId: note.postId, isRead: false, isSeed: true },
        $setOnInsert: { createdAt: ago(now, note.hoursAgo) },
      },
      { upsert: true }
    );
  }

  return {
    users: SAMPLE_USERS.length + 1,
    posts: POSTS.length,
    comments: COMMENTS.length,
    notifications: NOTIFICATIONS.length,
    removedVisitorPosts: visitorPosts.length,
  };
};

/**
 * Download an image and upload it to Cloudinary under a fixed public id.
 * Downloading first (instead of letting Cloudinary fetch the URL) follows
 * Picsum's redirects reliably.
 */
const cloudinaryUploader = (cloudinary) => async ({ sourceUrl, publicId }) => {
  const response = await fetch(sourceUrl);
  if (!response.ok) {
    throw new Error(`Could not download ${sourceUrl} (HTTP ${response.status})`);
  }
  const type = response.headers.get("content-type") || "image/jpeg";
  const base64 = Buffer.from(await response.arrayBuffer()).toString("base64");
  const result = await cloudinary.uploader.upload(`data:${type};base64,${base64}`, {
    public_id: publicId,
    overwrite: true,
    resource_type: "image",
  });
  return { url: result.secure_url, publicId: result.public_id };
};

// --- CLI ---------------------------------------------------------------------

const main = async () => {
  const config = require("../config/env");
  const db = require("../config/database");
  const media = require("../config/media");
  const cloudinary = require("cloudinary").v2;

  if (!media.isConfigured()) {
    console.error("Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.");
    process.exit(1);
  }

  await db.connect();
  try {
    console.log(`Seeding database "${config.mongo.dbName}" and Cloudinary folder "${config.cloudinary.folderRoot}/seed"...`);
    const summary = await runSeed({
      db,
      upload: cloudinaryUploader(cloudinary),
      removeImage: media.removeImage,
      demo: config.demo,
      folderRoot: config.cloudinary.folderRoot,
    });
    console.log("Done:", summary);
    console.log(`Demo login: ${config.demo.email} (or the "Try the demo" button)`);
  } finally {
    await db.close();
  }
};

if (require.main === module) {
  main().catch((error) => {
    console.error("Seed failed:", error.message);
    process.exit(1);
  });
}

module.exports = { runSeed, DEMO_ID, POSTS, SAMPLE_USERS };
