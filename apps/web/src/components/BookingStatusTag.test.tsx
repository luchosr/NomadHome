import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { t } from "@nomadhome/shared";
import { BookingStatusTag } from "./BookingStatusTag.js";
import hostUpcomingSource from "../pages/HostUpcomingPage.tsx?raw";
import myBookingsSource from "../pages/MyBookingsPage.tsx?raw";

// NH-146 (share-status-components): booking status as shape plus text, shared by both booking screens.

const CASES = [
  ["PENDING_PAYMENT", "booking.dashboard.status_pending", "border-dashed border-border text-fg"],
  ["CONFIRMED", "booking.dashboard.status_confirmed", "border-solid border-border text-fg"],
  [
    "CANCELLED",
    "booking.dashboard.status_cancelled",
    "border-solid border-border-muted text-fg-muted line-through",
  ],
  ["COMPLETED", "booking.dashboard.status_completed", "border-solid border-border text-fg"],
] as const;

describe("BookingStatusTag", () => {
  it.each(CASES)("%s shows its label and shape, with no pill", (status, labelKey, shape) => {
    render(<BookingStatusTag status={status} />);
    const tag = screen.getByText(t(labelKey));
    expect(tag).toHaveTextContent(t(labelKey));
    expect(tag).toHaveClass("rounded-sm", "border-2", "bg-surface-raised", ...shape.split(" "));
    expect(tag).not.toHaveClass("rounded-pill");
    expect(tag).not.toHaveClass("rounded-full");
  });

  it.each(CASES)("%s has a marker only when completed", (status, labelKey) => {
    render(<BookingStatusTag status={status} />);
    const marker = screen.getByText(t(labelKey)).querySelector('[aria-hidden="true"]');
    if (status === "COMPLETED") {
      expect(marker).toHaveClass("h-2", "w-2", "bg-ink");
    } else {
      expect(marker).toBeNull();
    }
  });
});

describe("BookingStatusTag adoption", () => {
  it.each([
    ["HostUpcomingPage", hostUpcomingSource],
    ["MyBookingsPage", myBookingsSource],
  ])("%s imports BookingStatusTag and defines no local tag", (_name, source) => {
    expect(source).toMatch(
      /import\s*\{[^}]*\bBookingStatusTag\b[^}]*\}\s*from\s*"\.\.\/components\/BookingStatusTag(\.js)?"/,
    );
    expect(source).not.toMatch(/\b(function|const|let)\s+(StatusTag|TAG_SHAPE|statusLabel)\b/);
  });
});
