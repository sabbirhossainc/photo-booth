const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { fakeDb, resetDb, mockRes } = require("./helpers/setup");
const postController = require("../controllers/postController");
const userController = require("../controllers/userController");
const notificationController = require("../controllers/notificationController");
const Post = require("../models/Post");
const { shapePosts } = require("../libs/serializers");
const { encodeCursor, decodeCursor } = require("../libs/cursor");

let ada;
let bob;
let cy;

const makeUser = (name) => fakeDb.users.insert({ name, email: `${name.toLowerCase()}@example.com`, password: "hash", avatar: null });

let clock = Date.parse("2026-01-01T00:00:00Z");
const makePost = (user, extra = {}) => {
  clock += 60_000;
  return fakeDb.posts.insert({
    userId: user._id,
    caption: "caption",
    image: "https://res.cloudinary.com/x/image/upload/a.jpg",
    imagePublicId: "a",
    likes: [],
    createdAt: new Date(clock),
    updatedAt: new Date(clock),
    ...extra,
  });
};

const call = async (handler, { user = null, params = {}, query = {}, body = {} } = {}) => {
  const req = { user: user ? { ...user, password: undefined } : undefined, params, query, body };
  const res = mockRes();
  await handler(req, res);
  return res;
};

beforeEach(async () => {
  resetDb();
  ada = await makeUser("Ada");
  bob = await makeUser("Bob");
  cy = await makeUser("Cy");
});

// 1.2 ---------------------------------------------------------------------

test("shaping posts uses the same number of queries for 2 posts as for 12", async () => {
  const measure = async (count) => {
    resetDb();
    const author = await makeUser("Author");
    const liker = await makeUser("Liker");
    const posts = [];
    for (let i = 0; i < count; i++) {
      posts.push(await makePost(author, { likes: [liker._id] }));
      await fakeDb.comments.insert({ postId: posts[i]._id, userId: liker._id, text: "hi", createdAt: new Date() });
    }
    fakeDb.calls.total = 0;
    await shapePosts(posts, { viewerId: liker._id });
    return fakeDb.calls.total;
  };

  const small = await measure(2);
  const large = await measure(12);
  assert.equal(large, small);
});

// 1.3 ---------------------------------------------------------------------

test("list payload has counts, likedByMe and a likers preview, and no comment bodies", async () => {
  const post = await makePost(ada, { likes: [bob._id, cy._id] });
  await fakeDb.comments.insert({ postId: post._id, userId: bob._id, text: "nice", createdAt: new Date() });
  await fakeDb.comments.insert({ postId: post._id, userId: cy._id, text: "wow", createdAt: new Date() });

  const asBob = await call(postController.getPosts, { user: bob });
  const [shaped] = asBob.body;
  assert.equal(shaped.likesCount, 2);
  assert.equal(shaped.likedByMe, true);
  assert.equal(shaped.commentsCount, 2);
  assert.equal(shaped.comments, undefined);
  assert.equal(shaped.likes.length, 2);
  assert.equal(shaped.user.email, undefined);
  assert.equal(shaped.likes[0].email, undefined);

  const asAda = await call(postController.getPosts, { user: ada });
  assert.equal(asAda.body[0].likedByMe, false);
});

test("anonymous requests get likedByMe false", async () => {
  await makePost(ada, { likes: [bob._id] });
  const res = await call(postController.getPosts);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body[0].likedByMe, false);
  assert.equal(res.body[0].likesCount, 1);
});

test("likes preview holds at most three recent likers while the count is the total", async () => {
  const extra = await makeUser("Dee");
  const eve = await makeUser("Eve");
  await makePost(ada, { likes: [bob._id, cy._id, extra._id, eve._id] });
  const res = await call(postController.getPosts);
  assert.equal(res.body[0].likesCount, 4);
  assert.equal(res.body[0].likes.length, 3);
  assert.equal(res.body[0].likes[0]._id, eve._id, "most recent liker first");
});

test("the single-post response has every comment with its author and likedByMe", async () => {
  const post = await makePost(ada, { likes: [bob._id] });
  await fakeDb.comments.insert({ postId: post._id, userId: bob._id, text: "first", createdAt: new Date(1) });
  await fakeDb.comments.insert({ postId: post._id, userId: cy._id, text: "second", createdAt: new Date(2) });

  const res = await call(postController.getPostById, { user: bob, params: { id: post._id } });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.comments.length, 2);
  assert.equal(res.body.comments[0].user.name, "Bob");
  assert.equal(res.body.comments[0].user.email, undefined);
  assert.equal(res.body.likedByMe, true);
});

test("a missing post is 404", async () => {
  const res = await call(postController.getPostById, { params: { id: "f".repeat(24) } });
  assert.equal(res.statusCode, 404);
});

// 1.4 ---------------------------------------------------------------------

test("cursors round-trip and bad cursors are rejected", async () => {
  const post = await makePost(ada);
  const decoded = decodeCursor(encodeCursor(post));
  assert.equal(decoded.id, post._id);
  assert.equal(decoded.createdAt.getTime(), new Date(post.createdAt).getTime());
  assert.equal(decodeCursor("nonsense"), null);
  assert.equal(decodeCursor(undefined), null);

  const res = await call(postController.getPosts, { query: { before: "nonsense" } });
  assert.equal(res.statusCode, 400);
});

test("paging with a cursor never repeats or skips a post when a new post arrives in between", async () => {
  const created = [];
  for (let i = 0; i < 5; i++) created.push(await makePost(ada));
  // newest first: created[4], [3], [2], [1], [0]

  const first = await call(postController.getPosts, { query: { limit: "2" } });
  assert.deepEqual(first.body.map((p) => p._id), [created[4]._id, created[3]._id]);

  await makePost(bob); // published while the user is scrolling

  const cursor = encodeCursor(first.body[first.body.length - 1]);
  const second = await call(postController.getPosts, { query: { limit: "2", before: cursor } });
  assert.deepEqual(second.body.map((p) => p._id), [created[2]._id, created[1]._id]);

  const third = await call(postController.getPosts, {
    query: { limit: "2", before: encodeCursor(second.body[1]) },
  });
  assert.deepEqual(third.body.map((p) => p._id), [created[0]._id]);
});

test("posts with the same timestamp are still ordered and not skipped", async () => {
  const same = new Date("2026-02-01T00:00:00Z");
  const a = await makePost(ada, { createdAt: same });
  const b = await makePost(ada, { createdAt: same });
  const c = await makePost(ada, { createdAt: same });

  const first = await Post.findPage({ limit: 2 });
  assert.deepEqual(first.map((p) => p._id), [c._id, b._id]);
  const next = await Post.findPage({ limit: 2, before: { createdAt: same, id: b._id } });
  assert.deepEqual(next.map((p) => p._id), [a._id]);
});

// 1.5 ---------------------------------------------------------------------

test("PUT like is idempotent and notifies the author once", async () => {
  const post = await makePost(ada);
  const first = await call(postController.likePost, { user: bob, params: { id: post._id } });
  const second = await call(postController.likePost, { user: bob, params: { id: post._id } });

  assert.equal(first.body.liked, true);
  assert.equal(first.body.likesCount, 1);
  assert.equal(second.body.likesCount, 1);
  assert.equal(fakeDb.store.notifications.length, 1);
  assert.equal(fakeDb.store.notifications[0].userId, ada._id);
});

test("DELETE like is idempotent", async () => {
  const post = await makePost(ada, { likes: [bob._id] });
  const first = await call(postController.unlikePost, { user: bob, params: { id: post._id } });
  const second = await call(postController.unlikePost, { user: bob, params: { id: post._id } });
  assert.equal(first.body.likesCount, 0);
  assert.equal(second.body.likesCount, 0);
  assert.equal(second.body.liked, false);
});

test("liking your own post does not notify you", async () => {
  const post = await makePost(ada);
  await call(postController.likePost, { user: ada, params: { id: post._id } });
  assert.equal(fakeDb.store.notifications.length, 0);
});

test("the toggle endpoint still works and reports the count", async () => {
  const post = await makePost(ada);
  const on = await call(postController.toggleLike, { user: bob, params: { id: post._id } });
  const off = await call(postController.toggleLike, { user: bob, params: { id: post._id } });
  assert.equal(on.body.liked, true);
  assert.equal(on.body.likesCount, 1);
  assert.equal(off.body.liked, false);
  assert.equal(off.body.likesCount, 0);
});

test("liking a missing post is 404", async () => {
  const res = await call(postController.likePost, { user: bob, params: { id: "f".repeat(24) } });
  assert.equal(res.statusCode, 404);
});

// 1.6 ---------------------------------------------------------------------

test("image size is stored when valid and omitted otherwise; old posts still serialise", async () => {
  const sized = await Post.create({ userId: ada._id, caption: "", image: "x", imagePublicId: "y", width: 800, height: 1000 });
  const unsized = await Post.create({ userId: ada._id, caption: "", image: "x", imagePublicId: "y", width: "wide", height: null });
  const legacy = await makePost(ada); // has no width/height

  assert.equal(sized.width, 800);
  assert.equal(sized.height, 1000);
  assert.equal("width" in unsized, false);

  const shaped = await shapePosts([sized, unsized, legacy]);
  assert.equal(shaped.length, 3);
  assert.equal(shaped[0].width, 800);
  assert.equal(shaped[2].width, undefined);
});

// 1.7 ---------------------------------------------------------------------

test("a profile shows the email only to its owner", async () => {
  const anonymous = await call(userController.getUserById, { params: { id: ada._id } });
  const other = await call(userController.getUserById, { user: bob, params: { id: ada._id } });
  const self = await call(userController.getUserById, { user: ada, params: { id: ada._id } });

  assert.equal(anonymous.body.email, undefined);
  assert.equal(other.body.email, undefined);
  assert.equal(self.body.email, "ada@example.com");
  for (const res of [anonymous, other, self]) {
    assert.equal(res.body.password, undefined);
    assert.equal(res.body.name, "Ada");
  }
});

test("a user's posts response hides the email from visitors", async () => {
  await makePost(ada);
  const res = await call(postController.getUserPosts, { params: { userId: ada._id } });
  assert.equal(res.body.user.email, undefined);
  assert.equal(res.body.postsCount, 1);
});

// 1.8 ---------------------------------------------------------------------

test("unread count and mark-all only touch the current user's notifications", async () => {
  const note = (userId, isRead) =>
    fakeDb.notifications.insert({ type: "like", userId, fromUserId: cy._id, postId: "p", isRead, createdAt: new Date() });
  await note(ada._id, false);
  await note(ada._id, false);
  await note(ada._id, true);
  await note(bob._id, false);

  const count = await call(notificationController.getUnreadCount, { user: ada });
  assert.equal(count.body.count, 2);

  await call(notificationController.markAllAsRead, { user: ada });

  assert.equal((await call(notificationController.getUnreadCount, { user: ada })).body.count, 0);
  assert.equal((await call(notificationController.getUnreadCount, { user: bob })).body.count, 1);
});

test("notifications do not expose the sender's email", async () => {
  await fakeDb.notifications.insert({ type: "like", userId: ada._id, fromUserId: bob._id, postId: "p", isRead: false, createdAt: new Date() });
  const res = await call(notificationController.getNotifications, { user: ada });
  assert.equal(res.body[0].fromUser.name, "Bob");
  assert.equal(res.body[0].fromUser.email, undefined);
});
