import { actions } from "../../actions";
import { POSTS_COMMENT_ENDPOINT } from "../../consts";
import fetchPostDetails from "../fetcher/fetchPostDetails";

export const handleComment = async (comment, api, dispatch, _id) => {
  dispatch({ type: actions.post.DATA_FETCHING });

  try {
    const response = await api.post(POSTS_COMMENT_ENDPOINT(_id), comment);
    console.log("🚀 ~ handleComment ~ response:", response);

    if (response.status === 201) {
      dispatch({
        type: actions.post.COMMENT_DATA_FETCHED,
        success: response?.data?.message,
      });
      await fetchPostDetails(api, dispatch, _id);
    }
  } catch ({ response }) {
    dispatch({
      type: actions.post.DATA_FETCH_ERROR,
      error: response?.data?.message,
    });
  }
};
