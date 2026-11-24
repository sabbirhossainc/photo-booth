import { actions } from "../../../actions";
import { POSTS_LIKE_ENDPOINT } from "../../../consts";
import { useAxios, useDialog, usePost } from "../../../hooks";
import fetchAllPost from "../../../utils/fetcher/fetchAllPost";
import fetchPostDetails from "../../../utils/fetcher/fetchPostDetails";
import ToastDialog from "../../modals/ToastDialog";

const LikeAction = ({ _id }) => {
  const { state, dispatch } = usePost();
  const { api } = useAxios();

  const handleToggleLike = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    dispatch({ type: actions.post.DATA_FETCHING });

    try {
      const response = await api.post(POSTS_LIKE_ENDPOINT(_id));

      if (response.status === 200) {
        dispatch({
          type: actions.post.POST_LIKE_DISLIKE,
          success: response?.data?.message,
        });
        await fetchPostDetails(api, dispatch, _id);
        await fetchAllPost(api, dispatch);
      }
    } catch ({ response }) {
      dispatch({
        type: actions.post.DATA_FETCH_ERROR,
        error: response?.data?.message,
      });
    }
  };

  useDialog({
    trigger: state?.error,
    destination: null,
    jsx: <ToastDialog message={state?.error} type="error" />,
  });

  useDialog({
    trigger: state?.success,
    destination: null,
    jsx: <ToastDialog message={state?.success} type="success" />,
  });

  return (
    <button
      className="like-button cursor-pointer"
      onClick={handleToggleLike}
      disabled={state?.loading}
    >
      <LikeIcon />
    </button>
  );
};

export default LikeAction;

const LikeIcon = () => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-6 w-6 stroke-zinc-600"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
      />
    </svg>
  );
};
