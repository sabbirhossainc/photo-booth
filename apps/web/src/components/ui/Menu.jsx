import * as DropdownMenu from "@radix-ui/react-dropdown-menu";

/**
 * Dropdown menu (post menu, account menu). Radix gives keyboard navigation,
 * typeahead, Escape, focus return and the ARIA roles. The open/close motion is
 * CSS on `data-state` (see .menu-content in index.css) so it is cheap and
 * switched off by reduced motion.
 *
 * @param {Object} props
 * @param {import("react").ReactNode} props.trigger - A single focusable element (usually a button)
 * @param {"start" | "center" | "end"} [props.align]
 */
const Menu = ({ trigger, align = "end", children }) => (
  <DropdownMenu.Root>
    <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
    <DropdownMenu.Portal>
      <DropdownMenu.Content className="menu-content" align={align} sideOffset={6} collisionPadding={12}>
        {children}
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  </DropdownMenu.Root>
);

export const MenuItem = ({ onSelect, danger = false, children }) => (
  <DropdownMenu.Item className={`menu-item ${danger ? "menu-item-danger" : ""}`} onSelect={onSelect}>
    {children}
  </DropdownMenu.Item>
);

export const MenuSeparator = () => <DropdownMenu.Separator className="my-1 h-px bg-line" />;

export default Menu;
