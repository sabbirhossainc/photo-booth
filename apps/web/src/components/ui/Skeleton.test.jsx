import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { FeedSkeleton, GridSkeleton, PostRowSkeleton, ProfileHeaderSkeleton, RepliesSkeleton } from "./Skeleton";

describe("Skeleton", () => {
  it("announces a busy region once, not every placeholder piece", () => {
    render(<FeedSkeleton count={3} />);
    expect(screen.getByRole("status", { name: "Loading posts" })).toHaveAttribute("aria-busy", "true");
    expect(screen.getAllByRole("status")).toHaveLength(1);
  });

  it("renders the requested number of rows and tiles", () => {
    const { container } = render(
      <>
        <FeedSkeleton count={2} />
        <GridSkeleton count={5} />
        <RepliesSkeleton count={4} />
        <ProfileHeaderSkeleton />
      </>
    );
    expect(container.querySelectorAll('[aria-label="Loading photos"] .skeleton')).toHaveLength(5);
    expect(screen.getByRole("status", { name: "Loading replies" })).toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Loading profile" })).toBeInTheDocument();
  });

  it("a post row skeleton is hidden from assistive tech on its own", () => {
    const { container } = render(<PostRowSkeleton />);
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
  });
});

describe("shimmer and reduced motion", () => {
  const css = readFileSync(resolve(process.cwd(), "src/index.css"), "utf8");

  it("animates skeletons by default", () => {
    expect(css).toMatch(/\.skeleton\s*{[^}]*animation:\s*shimmer/);
  });

  it("switches the shimmer off when the user prefers reduced motion", () => {
    const block = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(block).toMatch(/\.skeleton\s*{\s*animation:\s*none/);
  });
});
