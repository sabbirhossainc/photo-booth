import { Link } from "react-router-dom";
import { HOME_ROUTE } from "../consts";
import Seo from "../seo/Seo";

const NotFoundPage = () => (
  <main id="main" className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
    <Seo title="Page not found" description="This page could not be found." noindex />
    <p className="text-6xl font-bold text-accent-ink" aria-hidden="true">
      404
    </p>
    <h1 className="text-xl font-bold">We can't find that page</h1>
    <p className="max-w-sm text-sm text-muted">The link may be wrong, or the page may have been removed.</p>
    <Link to={HOME_ROUTE} className="btn btn-primary mt-2">
      Go to the feed
    </Link>
  </main>
);

export default NotFoundPage;
