import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { StatePanel } from "./StatePanel.js";
import adminListingsSource from "../pages/AdminListingsPage.tsx?raw";
import adminUsersSource from "../pages/AdminUsersPage.tsx?raw";
import editListingSource from "../pages/EditListingPage.tsx?raw";
import hostListingsSource from "../pages/HostListingsPage.tsx?raw";
import hostUpcomingSource from "../pages/HostUpcomingPage.tsx?raw";
import myBookingsSource from "../pages/MyBookingsPage.tsx?raw";

// NH-146 (share-status-components): one shared error and not-found panel for the work screens.

describe("StatePanel", () => {
  it("is an alert with one h1 holding the children", () => {
    render(<StatePanel>Something broke</StatePanel>);
    const alert = screen.getByRole("alert");
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent("Something broke");
    expect(alert).toContainElement(headings[0] as HTMLElement);
    expect(headings[0]).toHaveClass("text-2xl", "font-bold", "text-danger");
  });

  it("has a solid danger edge and the danger tint", () => {
    render(<StatePanel>Something broke</StatePanel>);
    expect(screen.getByRole("alert")).toHaveClass(
      "rounded-card",
      "border-2",
      "border-solid",
      "border-danger",
      "bg-danger-bg",
    );
  });

  it("shows an aria-hidden filled tile with a pictogram", () => {
    render(<StatePanel>Something broke</StatePanel>);
    const tile = screen.getByRole("alert").firstElementChild as HTMLElement;
    expect(tile).toHaveAttribute("aria-hidden", "true");
    expect(tile).toHaveClass("h-12", "w-12", "border-danger", "bg-danger", "text-fg-inverse");
    expect(tile.querySelector("svg")).not.toBeNull();
  });
});

describe("StatePanel adoption", () => {
  it.each([
    ["AdminListingsPage", adminListingsSource],
    ["AdminUsersPage", adminUsersSource],
    ["EditListingPage", editListingSource],
    ["HostListingsPage", hostListingsSource],
    ["HostUpcomingPage", hostUpcomingSource],
    ["MyBookingsPage", myBookingsSource],
  ])("%s imports the shared StatePanel and defines no local one", (_name, source) => {
    expect(source).toMatch(
      /import\s*\{[^}]*\bStatePanel\b[^}]*\}\s*from\s*"\.\.\/components\/StatePanel(\.js)?"/,
    );
    expect(source).not.toMatch(/\b(function|const|let)\s+StatePanel\b/);
  });
});
