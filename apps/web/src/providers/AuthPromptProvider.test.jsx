import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import AuthPromptProvider from "./AuthPromptProvider";
import { AuthContext } from "../contexts";
import { useRequireAuth } from "../hooks/useRequireAuth";
import { getReturnPath } from "../utils/returnTo";

vi.mock("motion/react", async () => {
  const React = await import("react");
  const clean = ({ initial, animate, exit, transition, drag, dragControls, dragListener, dragConstraints, dragElastic, onDragEnd, ...rest }) => rest; // eslint-disable-line no-unused-vars
  return {
    AnimatePresence: ({ children }) => React.createElement(React.Fragment, null, children),
    useDragControls: () => ({ start: () => {} }),
    m: { div: React.forwardRef(({ children, ...props }, ref) => React.createElement("div", { ...clean(props), ref }, children)) },
  };
});

const LikeButton = ({ onAllowed }) => {
  const { requireAuth } = useRequireAuth();
  return <button onClick={() => requireAuth("Log in to like posts.") && onAllowed()}>Like</button>;
};

const Where = () => {
  const location = useLocation();
  return <p data-testid="where">{`${location.pathname}|${getReturnPath(location)}`}</p>;
};

const renderAt = (auth, onAllowed = vi.fn()) => {
  render(
    <AuthContext.Provider value={{ auth, setAuth: () => {} }}>
      <MemoryRouter initialEntries={["/post/abc"]}>
        <AuthPromptProvider>
          <Routes>
            <Route path="/post/:id" element={<LikeButton onAllowed={onAllowed} />} />
            <Route path="*" element={<Where />} />
          </Routes>
        </AuthPromptProvider>
      </MemoryRouter>
    </AuthContext.Provider>
  );
  return onAllowed;
};

describe("AuthPromptProvider", () => {
  it("lets a signed-in user straight through with no prompt", async () => {
    const user = userEvent.setup();
    const onAllowed = renderAt({ accessToken: "t", user: { _id: "u1" } });
    await user.click(screen.getByText("Like"));
    expect(onAllowed).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("asks a signed-out visitor to log in and does not run the action", async () => {
    const user = userEvent.setup();
    const onAllowed = renderAt({});
    await user.click(screen.getByText("Like"));
    expect(await screen.findByRole("dialog", { name: "Log in to continue" })).toHaveAccessibleDescription("Log in to like posts.");
    expect(onAllowed).not.toHaveBeenCalled();
  });

  it("sends them to log in and remembers the post they were on", async () => {
    const user = userEvent.setup();
    renderAt({});
    await user.click(screen.getByText("Like"));
    await user.click(await screen.findByRole("button", { name: "Log in" }));
    // On /login, the return path is the post they came from
    await waitFor(() => expect(screen.getByTestId("where")).toHaveTextContent("/login|/post/abc"));
  });

  it("can be dismissed without going anywhere", async () => {
    const user = userEvent.setup();
    renderAt({});
    await user.click(screen.getByText("Like"));
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByText("Like")).toBeInTheDocument();
  });
});
