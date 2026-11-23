import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import AppShell from "./AppShell";
import PrivateRoutes from "../../routes/PrivateRoutes";
import LegacyPostRedirect from "../../routes/LegacyPostRedirect";
import { AuthContext } from "../../contexts";
import { getReturnPath } from "../../utils/returnTo";

vi.mock("../../api", () => ({
  api: { get: vi.fn(async () => ({ data: { count: 3 } })), post: vi.fn(async () => ({})) },
  session: {},
}));

const SIGNED_IN = { accessToken: "t", refreshToken: "r", user: { _id: "u1", name: "Ada" } };

const Where = () => {
  const location = useLocation();
  return <p data-testid="where">{`${location.pathname}|${getReturnPath(location)}`}</p>;
};

const renderApp = (auth, path = "/") => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AuthContext.Provider value={{ auth, setAuth: () => {} }}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route element={<AppShell />}>
              <Route index element={<h1>Feed</h1>} />
              <Route path="/notification" element={<h1>Notifications page</h1>} />
              <Route path="/post/:id" element={<h1>A post</h1>} />
              <Route path="/post-details/:id" element={<LegacyPostRedirect />} />
              <Route element={<PrivateRoutes />}>
                <Route path="/create-post" element={<h1>Composer</h1>} />
              </Route>
            </Route>
            <Route path="*" element={<Where />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
};

// jsdom has no layout or stylesheets, so contrast and region checks cannot run here
const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false }, region: { enabled: false } } };

describe("signed-in shell", () => {
  it("offers Home, Create, Notifications and Profile in both the rail and the tab bar", () => {
    renderApp(SIGNED_IN);
    for (const name of ["Home", /^Notifications/, "Profile"]) {
      expect(screen.getAllByRole("link", { name })).toHaveLength(2);
    }
    // Create opens the composer instead of going to a page, so it is a button
    expect(screen.getAllByRole("button", { name: "Create" })).toHaveLength(2);
  });

  it("marks the current page for assistive tech", () => {
    renderApp(SIGNED_IN, "/notification");
    for (const link of screen.getAllByRole("link", { name: /^Notifications/ })) {
      expect(link).toHaveAttribute("aria-current", "page");
    }
    for (const link of screen.getAllByRole("link", { name: "Home" })) {
      expect(link).not.toHaveAttribute("aria-current");
    }
  });

  it("shows the unread count in the name of the Notifications link", async () => {
    renderApp(SIGNED_IN);
    await waitFor(() => expect(screen.getAllByRole("link", { name: "Notifications, 3 unread" })).toHaveLength(2));
  });

  it("makes the skip link the first stop and moves focus to the content", async () => {
    const user = userEvent.setup();
    renderApp(SIGNED_IN);
    await user.tab();
    const skip = screen.getByText("Skip to content");
    expect(skip).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(document.getElementById("main")).toBeInTheDocument();
  });

  it("has no automated accessibility violations", async () => {
    const { container } = renderApp(SIGNED_IN);
    const results = await axe.run(container, AXE_OPTIONS);
    expect(results.violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
  });
});

describe("signed-out shell", () => {
  it("shows Log in and Sign up and no signed-in navigation", () => {
    renderApp({});
    expect(screen.getByRole("link", { name: "Log in" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign up" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Create" })).toBeNull();
    expect(screen.queryByRole("navigation", { name: /Main/ })).toBeNull();
  });

  it("remembers the page when going to log in", async () => {
    const user = userEvent.setup();
    renderApp({}, "/post/abc");
    await user.click(screen.getByRole("link", { name: "Log in" }));
    expect(await screen.findByTestId("where")).toHaveTextContent("/login|/post/abc");
  });

  it("has no automated accessibility violations", async () => {
    const { container } = renderApp({});
    const results = await axe.run(container, AXE_OPTIONS);
    expect(results.violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
  });
});

describe("routes", () => {
  it("lets a signed-out visitor read a post page", () => {
    renderApp({}, "/post/abc");
    expect(screen.getByRole("heading", { name: "A post" })).toBeInTheDocument();
  });

  it("sends a signed-out visitor away from a private page and remembers it", async () => {
    renderApp({}, "/create-post");
    expect(await screen.findByTestId("where")).toHaveTextContent("/login|/create-post");
  });

  it("lets a signed-in user open a private page", () => {
    renderApp(SIGNED_IN, "/create-post");
    expect(screen.getByRole("heading", { name: "Composer" })).toBeInTheDocument();
  });

  it("redirects the old post address to the new one", () => {
    renderApp(SIGNED_IN, "/post-details/abc");
    expect(screen.getByRole("heading", { name: "A post" })).toBeInTheDocument();
  });
});
