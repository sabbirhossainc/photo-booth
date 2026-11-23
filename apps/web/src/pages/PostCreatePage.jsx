import { useNavigate } from "react-router-dom";
import ComposerForm from "../components/composer/ComposerForm";
import { BackIcon } from "../components/ui/icons";
import Seo from "../seo/Seo";
import { HOME_ROUTE } from "../consts";

/** The composer as a normal page, for when /create-post is opened directly. */
const PostCreatePage = () => {
  const navigate = useNavigate();

  return (
    <div className="column md:py-4">
      <Seo title="New post" noindex />
      <div className="column-card min-h-[60dvh]">
        <div className="flex h-12 items-center gap-1 border-b border-line px-2.5">
          <button type="button" onClick={() => navigate(HOME_ROUTE, { viewTransition: true })} className="tap press" aria-label="Back to the feed">
            <BackIcon />
          </button>
          <h1 className="text-base font-bold">New post</h1>
        </div>
        <div className="pt-3">
          <ComposerForm onDone={() => navigate(HOME_ROUTE, { viewTransition: true })} />
        </div>
      </div>
    </div>
  );
};

export default PostCreatePage;
