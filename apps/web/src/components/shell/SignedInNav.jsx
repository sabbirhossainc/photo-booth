import { Link } from "react-router-dom";
import Logo from "../common/Logo";
import NavItem, { NavAction } from "./NavItem";
import AccountMenu from "./AccountMenu";
import { HeartIcon, HomeIcon, PlusIcon, UserIcon } from "../ui/icons";
import { useAuth } from "../../hooks/useAuth";
import { useUnreadCount } from "../../hooks/useUnreadCount";
import { useComposer } from "../../hooks/useComposer";
import { HOME_ROUTE, NOTIFICATION_ROUTE, PROFILE_ROUTE } from "../../consts";

const useItems = () => {
  const { auth } = useAuth();
  const unread = useUnreadCount();
  const { openComposer } = useComposer();
  return [
    { to: HOME_ROUTE, end: true, label: "Home", icon: (active) => <HomeIcon filled={active} /> },
    { action: openComposer, label: "Create", icon: () => <PlusIcon /> },
    { to: NOTIFICATION_ROUTE, label: "Notifications", badge: unread, icon: (active) => <HeartIcon filled={active} /> },
    { to: `${PROFILE_ROUTE}/${auth?.user?._id}`, label: "Profile", icon: (active) => <UserIcon strokeWidth={active ? 2.6 : 1.8} /> },
  ];
};

/** Slim icon rail on wide screens (768px and up). */
export const NavRail = () => {
  const items = useItems();
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[var(--sidebar-width)] flex-col items-center py-5 md:flex">
      <Link to={HOME_ROUTE} className="tap press mb-6 h-12 w-12" aria-label="Photo Booth home">
        <Logo decorative className="h-8" />
      </Link>
      <nav aria-label="Main" className="flex flex-1 flex-col items-center gap-2">
        {items.map((item) => (item.action ? <NavAction key={item.label} label={item.label} icon={item.icon} onPress={item.action} /> : <NavItem key={item.to} {...item} />))}
      </nav>
      <AccountMenu align="start" />
    </aside>
  );
};

/** Bottom tab bar on phones (under 768px), clear of the home indicator. */
export const TabBar = () => {
  const items = useItems();
  return (
    <nav
      aria-label="Main (mobile)"
      className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-line bg-surface/95 backdrop-blur md:hidden"
      style={{ height: "calc(var(--tabbar-height) + env(safe-area-inset-bottom))", paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {items.map((item) => (item.action ? <NavAction key={item.label} label={item.label} icon={item.icon} onPress={item.action} /> : <NavItem key={item.to} {...item} />))}
    </nav>
  );
};

/** Phone-only top bar: logo plus the menu (theme, edit profile, log out). */
export const PhoneTopBar = () => (
  <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-page/90 px-2.5 backdrop-blur md:hidden">
    <span className="w-11" aria-hidden="true" />
    <Link to={HOME_ROUTE} aria-label="Photo Booth home" className="press">
      <Logo decorative className="h-7" />
    </Link>
    <AccountMenu />
  </header>
);
