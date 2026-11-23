import { Link, useLocation } from "react-router-dom";
import Logo from "../common/Logo";
import Menu from "../ui/Menu";
import { ThemeItems } from "./AccountMenu";
import { MenuLinesIcon } from "../ui/icons";
import { HOME_ROUTE, LOGIN_ROUTE, REGISTER_ROUTE } from "../../consts";
import { fromLocation } from "../../utils/returnTo";

/** Signed-out visitors: logo, theme, Log in and Sign up on every public page. */
const TopBar = () => {
  const location = useLocation();
  const state = fromLocation(location); // after logging in, come back to this page

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-3">
        <Link to={HOME_ROUTE} className="press" aria-label="Photo Booth home">
          <Logo withWordmark />
        </Link>
        <div className="flex items-center gap-1">
          <Menu
            trigger={
              <button type="button" className="tap press text-muted hover:text-fg" aria-label="Appearance">
                <MenuLinesIcon />
              </button>
            }
          >
            <ThemeItems />
          </Menu>
          <Link to={LOGIN_ROUTE} state={state} className="btn min-h-10 px-4">
            Log in
          </Link>
          <Link to={REGISTER_ROUTE} state={state} className="btn btn-primary min-h-10 px-4">
            Sign up
          </Link>
        </div>
      </div>
    </header>
  );
};

export default TopBar;
