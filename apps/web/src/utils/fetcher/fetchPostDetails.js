import { actions } from "../../actions";
import { POST_DETAILS_ENDPOINT } from "../../consts";

const fetchPostDetails = async (api, dispatch, id) => {
  try {
    const response = await api.get(POST_DETAILS_ENDPOINT(id));
    if (response.status === 200) {
      dispatch({
        type: actions.post.DETAILS_DATA_FETCHED,
        data: response.data,
      });
    }
  } catch ({ response }) {
    console.error(response?.data?.message);
    dispatch({
      type: actions.post.DATA_FETCH_ERROR,
      error: response?.data?.message,
    });
  }
};

export default fetchPostDetails;
