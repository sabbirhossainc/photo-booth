import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import Logo from "./Logo";

describe("Logo", () => {
  it("is named for assistive tech when it stands alone", () => {
    render(<Logo />);
    expect(screen.getByRole("img", { name: "Photo Booth" })).toBeInTheDocument();
  });
  it("shows the wordmark as text and hides the redundant image name", () => {
    render(<Logo withWordmark />);
    expect(screen.getByText("Photo Booth")).toBeInTheDocument();
    expect(screen.queryByRole("img")).toBeNull();
  });
});
