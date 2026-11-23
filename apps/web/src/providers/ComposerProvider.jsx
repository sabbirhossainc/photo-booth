import { lazy, Suspense, useCallback, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ComposerContext } from "./ComposerContext";
import Dialog from "../components/ui/Dialog";
import { Skeleton } from "../components/ui/Skeleton";
import { useRequireAuth } from "../hooks/useRequireAuth";
import { HOME_ROUTE } from "../consts";

// The composer loads the first time it is opened, not with the first page
const ComposerForm = lazy(() => import("../components/composer/ComposerForm"));

/**
 * Opens the composer from anywhere (the Create button, the prompt at the top of
 * the feed): a bottom sheet on phones, a centred dialog on wide screens. After
 * posting it closes and, if the user was elsewhere, shows the feed with the new
 * post at the top.
 */
const ComposerProvider = ({ children }) => {
  const { requireAuth } = useRequireAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const openComposer = useCallback(() => {
    if (requireAuth("Log in to post.")) setOpen(true);
  }, [requireAuth]);

  const value = useMemo(() => ({ openComposer }), [openComposer]);

  const done = () => {
    setOpen(false);
    if (location.pathname !== HOME_ROUTE) navigate(HOME_ROUTE, { viewTransition: true });
  };

  return (
    <ComposerContext.Provider value={value}>
      {children}
      <Dialog open={open} onOpenChange={setOpen} title="New post" size="md">
        <Suspense fallback={<Skeleton className="m-5 h-40" />}>
          <ComposerForm onDone={done} />
        </Suspense>
      </Dialog>
    </ComposerContext.Provider>
  );
};

export default ComposerProvider;
