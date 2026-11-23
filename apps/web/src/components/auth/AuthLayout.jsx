import { Link } from "react-router-dom";
import Logo from "../common/Logo";
import Seo from "../../seo/Seo";
import { HOME_ROUTE } from "../../consts";

/**
 * Shared frame for login, sign up, forgot password and reset password: the same
 * centred card, logo position, spacing and button styles on every page, so
 * moving between them doesn't shift anything.
 */
const AuthLayout = ({ title, subtitle, children, footer, seoTitle, noindex = false }) => (
  <main id="main" className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
    <Seo title={seoTitle ?? title} noindex={noindex} />
    <div className="w-full max-w-sm">
      <Link to={HOME_ROUTE} className="mb-6 flex justify-center press" aria-label="Photo Booth home">
        <Logo withWordmark stacked className="h-12" />
      </Link>

      <div className="rounded-3xl border border-line bg-surface p-6 sm:p-8">
        <h1 className="text-center text-xl font-bold">{title}</h1>
        {subtitle && <p className="mt-1.5 mb-6 text-center text-sm text-muted">{subtitle}</p>}
        {!subtitle && <div className="mb-6" />}
        {children}
      </div>

      {footer && <p className="mt-5 text-center text-sm text-muted">{footer}</p>}
    </div>
  </main>
);

export default AuthLayout;
