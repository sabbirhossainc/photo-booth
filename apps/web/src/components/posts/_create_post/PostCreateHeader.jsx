import { useNavigate } from "react-router-dom";
import { HOME_ROUTE, POSTS_ENDPOINT } from "../../../consts";
import { useAxios, usePost } from "../../../hooks";
import { actions } from "../../../actions";

const PostCreateHeader = () => {
  const navigate = useNavigate();
  const { newPost, setNewPost, dispatch } = usePost();
  const { api } = useAxios();
  const formData = new FormData();

  const createPost = async (e) => {
    e.stopPropagation();
    // Append data to FormData
    for (const [key, value] of Object.entries(newPost)) {
      formData.append(key, value);
    }

    try {
      const response = await api.post(POSTS_ENDPOINT, formData); 

      if (response.status === 201) {
        setNewPost(null);
        const message = response.statusText || {}; 
        dispatch({
          type: actions.post.DATA_CREATED,
          data: response.data,
          success:message || 'Post created!'
        });
        navigate(HOME_ROUTE);
      }
    } catch ({ response }) {
      console.error("createPost ~ error:", response?.data?.message);
      dispatch({
        type: actions.post.DATA_FETCH_ERROR,
        error: response?.data?.message,
      });
    }
  };

  return (
    <header className="h-14 border-b flex items-center justify-between px-4">
      <button
        className="p-1 hover:text-(--theam-color) cursor-pointer"
        onClick={() => navigate(HOME_ROUTE)}
      >
        <BackIcon />
      </button>
      <h1 className="text-base font-semibold">Create new post</h1>
      <button
        className="text-blue-500 font-semibold cursor-pointer"
        onClick={createPost}
      >
        Post
      </button>
    </header>
  );
};

export default PostCreateHeader;

const BackIcon = () => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-6 w-6"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M10 19l-7-7m0 0l7-7m-7 7h18"
      />
    </svg>
  );
};
