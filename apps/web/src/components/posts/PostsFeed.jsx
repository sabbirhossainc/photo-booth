import SinglePost from "./SinglePost";
import LoginPopup from "../modals/LoginPopup";
import { useAuth, useAxios, useDialog, usePost } from "../../hooks";
import { useEffect, useRef, useState } from "react";
import { POSTS_ENDPOINT } from "../../consts";
import { actions } from "../../actions";

const postsPerPage = 10;

const PostsFeed = () => {
  const { state, dispatch } = usePost();
  const { auth } = useAuth();
  const { api } = useAxios();

  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [showPopup, setShowPopup] = useState(false);

  const loaderRef = useRef(null);
  const popUpRef = useRef(null);
  const userRef = useRef(auth?.accessToken);
  const stateRef = useRef([]);

  useEffect(() => {
    stateRef.current = state.posts;
  }, [state.posts]);

  useEffect(() => {
    const fetchPosts = async () => {
      dispatch({ type: actions.post.DATA_FETCHING_INFINITY });

      try {
        const response = await api.get(
          `${POSTS_ENDPOINT}/?page=${page}&limit=${postsPerPage}`
        );

        if (response.status === 200) {
          if (response.data.length === 0) {
            setHasMore(false);
          } else {
            // Append new posts but filter out duplicates
            const newPosts = response.data?.filter(
              (p) => !stateRef.current.some((prevP) => prevP._id === p._id)
            );
            dispatch({
              type: actions.post.DATA_FETCHED_INFINITY,
              data: [...stateRef.current, ...newPosts],
            });
            setPage((prevPage) => prevPage + 1);
          }
        }
      } catch (error) {
        console.error(error);
        dispatch({
          type: actions.post.DATA_FETCH_INFINITY_ERROR,
          errorInfinity: error.message,
        });
      }
    };

    const onIntersection = (items) => {
      const loaderItem = items[0];

      if (loaderItem.isIntersecting && hasMore) {
        fetchPosts();
      }
    };

    const onReachLimit = (items) => {
      const limitItem = items[0];

      if (limitItem.isIntersecting && !userRef.current) {
        setShowPopup(true);
      }
    };

    const loaderObserver = new IntersectionObserver(onIntersection);
    const popupObserver = new IntersectionObserver(onReachLimit);

    if (loaderObserver && loaderRef.current) {
      loaderObserver.observe(loaderRef.current);
    }

    if (popupObserver && popUpRef.current) {
      popupObserver.observe(popUpRef.current);
    }

    // cleanup
    return () => {
      if (loaderObserver) loaderObserver.disconnect();
      if (popupObserver) popupObserver.disconnect();
    };
  }, [hasMore, page, api, dispatch]);

  useDialog({
    trigger: showPopup,
    destination: null,
    jsx: <LoginPopup />,
  });

  const firstFivePost = state?.posts?.slice(0, 4);
  const restPost = state?.posts?.slice(4);

  return (
    <>
      {firstFivePost?.length > 0 &&
        firstFivePost?.map((post) => (
          <SinglePost post={post} key={post?._id} />
        ))}

      <div ref={popUpRef}></div>

      {restPost?.length > 0 &&
        restPost?.map((post) => <SinglePost post={post} key={post?._id} />)}

      {hasMore ? (
        <div ref={loaderRef} className="text-center text-(--theam-color)">
          Loading more posts...
        </div>
      ) : (
        <div className="text-center text-(--theam-color)">
          No more posts available!
        </div>
      )}
    </>
  );
};

export default PostsFeed;
