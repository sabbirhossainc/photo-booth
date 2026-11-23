// routes
export const HOME_ROUTE = "/";
export const NOTIFICATION_ROUTE = "/notification";

export const POST_DETAILS_ROUTE = "/post";
export const LEGACY_POST_DETAILS_ROUTE = "/post-details"; // old shared links redirect to POST_DETAILS_ROUTE
export const POST_CREATE_ROUTE = "/create-post";

export const LOGIN_ROUTE = "/login";
export const REGISTER_ROUTE = "/register";
export const FORGOT_PASSWORD_ROUTE = "/forgot-password";
export const RESET_PASSWORD_ROUTE = "/reset-password";

export const PROFILE_ROUTE = "/profile";
export const PROFILE_EDIT_ROUTE = "/edit-profile";

// apis
export const POSTS_ENDPOINT = "/posts";
export const POSTS_NOTIFICATION_ENDPOINT = "/notifications";
export const UNREAD_COUNT_ENDPOINT = "/notifications/unread-count";
export const READ_ALL_NOTIFICATIONS_ENDPOINT = "/notifications/read-all";
export const POST_DETAILS_ENDPOINT = (id) => `/posts/${id}`;
export const USER_POSTS_ENDPOINT = (userId) => `/posts/user/${userId}`;
export const POST_DELETE_ENDPOINT = (id) => `/posts/${id}`;
export const POSTS_LIKE_ENDPOINT = (id) => `/posts/${id}/like`;
export const POSTS_COMMENT_ENDPOINT = (id) => `/posts/${id}/comment`;
export const COMMENT_DELETE_ENDPOINT = (id) => `/posts/comment/${id}`;

export const LOGIN_ENDPOINT = "/auth/login";
export const REGISTER_ENDPOINT = "/auth/signup";
export const LOGOUT_ENDPOINT = "/auth/logout";
export const DEMO_LOGIN_ENDPOINT = "/auth/demo";
export const FORGOT_PASSWORD_ENDPOINT = "/auth/forgot-password";

export const CURRENT_USER_ENDPOINT = "/users/me";
export const USER_PROFILE_ENDPOINT = (id) => `/users/${id}`;
export const CHANGE_USER_AVATAR = "/users/me/avatar";
export const UPLOAD_SIGNATURE_ENDPOINT = "/uploads/signature";

export const CHANGE_PASSWORD_ENDPOINT = "/users/me/password";
export const RESET_PASSWORD_ENDPOINT = "/auth/reset-password";
