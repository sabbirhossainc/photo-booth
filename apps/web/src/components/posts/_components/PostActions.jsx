import CommentAction from "../actions/CommentAction";
import LikeAction from "../actions/LikeAction";

const PostActions = (props) => {
  return (
    <div className="flex space-x-4">
      <LikeAction {...props} />
      <CommentAction {...props} />
      {props.children}
    </div>
  );
};

export default PostActions;
