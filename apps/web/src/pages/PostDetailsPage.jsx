import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { useAxios, usePost } from "../hooks";
import MorePostsSection from "../components/posts/_post_details/MorePostsSection";
import PostDetailsSection from "../components/posts/_post_details/PostDetailsSection";

import fetchPostDetails from "../utils/fetcher/fetchPostDetails";
import { actions } from "../actions";
import Loading from "../components/common/Loading";

const PostDetailsPage = () => {
  const { state, dispatch } = usePost();
  const { id } = useParams();

  const { api } = useAxios();

  useEffect(() => {
    dispatch({ type: actions.post.DATA_FETCHING });
    fetchPostDetails(api, dispatch, id);
  }, [api, dispatch, id]);

 
  if (state?.loading) {
    return <Loading text={"We are working..."} />;
  }
 
  return (
    <PostDetailsContainer>
      <PostDetailsSection />
      <MorePostsSection />
    </PostDetailsContainer>
  );
};

export default PostDetailsPage;

const PostDetailsContainer = ({ children }) => {
  return (
    <div className="max-w-6xl w-full py-10 mx-auto px-4">
      {children}
    </div>
  );
};
