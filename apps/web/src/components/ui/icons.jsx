// One icon set for the whole app: 24px outline icons that inherit the text colour.
// They are decorative by default (aria-hidden); the button that holds one carries the accessible name.

const Icon = ({ children, className = "h-6 w-6", filled = false, strokeWidth = 1.8 }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    fill={filled ? "currentColor" : "none"}
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    {children}
  </svg>
);

export const HomeIcon = (props) => (
  <Icon {...props}>
    <path d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1v-9.5z" />
  </Icon>
);

export const PlusIcon = (props) => (
  <Icon {...props} strokeWidth={2.2}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

export const HeartIcon = ({ filled, ...props }) => (
  <Icon {...props} filled={filled}>
    <path d="M12 20.3S3.5 15 3.5 8.9A4.4 4.4 0 0112 7.2a4.4 4.4 0 018.5 1.7C20.5 15 12 20.3 12 20.3z" />
  </Icon>
);

export const CommentIcon = (props) => (
  <Icon {...props}>
    <path d="M20.5 11.5c0 4.1-3.9 7.5-8.5 7.5-1.1 0-2.2-.2-3.2-.5L4 20l1.4-4.1C4.2 14.7 3.5 13.2 3.5 11.5 3.5 7.4 7.4 4 12 4s8.5 3.4 8.5 7.5z" />
  </Icon>
);

export const ShareIcon = (props) => (
  <Icon {...props}>
    <path d="M21 4L3 11l7 3 3 7 8-17z" />
    <path d="M10 14l11-10" />
  </Icon>
);

export const UserIcon = (props) => (
  <Icon {...props}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4.5 20.5c.6-3.7 3.8-6 7.5-6s6.9 2.3 7.5 6" />
  </Icon>
);

export const MoreIcon = (props) => (
  <Icon {...props} filled strokeWidth={0}>
    <circle cx="5" cy="12" r="1.6" />
    <circle cx="12" cy="12" r="1.6" />
    <circle cx="19" cy="12" r="1.6" />
  </Icon>
);

export const MenuLinesIcon = (props) => (
  <Icon {...props} strokeWidth={2}>
    <path d="M4 8h16M4 16h10" />
  </Icon>
);

export const SunIcon = (props) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Icon>
);

export const MoonIcon = (props) => (
  <Icon {...props}>
    <path d="M20 14.5A8.5 8.5 0 019.5 4 8.5 8.5 0 1020 14.5z" />
  </Icon>
);

export const MonitorIcon = (props) => (
  <Icon {...props}>
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <path d="M8 20h8M12 16v4" />
  </Icon>
);

export const LogoutIcon = (props) => (
  <Icon {...props}>
    <path d="M9 4H5a1 1 0 00-1 1v14a1 1 0 001 1h4M16 8l4 4-4 4M20 12H9" />
  </Icon>
);

export const CloseIcon = (props) => (
  <Icon {...props} strokeWidth={2}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
);

export const ImageIcon = (props) => (
  <Icon {...props}>
    <rect x="3" y="4" width="18" height="16" rx="3" />
    <circle cx="9" cy="10" r="1.8" />
    <path d="M21 16l-5-5-8 8" />
  </Icon>
);

export const BackIcon = (props) => (
  <Icon {...props} strokeWidth={2}>
    <path d="M15 5l-7 7 7 7" />
  </Icon>
);

export const SendIcon = (props) => (
  <Icon {...props}>
    <path d="M5 12l14-7-5 14-2.5-5.5L5 12z" />
  </Icon>
);

export const TrashIcon = (props) => (
  <Icon {...props}>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 001 1h8a1 1 0 001-1l1-12M9 7V4h6v3" />
  </Icon>
);

export const EditIcon = (props) => (
  <Icon {...props}>
    <path d="M4 20h4L19 9a2.1 2.1 0 00-3-3L5 17v3zM14 8l3 3" />
  </Icon>
);

export const CheckIcon = (props) => (
  <Icon {...props} strokeWidth={2.2}>
    <path d="M5 13l4 4L19 7" />
  </Icon>
);
