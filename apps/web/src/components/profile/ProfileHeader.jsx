import { Link } from "react-router-dom";
import Avatar from "../post/Avatar";
import { useAuth } from "../../hooks/useAuth";
import { safeUrl } from "../../utils/safeUrl";
import { PROFILE_EDIT_ROUTE } from "../../consts";

/**
 * Who this is: picture, name, bio, optional website and post count. Only the
 * owner gets the Edit profile button, and nobody but the owner ever sees an
 * email address (the server does not send it).
 */
const ProfileHeader = ({ user, postsCount }) => {
  const { auth } = useAuth();
  const isMe = Boolean(auth?.user?._id) && auth.user._id === user?._id;
  const website = safeUrl(user?.website);

  return (
    <section aria-label="Profile" className="px-gutter py-6">
      <div className="flex items-center gap-4">
        <Avatar user={user} size="lg" alt={`${user?.name ?? "User"}'s profile picture`} className="!h-20 !w-20" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold">{user?.name}</h1>
          <p className="text-sm text-muted">
            {postsCount} {postsCount === 1 ? "post" : "posts"}
          </p>
        </div>
      </div>

      {user?.bio && <p className="mt-4 whitespace-pre-wrap break-words text-[15px] leading-snug">{user.bio}</p>}

      {website && (
        <p className="mt-2 text-sm">
          <a href={website.href} target="_blank" rel="noopener noreferrer nofollow ugc" className="font-semibold text-accent-ink hover:underline">
            {website.label}
          </a>
        </p>
      )}

      {isMe && (
        <Link to={PROFILE_EDIT_ROUTE} className="btn btn-block mt-5">
          Edit profile
        </Link>
      )}
    </section>
  );
};

export default ProfileHeader;
