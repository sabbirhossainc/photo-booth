import { USER_POSTS_ENDPOINT } from "../../consts";

/** Fetch every post by one user (newest first, as the API returns them). */
const fetchUserPosts = async (api, userId) => {
  const response = await api.get(USER_POSTS_ENDPOINT(userId));
  return Array.isArray(response.data?.posts) ? response.data.posts : [];
};

export default fetchUserPosts;
