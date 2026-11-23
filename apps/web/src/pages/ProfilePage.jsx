import { useParams } from "react-router-dom";
import ProfileHeader from "../components/profile/ProfileHeader";
import PhotoGrid from "../components/profile/PhotoGrid";
import ErrorState from "../components/ui/ErrorState";
import { GridSkeleton, ProfileHeaderSkeleton } from "../components/ui/Skeleton";
import { useUserPosts } from "../queries/usePosts";
import { useAuth } from "../hooks/useAuth";
import Seo from "../seo/Seo";
import { SITE_URL } from "../seo/site";
import { buildMeta, profileMeta } from "../seo/seoCore";
import { getErrorMessage } from "../utils/getErrorMessage";

/**
 * Public profile: anyone can open it (so it can be shared), signed in or not.
 * The profile and its posts arrive in one request.
 */
const ProfilePage = () => {
  const { id } = useParams();
  const { auth } = useAuth();
  const { data, isPending, isError, error, refetch, isRefetching } = useUserPosts(id);

  let body;
  if (isPending) {
    // Your own profile can show your name and photo while the posts load
    const me = auth?.user?._id === id ? auth.user : null;
    body = (
      <>
        {me ? <ProfileHeader user={me} postsCount={0} /> : <ProfileHeaderSkeleton />}
        <GridSkeleton />
      </>
    );
  } else if (isError) {
    body =
      error?.response?.status === 404 ? (
        <ErrorState title="This profile isn't available" message="The user may not exist any more." />
      ) : (
        <ErrorState title="Couldn't load this profile" message={getErrorMessage(error)} onRetry={refetch} retrying={isRefetching} />
      );
  } else {
    body = (
      <>
        <ProfileHeader user={data.user} postsCount={data.postsCount} />
        <h2 className="border-t border-line px-gutter pt-4 pb-3 text-sm font-semibold text-muted">Posts</h2>
        <PhotoGrid posts={data.posts} name={data.user.name} />
      </>
    );
  }

  const meta = data
    ? profileMeta({ siteUrl: SITE_URL, user: data.user, postsCount: data.postsCount })
    : buildMeta({ siteUrl: SITE_URL, path: `/profile/${id}`, title: isError ? "Profile not available" : "Profile", noindex: true });

  return (
    <div className="column md:py-4">
      <Seo meta={meta} />
      <div className="column-card min-h-[70dvh]">
        {body}
      </div>
    </div>
  );
};

export default ProfilePage;
