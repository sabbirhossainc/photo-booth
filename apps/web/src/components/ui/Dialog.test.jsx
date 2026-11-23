import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Dialog from "./Dialog";
import ConfirmDialog from "./ConfirmDialog";
import Menu, { MenuItem } from "./Menu";

// Animation is not under test; render the animated wrappers as plain elements.
vi.mock("motion/react", async () => {
  const React = await import("react");
  const clean = ({ initial, animate, exit, transition, drag, dragControls, dragListener, dragConstraints, dragElastic, onDragEnd, ...rest }) => rest; // eslint-disable-line no-unused-vars
  return {
    AnimatePresence: ({ children }) => React.createElement(React.Fragment, null, children),
    useDragControls: () => ({ start: () => {} }),
    m: {
      div: React.forwardRef(({ children, ...props }, ref) => React.createElement("div", { ...clean(props), ref }, children)),
    },
  };
});

const Harness = ({ children }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      <button>Outside</button>
      <Dialog open={open} onOpenChange={setOpen} title="Compose" description="Write a post">
        <input aria-label="Caption" />
        <button>Post</button>
        {children}
      </Dialog>
    </>
  );
};

describe("Dialog", () => {
  it("moves focus inside, keeps it inside, and gives it back on Escape", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const opener = screen.getByText("Open");
    await user.click(opener);

    const dialog = await screen.findByRole("dialog", { name: "Compose" });
    await waitFor(() => expect(dialog).toContainElement(document.activeElement));

    // Tab many times: focus never leaves the dialog
    for (let i = 0; i < 6; i++) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement);
    }

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it("focuses the first field when it opens", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByText("Open"));
    await waitFor(() => expect(screen.getByLabelText("Caption")).toHaveFocus());
  });

  it("describes itself to assistive tech", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByText("Open"));
    expect(await screen.findByRole("dialog", { name: "Compose" })).toHaveAccessibleDescription("Write a post");
  });
});

describe("ConfirmDialog", () => {
  const setup = (onConfirm) => {
    const Wrapper = () => {
      const [open, setOpen] = useState(true);
      return <ConfirmDialog open={open} onOpenChange={setOpen} title="Delete post?" onConfirm={onConfirm} />;
    };
    return render(<Wrapper />);
  };

  it("confirms with Enter because the confirm button has focus", async () => {
    const onConfirm = vi.fn();
    const user = userEvent.setup();
    setup(onConfirm);
    await waitFor(() => expect(screen.getByRole("button", { name: "Delete" })).toHaveFocus());
    await user.keyboard("{Enter}");
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("does nothing when cancelled or dismissed", async () => {
    const onConfirm = vi.fn();
    const user = userEvent.setup();
    setup(onConfirm);
    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    expect(onConfirm).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("Menu", () => {
  it("opens from the keyboard, runs the chosen item and returns focus to the trigger", async () => {
    const onDelete = vi.fn();
    const user = userEvent.setup();
    render(
      <Menu trigger={<button>More</button>}>
        <MenuItem onSelect={() => {}}>Edit</MenuItem>
        <MenuItem danger onSelect={onDelete}>
          Delete
        </MenuItem>
      </Menu>
    );

    const trigger = screen.getByText("More");
    trigger.focus();
    await user.keyboard("{Enter}");
    expect(await screen.findByRole("menu")).toBeInTheDocument();

    await user.click(screen.getByRole("menuitem", { name: "Delete" }));
    expect(onDelete).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
  });
});
