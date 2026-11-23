import { actions } from "../../actions";
import fetchUserPosts from "./fetchUserPosts";

const fetchProfilePosts = async (api, dispatch, userId) => {
  try {
    const posts = await fetchUserPosts(api, userId);
    dispatch({ type: actions.profile.POSTS_FETCHED, data: posts });
  } catch (error) {
    dispatch({
      type: actions.profile.DATA_FETCH_ERROR,
      error: error?.response?.data?.message || "Could not load posts",
    });
  }
};

export default fetchProfilePosts;
