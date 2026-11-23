import { NavLink } from "react-router-dom";

/**
 * One navigation link. React Router sets aria-current="page" on the active one;
 * it is also shown visibly (stronger colour and a filled icon).
 *
 * @param {Object} props
 * @param {string} props.to
 * @param {string} props.label - Accessible name (also the tooltip)
 * @param {(active: boolean) => import("react").ReactNode} props.icon
 * @param {number} [props.badge] - Unread count; a dot shows when above 0
 */
const NavItem = ({ to, label, icon, badge = 0, end = false }) => {
  const name = badge > 0 ? `${label}, ${badge} unread` : label;
  return (
    <NavLink
      to={to}
      end={end}
      viewTransition
      aria-label={name}
      title={label}
      className={({ isActive }) =>
        `tap press relative h-12 w-12 min-h-12 min-w-12 rounded-xl ${isActive ? "text-fg" : "text-muted hover:text-fg"}`
      }
    >
      {({ isActive }) => (
        <>
          {icon(isActive)}
          {badge > 0 && (
            <span
              aria-hidden="true"
              className="absolute top-2 right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold leading-none text-on-accent"
            >
              {badge > 9 ? "9+" : badge}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
};

/** A navigation entry that runs an action instead of going to a page (Create opens the composer). */
export const NavAction = ({ label, icon, onPress }) => (
  <button type="button" onClick={onPress} aria-label={label} title={label} className="tap press h-12 w-12 min-h-12 min-w-12 rounded-xl text-muted hover:text-fg">
    {icon(false)}
  </button>
);

export default NavItem;
