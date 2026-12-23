import { prisma, type PrismaNamespace } from "@nomadhome/db";

export class AdminRepository {
  disableUser(userId: string, adminId: string) {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    return prisma.$transaction(async (tx) => {
      // Atomic gate: only the transaction that flips disabledAt from null continues.
      // Concurrent callers block on the row lock, re-check the predicate and get count 0.
      const { count } = await tx.user.updateMany({
        where: { id: userId, disabledAt: null },
        data: { disabledAt: new Date() },
      });
      if (count === 0) {
        // Already disabled (return as stored, no side effects) or missing (null).
        return tx.user.findUnique({ where: { id: userId } });
      }

      await tx.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });

      await tx.authAuditEvent.create({
        data: { userId, event: "user_disabled", ipAddress: "system", metadata: { adminId } },
      });

      await tx.listing.updateMany({
        where: { hostId: userId, status: { in: ["PUBLISHED", "DRAFT"] } },
        data: { status: "DISABLED", disabledAt: new Date() },
      });

      const upcomingHostBookings = await tx.booking.findMany({
        where: { hostId: userId, status: "CONFIRMED", checkIn: { gte: today } },
        select: { id: true },
      });
      const upcomingGuestBookings = await tx.booking.findMany({
        where: { guestId: userId, status: "CONFIRMED", checkIn: { gte: today } },
        select: { id: true },
      });

      await this.flagBookings(
        tx,
        upcomingHostBookings.map((b) => b.id),
        "HOST_DISABLED",
        adminId,
      );
      await this.flagBookings(
        tx,
        upcomingGuestBookings.map((b) => b.id),
        "GUEST_DISABLED",
        adminId,
      );

      return tx.user.findUniqueOrThrow({ where: { id: userId } });
    });
  }

  // Skips bookings that already carry a flag with the same reason (re-disable after re-enable).
  private async flagBookings(
    tx: PrismaNamespace.TransactionClient,
    bookingIds: string[],
    reason: "HOST_DISABLED" | "GUEST_DISABLED",
    adminId: string,
  ) {
    if (bookingIds.length === 0) return;
    const existing = await tx.bookingFlag.findMany({
      where: { bookingId: { in: bookingIds }, reason },
      select: { bookingId: true },
    });
    const flagged = new Set(existing.map((f) => f.bookingId));
    const data = bookingIds
      .filter((id) => !flagged.has(id))
      .map((bookingId) => ({ bookingId, reason, adminId }));
    if (data.length > 0) await tx.bookingFlag.createMany({ data });
  }

  enableUser(userId: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { disabledAt: null },
    });
  }

  disableListing(listingId: string) {
    return prisma.listing.update({
      where: { id: listingId },
      data: { status: "DISABLED", disabledAt: new Date() },
    });
  }

  enableListing(listingId: string) {
    return prisma.listing.update({
      where: { id: listingId },
      data: { status: "DRAFT", disabledAt: null },
    });
  }

  listUsers(page: number, limit: number) {
    return prisma.$transaction(async (tx) => {
      const [data, total] = await Promise.all([
        tx.user.findMany({
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * limit,
          take: limit,
          select: { id: true, email: true, roles: true, disabledAt: true, createdAt: true },
        }),
        tx.user.count(),
      ]);
      return { data, total };
    });
  }

  listListings(page: number, limit: number) {
    return prisma.$transaction(async (tx) => {
      const [data, total] = await Promise.all([
        tx.listing.findMany({
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * limit,
          take: limit,
          select: {
            id: true,
            title: true,
            type: true,
            city: true,
            status: true,
            createdAt: true,
            host: { select: { email: true } },
          },
        }),
        tx.listing.count(),
      ]);
      return { data, total };
    });
  }
}
