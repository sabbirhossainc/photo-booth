import Avatar from "../post/Avatar";
import { useAuth } from "../../hooks/useAuth";
import { useComposer } from "../../hooks/useComposer";

/** "What's new?" row at the top of the feed on wide screens; phones use the Create tab. */
const ComposerPrompt = () => {
  const { auth } = useAuth();
  const { openComposer } = useComposer();
  if (!auth?.accessToken) return null;

  return (
    <div className="hidden items-center gap-3 border-b border-line px-gutter py-3 md:flex">
      <Avatar user={auth.user} />
      <button
        type="button"
        onClick={openComposer}
        className="min-h-11 flex-1 rounded-xl text-left text-[15px] text-muted hover:text-fg"
      >
        What's new?
      </button>
      <button type="button" onClick={openComposer} className="btn btn-primary min-h-10 px-5">
        Post
      </button>
    </div>
  );
};

export default ComposerPrompt;
