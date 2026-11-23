import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import ToastProvider from "./ToastProvider";
import { useToast } from "../../hooks/useToast";

// Exit animations keep a node in the DOM until they finish, and fake timers never
// finish them. Animation is not what is under test, so render plain elements.
vi.mock("motion/react", async () => {
  const React = await import("react");
  const strip = ({ layout, initial, animate, exit, transition, ...rest }) => rest; // eslint-disable-line no-unused-vars
  return {
    AnimatePresence: ({ children }) => React.createElement(React.Fragment, null, children),
    m: { div: ({ children, ...props }) => React.createElement("div", strip(props), children) },
  };
});

let toast;
const Grab = () => {
  toast = useToast();
  return null;
};

beforeEach(() => {
  vi.useFakeTimers();
  render(
    <ToastProvider>
      <Grab />
    </ToastProvider>
  );
});

afterEach(() => {
  vi.useRealTimers();
});

const fire = (fn) => act(() => fn());

describe("ToastProvider", () => {
  it("stacks different messages instead of replacing one with another", () => {
    fire(() => {
      toast.error("Could not delete the comment");
      toast.error("Could not like the post");
    });
    expect(screen.getByText("Could not delete the comment")).toBeInTheDocument();
    expect(screen.getByText("Could not like the post")).toBeInTheDocument();
  });

  it("shows the same event once, however many places raise it", () => {
    fire(() => {
      toast.error("Can't reach the server");
      toast.error("Can't reach the server");
      toast.error("Can't reach the server");
    });
    expect(screen.getAllByText("Can't reach the server")).toHaveLength(1);
  });

  it("closes a success toast after about 3 seconds", () => {
    fire(() => toast.success("Link copied"));
    expect(screen.getByText("Link copied")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(3100));
    expect(screen.queryByText("Link copied")).toBeNull();
  });

  it("keeps an error longer than a success", () => {
    fire(() => {
      toast.success("Saved");
      toast.error("Could not save");
    });
    act(() => vi.advanceTimersByTime(3100));
    expect(screen.queryByText("Saved")).toBeNull();
    expect(screen.getByText("Could not save")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(3100));
    expect(screen.queryByText("Could not save")).toBeNull();
  });

  it("restarts the timer when the same message is raised again", () => {
    fire(() => toast.success("Link copied"));
    act(() => vi.advanceTimersByTime(2500));
    fire(() => toast.success("Link copied"));
    act(() => vi.advanceTimersByTime(2500));
    expect(screen.getByText("Link copied")).toBeInTheDocument();
  });

  it("can be dismissed by hand and announces errors as alerts", () => {
    fire(() => toast.error("Something failed"));
    expect(screen.getByRole("alert")).toHaveTextContent("Something failed");
    act(() => screen.getByLabelText("Dismiss message").click());
    expect(screen.queryByText("Something failed")).toBeNull();
  });

  it("ignores empty messages", () => {
    fire(() => toast.error(""));
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
