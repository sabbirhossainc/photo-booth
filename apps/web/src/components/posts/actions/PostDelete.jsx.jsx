import { useNavigate } from "react-router-dom";
import { actions } from "../../../actions";
import { HOME_ROUTE, POST_DELETE_ENDPOINT } from "../../../consts";
import { useAxios, useDialog, usePost } from "../../../hooks";
import fetchAllPost from "../../../utils/fetcher/fetchAllPost"; 
import ToastDialog from "../../modals/ToastDialog";

const PostDelete = ({ postId }) => {
  const { state, dispatch } = usePost();
  const { api } = useAxios();
  const navigate = useNavigate();

  const handlePostDelete = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    dispatch({ type: actions.post.DATA_FETCHING });

    try {
      const response = await api.delete(POST_DELETE_ENDPOINT(postId)); 

      if (response.status === 200) {
        navigate(HOME_ROUTE);
        dispatch({
          type: actions.post.POST_DELETED,
          success: response?.data?.message,
        }); 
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
      className="delete-button cursor-pointer"
      onClick={handlePostDelete}
      disabled={state?.loading}
    >
      <DeleteIcon className="h-5 w-5 stroke-(--theam-color)" />
    </button>
  );
};

export default PostDelete;

const DeleteIcon = (props) => {
  return (
    <svg
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        d="M10 12V17"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 12V17"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4 7H20"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6 10V18C6 19.6569 7.34315 21 9 21H15C16.6569 21 18 19.6569 18 18V10"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9 5C9 3.89543 9.89543 3 11 3H13C14.1046 3 15 3.89543 15 5V7H9V5Z"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
