import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RouterProvider, createMemoryRouter, useLocation } from "react-router-dom";
import axe from "axe-core";
import LoginPage from "./LoginPage";
import RegistrationPage from "./RegistrationPage";
import ForgotPasswordPage from "./ForgotPasswordPage";
import ResetPasswordPage from "./ResetPasswordPage";
import { AuthContext } from "../contexts";
import { ToastContext } from "../components/toast/ToastContext";

const mocks = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock("../api", () => ({ api: mocks, session: {} }));

const TOKEN = "ab".repeat(32);

let setAuth;
let toast;

const Where = () => {
  const location = useLocation();
  return <p data-testid="where">{`${location.pathname}${location.hash}`}</p>;
};

const renderAt = (path, state) => {
  const router = createMemoryRouter(
    [
      { path: "/", element: <Where /> },
      { path: "/post/:id", element: <Where /> },
      { path: "/login", element: <LoginPage /> },
      { path: "/register", element: <RegistrationPage /> },
      { path: "/forgot-password", element: <ForgotPasswordPage /> },
      { path: "/reset-password", element: <ResetPasswordPage /> },
    ],
    { initialEntries: [{ pathname: path.split("#")[0], hash: path.includes("#") ? `#${path.split("#")[1]}` : "", state }] }
  );
  const view = render(
    <AuthContext.Provider value={{ auth: {}, setAuth }}>
      <ToastContext.Provider value={toast}>
        <RouterProvider router={router} />
      </ToastContext.Provider>
    </AuthContext.Provider>
  );
  return { router, ...view };
};

beforeEach(() => {
  setAuth = vi.fn();
  toast = { success: vi.fn(), error: vi.fn(), info: vi.fn() };
  mocks.post.mockReset();
  localStorage.clear();
});

const AXE = { rules: { "color-contrast": { enabled: false }, region: { enabled: false } } };

describe("login", () => {
  it("has a Forgot password link that goes to the request page", async () => {
    const user = userEvent.setup();
    renderAt("/login");
    await user.click(screen.getByRole("link", { name: "Forgot password?" }));
    expect(await screen.findByRole("heading", { name: "Forgot your password?" })).toBeInTheDocument();
  });

  it("logs in and goes to the feed, with the button busy and blocked while it works", async () => {
    let finish;
    mocks.post.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const user = userEvent.setup();
    renderAt("/login");

    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "secret-pass");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    const busy = await screen.findByRole("button", { name: "Logging in…" });
    expect(busy).toBeDisabled();
    expect(screen.getByRole("button", { name: "Try the demo" })).toBeDisabled();
    await user.click(busy); // a second press does nothing
    expect(mocks.post).toHaveBeenCalledTimes(1);

    finish({ data: { accessToken: "a", refreshToken: "r", user: { _id: "u1" } } });
    expect(await screen.findByTestId("where")).toHaveTextContent("/");
    expect(setAuth).toHaveBeenCalledWith(expect.objectContaining({ accessToken: "a" }));
    expect(JSON.parse(localStorage.getItem("auth:cred")).accessToken).toBe("a");
  });

  it("returns to the post the visitor came from", async () => {
    mocks.post.mockResolvedValue({ data: { accessToken: "a", refreshToken: "r", user: { _id: "u1" } } });
    const user = userEvent.setup();
    renderAt("/login", { from: { pathname: "/post/abc", search: "", hash: "" } });

    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "secret-pass");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByTestId("where")).toHaveTextContent("/post/abc");
  });

  it("the demo login returns to the same place", async () => {
    mocks.post.mockResolvedValue({ data: { accessToken: "d", refreshToken: "r", user: { _id: "demo" } } });
    const user = userEvent.setup();
    renderAt("/login", { from: { pathname: "/post/abc", search: "", hash: "" } });
    await user.click(screen.getByRole("button", { name: "Try the demo" }));
    expect(await screen.findByTestId("where")).toHaveTextContent("/post/abc");
    expect(mocks.post).toHaveBeenCalledWith("/auth/demo");
  });

  it("shows the server's message when the password is wrong, and stays on the page", async () => {
    mocks.post.mockRejectedValue({ response: { status: 401, data: { message: "Invalid credentials" } } });
    const user = userEvent.setup();
    renderAt("/login");
    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "nope");
    await user.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid credentials");
    expect(screen.getByRole("button", { name: "Log in" })).not.toBeDisabled();
  });

  it("asks for missing fields without sending anything", async () => {
    const user = userEvent.setup();
    renderAt("/login");
    await user.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByText("Enter your email")).toBeInTheDocument();
    expect(screen.getByText("Enter your password")).toBeInTheDocument();
    expect(mocks.post).not.toHaveBeenCalled();
  });

  it("shows the 'Password updated' message passed from the reset page", () => {
    renderAt("/login", { notice: "Password updated. Log in with your new password." });
    expect(screen.getByRole("status")).toHaveTextContent("Password updated");
  });

  it("has no automated accessibility violations", async () => {
    const { container } = renderAt("/login");
    const results = await axe.run(container, AXE);
    expect(results.violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
  });
});

describe("sign up", () => {
  it("creates the account and sends the user to log in with a message", async () => {
    mocks.post.mockResolvedValue({ status: 201, data: {} });
    const user = userEvent.setup();
    renderAt("/register");
    await user.type(screen.getByLabelText("Name"), "Ada Lovelace");
    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "long-enough-1");
    await user.click(screen.getByRole("button", { name: "Sign up" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Account created");
    expect(mocks.post).toHaveBeenCalledWith("/auth/signup", { name: "Ada Lovelace", email: "ada@example.com", password: "long-enough-1" });
  });

  it("explains a duplicate email from the server", async () => {
    mocks.post.mockRejectedValue({ response: { status: 400, data: { message: "Email already in use" } } });
    const user = userEvent.setup();
    renderAt("/register");
    await user.type(screen.getByLabelText("Name"), "Ada");
    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "long-enough-1");
    await user.click(screen.getByRole("button", { name: "Sign up" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Email already in use");
  });

  it("rejects a short password before sending", async () => {
    const user = userEvent.setup();
    renderAt("/register");
    await user.type(screen.getByLabelText("Name"), "Ada");
    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "short");
    await user.click(screen.getByRole("button", { name: "Sign up" }));
    expect(await screen.findByText(/at least 8 characters/i, { selector: "[role=alert]" })).toBeInTheDocument();
    expect(mocks.post).not.toHaveBeenCalled();
  });
});

describe("forgot password", () => {
  it("validates the email, then shows the same neutral message for any address", async () => {
    mocks.post.mockResolvedValue({ data: { message: "If that email is registered, a reset link is on its way" } });
    const user = userEvent.setup();
    renderAt("/forgot-password");

    await user.type(screen.getByLabelText("Email"), "not-an-email");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));
    expect(await screen.findByText("Enter a valid email address")).toBeInTheDocument();
    expect(mocks.post).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText("Email"));
    await user.type(screen.getByLabelText("Email"), "nobody@example.com");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/if nobody@example.com is registered, a reset link is on its way/i);
    expect(mocks.post).toHaveBeenCalledWith("/auth/forgot-password", { email: "nobody@example.com" });
  });

  it("says email is temporarily unavailable when the server can't send it, and never claims it was sent", async () => {
    mocks.post.mockRejectedValue({ response: { status: 503, data: { code: "EMAIL_UNAVAILABLE", message: "x" } } });
    const user = userEvent.setup();
    renderAt("/forgot-password");
    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("temporarily unavailable");
    expect(screen.queryByRole("heading", { name: "Check your email" })).toBeNull();
  });

  it("links back to log in", () => {
    renderAt("/forgot-password");
    expect(screen.getByRole("link", { name: "Back to log in" })).toHaveAttribute("href", "/login");
  });
});

describe("reset password", () => {
  it("reads the token from the fragment, then removes it from the address", async () => {
    const { router } = renderAt(`/reset-password#token=${TOKEN}`);
    expect(await screen.findByRole("heading", { name: "Choose a new password" })).toBeInTheDocument();
    await waitFor(() => expect(router.state.location.hash).toBe(""));
  });

  it("changes the password and sends the user to log in with a confirmation", async () => {
    mocks.post.mockResolvedValue({ data: { message: "Password updated successfully" } });
    const user = userEvent.setup();
    renderAt(`/reset-password#token=${TOKEN}`);

    await user.type(screen.getByLabelText("New password"), "brand-new-pass");
    await user.type(screen.getByLabelText("Confirm new password"), "brand-new-pass");
    await user.click(screen.getByRole("button", { name: "Change password" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Password updated");
    expect(mocks.post).toHaveBeenCalledWith("/auth/reset-password", { token: TOKEN, newPassword: "brand-new-pass" });
  });

  it("does not send when the passwords differ", async () => {
    const user = userEvent.setup();
    renderAt(`/reset-password#token=${TOKEN}`);
    await user.type(screen.getByLabelText("New password"), "brand-new-pass");
    await user.type(screen.getByLabelText("Confirm new password"), "something-else");
    await user.click(screen.getByRole("button", { name: "Change password" }));
    expect(await screen.findByText("The passwords don't match")).toBeInTheDocument();
    expect(mocks.post).not.toHaveBeenCalled();
  });

  it("does not send a password shorter than 6 characters", async () => {
    const user = userEvent.setup();
    renderAt(`/reset-password#token=${TOKEN}`);
    await user.type(screen.getByLabelText("New password"), "12345");
    await user.type(screen.getByLabelText("Confirm new password"), "12345");
    await user.click(screen.getByRole("button", { name: "Change password" }));
    expect(await screen.findByText(/at least 6 characters/i, { selector: "[role=alert]" })).toBeInTheDocument();
    expect(mocks.post).not.toHaveBeenCalled();
  });

  it("shows an invalid-link page for a missing or malformed token, with a way to request a new one", () => {
    for (const path of ["/reset-password", "/reset-password#token=nope"]) {
      const { unmount } = renderAt(path);
      expect(screen.getByRole("heading", { name: "This link is no longer valid" })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Request a new link" })).toHaveAttribute("href", "/forgot-password");
      unmount();
    }
  });

  it("switches to the invalid-link page when the server says the link was used or expired", async () => {
    mocks.post.mockRejectedValue({ response: { status: 400, data: { code: "INVALID_RESET_TOKEN", message: "x" } } });
    const user = userEvent.setup();
    renderAt(`/reset-password#token=${TOKEN}`);
    await user.type(screen.getByLabelText("New password"), "brand-new-pass");
    await user.type(screen.getByLabelText("Confirm new password"), "brand-new-pass");
    await user.click(screen.getByRole("button", { name: "Change password" }));
    expect(await screen.findByRole("heading", { name: "This link is no longer valid" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Request a new link" })).toBeInTheDocument();
  });

  it("has no automated accessibility violations", async () => {
    const { container } = renderAt(`/reset-password#token=${TOKEN}`);
    await screen.findByRole("heading", { name: "Choose a new password" });
    const results = await axe.run(container, AXE);
    expect(results.violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
  });
});
