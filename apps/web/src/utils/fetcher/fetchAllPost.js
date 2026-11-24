import { actions } from "../../actions";
import { POSTS_ENDPOINT } from "../../consts";

const fetchAllPost = async (api, dispatch) => {

  try {
    const response = await api.get(POSTS_ENDPOINT);
    if (response.status === 200) {
      dispatch({
        type: actions.post.DATA_FETCHED,
        data: response.data,
      });
    }
  } catch (error) {
    console.error(error);
    dispatch({
      type: actions.post.DATA_FETCH_ERROR,
      error: error.message,
    });
  }
};

export default fetchAllPost;
