import { useNavigate } from "react-router-dom";
import Menu, { MenuItem, MenuSeparator } from "../ui/Menu";
import { CheckIcon, EditIcon, LogoutIcon, MenuLinesIcon, MonitorIcon, MoonIcon, SunIcon } from "../ui/icons";
import { useTheme } from "../../hooks/useTheme";
import { useLogout } from "../../hooks/useLogout";
import { PROFILE_EDIT_ROUTE } from "../../consts";

const THEME_OPTIONS = [
  { value: "system", label: "System", Icon: MonitorIcon },
  { value: "light", label: "Light", Icon: SunIcon },
  { value: "dark", label: "Dark", Icon: MoonIcon },
];

/** Theme choices for the dropdown; used by the signed-in menu and the signed-out top bar. */
export const ThemeItems = () => {
  const { preference, setPreference } = useTheme();
  return THEME_OPTIONS.map(({ value, label, Icon }) => (
    <MenuItem key={value} onSelect={() => setPreference(value)}>
      <Icon className="h-5 w-5" />
      <span className="flex-1">{label}</span>
      {preference === value && <CheckIcon className="h-4 w-4 text-accent-ink" />}
    </MenuItem>
  ));
};

/** Menu button with Theme, Edit profile and Log out. */
const AccountMenu = ({ align = "end" }) => {
  const navigate = useNavigate();
  const logout = useLogout();

  return (
    <Menu
      align={align}
      trigger={
        <button type="button" className="tap press text-muted hover:text-fg" aria-label="Menu">
          <MenuLinesIcon />
        </button>
      }
    >
      <p className="px-3 pt-1 pb-0.5 text-xs font-semibold uppercase tracking-wide text-muted">Appearance</p>
      <ThemeItems />
      <MenuSeparator />
      <MenuItem onSelect={() => navigate(PROFILE_EDIT_ROUTE)}>
        <EditIcon className="h-5 w-5" />
        Edit profile
      </MenuItem>
      <MenuItem danger onSelect={logout}>
        <LogoutIcon className="h-5 w-5" />
        Log out
      </MenuItem>
    </Menu>
  );
};

export default AccountMenu;
