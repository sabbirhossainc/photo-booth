import { useEffect, useReducer, useRef, useState } from "react";
import { PostContext } from "../contexts";
import { initialState, postReducer } from "../reducers/PostReducer";
import { actions } from "../actions";
import { useAuth } from "../hooks/useAuth";

const PostProvider = ({ children }) => {
  const [state, dispatch] = useReducer(postReducer, initialState);
  const [newPost, setNewPost] = useState(null);

  // Reset post state whenever the session ends (logout or failed refresh)
  const { auth } = useAuth();
  const hadSession = useRef(Boolean(auth?.accessToken));
  useEffect(() => {
    const hasSession = Boolean(auth?.accessToken);
    if (hadSession.current && !hasSession) {
      dispatch({ type: actions.post.POST_INIT });
      setNewPost(null);
    }
    hadSession.current = hasSession;
  }, [auth?.accessToken]);

  return (
    <PostContext.Provider value={{ state, dispatch, newPost, setNewPost }}>
      {children}
    </PostContext.Provider>
  );
};

export default PostProvider;
