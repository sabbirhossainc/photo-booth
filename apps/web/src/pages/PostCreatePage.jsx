import LeftSide from "../components/posts/_create_post/LeftSide";
import RightSIde from "../components/posts/_create_post/RightSIde";
import PostCreateHeader from "../components/posts/_create_post/PostCreateHeader";
import { useDialog, usePost } from "../hooks";
import ToastDialog from "../components/modals/ToastDialog";

const PostCreatePage = () => {
  const { state } = usePost();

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

  if (state?.loading) {
    return <Loading text={"We are working..."} />;
  }

  return (
    <>
      <PostCreateHeader />
      <div className="upload-container flex flex-col md:flex-row">
        <LeftSide />
        <RightSIde />
      </div>
    </>
  );
};

export default PostCreatePage;
