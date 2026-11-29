import { t } from "@nomadhome/shared";
import type { BookingWithListing } from "../api/bookings.js";

function statusLabel(status: BookingWithListing["status"]): string {
  switch (status) {
    case "PENDING_PAYMENT":
      return t("booking.dashboard.status_pending");
    case "CONFIRMED":
      return t("booking.dashboard.status_confirmed");
    case "CANCELLED":
      return t("booking.dashboard.status_cancelled");
    case "COMPLETED":
      return t("booking.dashboard.status_completed");
  }
}

const TAG_SHAPE: Record<BookingWithListing["status"], string> = {
  PENDING_PAYMENT: "border-dashed border-border text-fg",
  CONFIRMED: "border-solid border-border text-fg",
  CANCELLED: "border-solid border-border-muted text-fg-muted line-through",
  COMPLETED: "border-solid border-border text-fg",
};

/** Status as shape plus text: dashed (tentative), solid, struck through (gone), solid with a marker (done). */
export function BookingStatusTag({ status }: { status: BookingWithListing["status"] }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-sm border-2 bg-surface-raised px-2 py-1 text-xs font-bold ${TAG_SHAPE[status]}`}
    >
      {status === "COMPLETED" && <span aria-hidden="true" className="h-2 w-2 shrink-0 bg-ink" />}
      {statusLabel(status)}
    </span>
  );
}
