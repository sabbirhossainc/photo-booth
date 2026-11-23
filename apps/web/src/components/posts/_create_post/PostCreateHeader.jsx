import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { HOME_ROUTE, POSTS_ENDPOINT } from "../../../consts";
import { useAxios, usePost } from "../../../hooks";
import { actions } from "../../../actions";
import { uploadImage, validateImage } from "../../../utils/uploadImage";

const PostCreateHeader = () => {
  const navigate = useNavigate();
  const { newPost, setNewPost, dispatch } = usePost();
  const { api } = useAxios();
  const [submitting, setSubmitting] = useState(false);

  const createPost = async (e) => {
    e.stopPropagation();
    if (submitting) return;

    // A post needs an image; check it before any request is sent
    const problem = validateImage(newPost?.image);
    if (problem) {
      dispatch({ type: actions.post.DATA_FETCH_ERROR, error: problem });
      return;
    }

    setSubmitting(true);
    try {
      // Upload the image straight to Cloudinary, then create the post with its URL
      const { url, publicId } = await uploadImage(api, newPost.image, "post");
      const response = await api.post(POSTS_ENDPOINT, {
        caption: newPost?.caption ?? "",
        image: url,
        imagePublicId: publicId,
      });

      if (response.status === 201) {
        setNewPost(null);
        // statusText is empty over HTTP/2, so always use a fixed string message
        dispatch({
          type: actions.post.DATA_CREATED,
          data: response.data,
          success: "Post created!",
        });
        navigate(HOME_ROUTE);
      }
    } catch (error) {
      const message = error?.response?.data?.message || error?.message || "Could not create the post";
      console.error("createPost ~ error:", message);
      dispatch({ type: actions.post.DATA_FETCH_ERROR, error: message });
    } finally {
      setSubmitting(false);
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
        className="text-blue-500 font-semibold cursor-pointer disabled:opacity-50"
        onClick={createPost}
        disabled={submitting}
      >
        {submitting ? "Posting..." : "Post"}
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
