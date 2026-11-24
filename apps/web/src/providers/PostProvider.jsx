import { useReducer } from "react";
import { PostContext } from "../contexts";
import { initialState, postReducer } from "../reducers/PostReducer";
import { useState } from "react";

const PostProvider = ({ children }) => {
  const [state, dispatch] = useReducer(postReducer, initialState);
  const [newPost, setNewPost] = useState(null); 

  return (
    <PostContext.Provider value={{ state, dispatch, newPost, setNewPost }}>
      {children}
    </PostContext.Provider>
  );
};

export default PostProvider;
