import { actions } from "../../actions";
import { USER_PROFILE_ENDPOINT } from "../../consts";

const fetchProfileDetails = async (api, dispatch, id) => {
  dispatch({ type: actions.profile.DATA_FETCHING });

  try {
    const response = await api.get(USER_PROFILE_ENDPOINT(id));
    if (response.status === 200) {
      dispatch({
        type: actions.profile.DATA_FETCHED,
        data: response.data,
        success: response?.data?.message,
      });
    }
  } catch ({ response }) {
    dispatch({
      type: actions.profile.DATA_FETCH_ERROR,
      error: response?.data?.message,
    });
  }
};

export default fetchProfileDetails;
