import { describe, it, expect, beforeEach } from "vitest";
import bcrypt from "bcryptjs";
import request from "supertest";
import { prisma, resetDatabase } from "@nomadhome/db";
import { createApp } from "./app.js";

const hasDatabase = Boolean(process.env.DATABASE_URL);
const app = createApp();

async function createUser(email: string, roles: string[] = ["guest"]) {
  return prisma.user.create({
    data: {
      email,
      passwordHash: await bcrypt.hash("pass1234567", 12),
      emailVerifiedAt: new Date(),
      roles,
    },
  });
}

async function tokenFor(email: string) {
  const res = await request(app).post("/auth/login").send({ email, password: "pass1234567" });
  return (res.body as { accessToken: string }).accessToken;
}

async function createListing(hostId: string, status: "PUBLISHED" | "DRAFT" = "PUBLISHED") {
  return prisma.listing.create({
    data: {
      hostId,
      title: "Test Listing",
      description: "Nice.",
      type: "PROPERTY",
      city: "Lisbon",
      country: "PT",
      addressLine: "Rua A 1",
      capacity: 2,
      nightlyRateCents: 10000,
      currency: "USD",
      status,
    },
  });
}

async function createConfirmedBooking(
  guestId: string,
  hostId: string,
  listingId: string,
  checkIn: Date,
) {
  return prisma.booking.create({
    data: {
      listingId,
      guestId,
      hostId,
      checkIn,
      checkOut: new Date(checkIn.getTime() + 3 * 86400000),
      nights: 3,
      nightlyRateCents: 10000,
      subtotalCents: 30000,
      guestServiceFeeBps: 1500,
      guestServiceFeeCents: 4500,
      hostCommissionBps: 300,
      hostCommissionCents: 900,
      currency: "USD",
      totalChargedCents: 34500,
      payoutCents: 29100,
      status: "CONFIRMED",
      confirmedAt: new Date(),
    },
  });
}

describe.skipIf(!hasDatabase)("PATCH /admin/users/:id/disable", () => {
  beforeEach(() => resetDatabase());

  it("disables the user, hides listings, and flags upcoming bookings (200)", async () => {
    const admin = await createUser("admin@test.com", ["admin"]);
    const host = await createUser("host@test.com", ["guest", "host"]);
    const guest = await createUser("guest@test.com");
    const adminToken = await tokenFor("admin@test.com");

    const listing = await createListing(host.id);
    const future = new Date();
    future.setDate(future.getDate() + 5);

    // host booking (guest books host's listing — host is affected as host)
    const hostBooking = await createConfirmedBooking(guest.id, host.id, listing.id, future);
    // guest booking (host books another listing as guest)
    const otherListing = await createListing(admin.id);
    const guestBooking = await createConfirmedBooking(host.id, admin.id, otherListing.id, future);

    const res = await request(app)
      .patch(`/admin/users/${host.id}/disable`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.disabledAt).not.toBeNull();

    const updatedListing = await prisma.listing.findUnique({ where: { id: listing.id } });
    expect(updatedListing!.status).toBe("DISABLED");

    const flags = await prisma.bookingFlag.findMany({ orderBy: { reason: "asc" } });
    const reasons = flags.map((f) => f.reason);
    expect(reasons).toContain("GUEST_DISABLED");
    expect(reasons).toContain("HOST_DISABLED");

    const hostFlag = flags.find((f) => f.reason === "HOST_DISABLED");
    expect(hostFlag!.bookingId).toBe(hostBooking.id);
    const guestFlag = flags.find((f) => f.reason === "GUEST_DISABLED");
    expect(guestFlag!.bookingId).toBe(guestBooking.id);
  });

  it("does not flag past confirmed bookings", async () => {
    await createUser("admin@test.com", ["admin"]);
    const host = await createUser("host@test.com", ["guest", "host"]);
    const guest = await createUser("guest@test.com");
    const adminToken = await tokenFor("admin@test.com");

    const listing = await createListing(host.id);
    const past = new Date();
    past.setDate(past.getDate() - 5);
    await createConfirmedBooking(guest.id, host.id, listing.id, past);

    await request(app)
      .patch(`/admin/users/${host.id}/disable`)
      .set("Authorization", `Bearer ${adminToken}`);

    const flags = await prisma.bookingFlag.count();
    expect(flags).toBe(0);
  });

  it("returns 403 for a non-admin user", async () => {
    const host = await createUser("host@test.com", ["guest", "host"]);
    await createUser("guest@test.com");
    const guestToken = await tokenFor("guest@test.com");

    const res = await request(app)
      .patch(`/admin/users/${host.id}/disable`)
      .set("Authorization", `Bearer ${guestToken}`);

    expect(res.status).toBe(403);
  });
});

describe.skipIf(!hasDatabase)("PATCH /admin/users/:id/enable", () => {
  beforeEach(() => resetDatabase());

  it("clears disabledAt on the user (200)", async () => {
    await createUser("admin@test.com", ["admin"]);
    const target = await createUser("target@test.com");
    const adminToken = await tokenFor("admin@test.com");

    await prisma.user.update({ where: { id: target.id }, data: { disabledAt: new Date() } });

    const res = await request(app)
      .patch(`/admin/users/${target.id}/enable`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.disabledAt).toBeNull();
  });

  it("returns 403 for a non-admin", async () => {
    const target = await createUser("target@test.com");
    await createUser("other@test.com");
    const otherToken = await tokenFor("other@test.com");

    const res = await request(app)
      .patch(`/admin/users/${target.id}/enable`)
      .set("Authorization", `Bearer ${otherToken}`);

    expect(res.status).toBe(403);
  });
});

describe.skipIf(!hasDatabase)("PATCH /admin/listings/:id/disable", () => {
  beforeEach(() => resetDatabase());

  it("sets listing status to DISABLED (200)", async () => {
    await createUser("admin@test.com", ["admin"]);
    const host = await createUser("host@test.com", ["guest", "host"]);
    const adminToken = await tokenFor("admin@test.com");
    const listing = await createListing(host.id);

    const res = await request(app)
      .patch(`/admin/listings/${listing.id}/disable`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("DISABLED");
    expect(res.body.disabledAt).not.toBeNull();
  });

  it("returns 403 for a non-admin", async () => {
    const host = await createUser("host@test.com", ["guest", "host"]);
    await createUser("guest@test.com");
    const guestToken = await tokenFor("guest@test.com");
    const listing = await createListing(host.id);

    const res = await request(app)
      .patch(`/admin/listings/${listing.id}/disable`)
      .set("Authorization", `Bearer ${guestToken}`);

    expect(res.status).toBe(403);
  });
});

describe.skipIf(!hasDatabase)("PATCH /admin/listings/:id/enable", () => {
  beforeEach(() => resetDatabase());

  it("sets listing status to DRAFT (200)", async () => {
    await createUser("admin@test.com", ["admin"]);
    const host = await createUser("host@test.com", ["guest", "host"]);
    const adminToken = await tokenFor("admin@test.com");
    const listing = await createListing(host.id, "DRAFT");
    await prisma.listing.update({
      where: { id: listing.id },
      data: { status: "DISABLED", disabledAt: new Date() },
    });

    const res = await request(app)
      .patch(`/admin/listings/${listing.id}/enable`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("DRAFT");
    expect(res.body.disabledAt).toBeNull();
  });

  it("returns 403 for a non-admin", async () => {
    const host = await createUser("host@test.com", ["guest", "host"]);
    await createUser("guest@test.com");
    const guestToken = await tokenFor("guest@test.com");
    const listing = await createListing(host.id);

    const res = await request(app)
      .patch(`/admin/listings/${listing.id}/enable`)
      .set("Authorization", `Bearer ${guestToken}`);

    expect(res.status).toBe(403);
  });
});

describe.skipIf(!hasDatabase)("PATCH /admin/users/:id/disable idempotency", () => {
  beforeEach(() => resetDatabase());

  async function seed() {
    const admin = await createUser("admin@test.com", ["admin"]);
    const host = await createUser("host@test.com", ["guest", "host"]);
    const guest = await createUser("guest@test.com");
    const adminToken = await tokenFor("admin@test.com");
    const listing = await createListing(host.id);
    const future = new Date();
    future.setDate(future.getDate() + 5);
    const hostBooking = await createConfirmedBooking(guest.id, host.id, listing.id, future);
    const otherListing = await createListing(admin.id);
    const guestBooking = await createConfirmedBooking(host.id, admin.id, otherListing.id, future);
    return { admin, host, adminToken, listing, hostBooking, guestBooking };
  }

  const disable = (id: string, token: string) =>
    request(app).patch(`/admin/users/${id}/disable`).set("Authorization", `Bearer ${token}`);
  const enable = (id: string, token: string) =>
    request(app).patch(`/admin/users/${id}/enable`).set("Authorization", `Bearer ${token}`);

  async function expectSingleFlagPerBookingAndReason(
    hostBookingId: string,
    guestBookingId: string,
  ) {
    expect(
      await prisma.bookingFlag.count({
        where: { bookingId: hostBookingId, reason: "HOST_DISABLED" },
      }),
    ).toBe(1);
    expect(
      await prisma.bookingFlag.count({
        where: { bookingId: guestBookingId, reason: "GUEST_DISABLED" },
      }),
    ).toBe(1);
    expect(await prisma.bookingFlag.count()).toBe(2);
  }

  it("disabling twice returns 200 both times and creates no extra audit event or flags", async () => {
    const { host, adminToken, hostBooking, guestBooking } = await seed();

    const first = await disable(host.id, adminToken);
    const second = await disable(host.id, adminToken);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(second.body.disabledAt).toBe(first.body.disabledAt);
    const stored = await prisma.user.findUniqueOrThrow({ where: { id: host.id } });
    expect(stored.disabledAt!.toISOString()).toBe(first.body.disabledAt);
    expect(
      await prisma.authAuditEvent.count({ where: { userId: host.id, event: "user_disabled" } }),
    ).toBe(1);
    await expectSingleFlagPerBookingAndReason(hostBooking.id, guestBooking.id);
  });

  it("disable, enable, disable again records two audit events and still one flag per booking and reason", async () => {
    const { host, adminToken, hostBooking, guestBooking } = await seed();

    const first = await disable(host.id, adminToken);
    const enabled = await enable(host.id, adminToken);
    const third = await disable(host.id, adminToken);

    expect(first.status).toBe(200);
    expect(enabled.status).toBe(200);
    expect(third.status).toBe(200);
    expect(new Date(third.body.disabledAt).getTime()).toBeGreaterThan(
      new Date(first.body.disabledAt).getTime(),
    );
    expect(
      await prisma.authAuditEvent.count({ where: { userId: host.id, event: "user_disabled" } }),
    ).toBe(2);
    await expectSingleFlagPerBookingAndReason(hostBooking.id, guestBooking.id);
  });

  it("concurrent disables all return 200 and produce one audit event and one flag per booking and reason", async () => {
    const { host, adminToken, hostBooking, guestBooking } = await seed();

    const results = await Promise.all(
      Array.from({ length: 5 }, () => disable(host.id, adminToken)),
    );

    expect(results.map((r) => r.status)).toEqual([200, 200, 200, 200, 200]);
    expect(new Set(results.map((r) => r.body.disabledAt as string)).size).toBe(1);
    expect(
      await prisma.authAuditEvent.count({ where: { userId: host.id, event: "user_disabled" } }),
    ).toBe(1);
    await expectSingleFlagPerBookingAndReason(hostBooking.id, guestBooking.id);
  });

  it("a second disable leaves re-published listings and active refresh tokens untouched", async () => {
    const { host, adminToken, listing } = await seed();

    await disable(host.id, adminToken);
    await prisma.listing.update({
      where: { id: listing.id },
      data: { status: "PUBLISHED", disabledAt: null },
    });
    const token = await prisma.refreshToken.create({
      data: {
        userId: host.id,
        tokenHash: "hash-after-first-disable",
        expiresAt: new Date(Date.now() + 86400000),
      },
    });

    const second = await disable(host.id, adminToken);

    expect(second.status).toBe(200);
    const listingAfter = await prisma.listing.findUniqueOrThrow({ where: { id: listing.id } });
    expect(listingAfter.status).toBe("PUBLISHED");
    expect(listingAfter.disabledAt).toBeNull();
    const tokenAfter = await prisma.refreshToken.findUniqueOrThrow({ where: { id: token.id } });
    expect(tokenAfter.revokedAt).toBeNull();
  });

  it("returns 404 USER_NOT_FOUND for an unknown user and writes no audit event", async () => {
    await createUser("admin@test.com", ["admin"]);
    const adminToken = await tokenFor("admin@test.com");

    const res = await disable("00000000-0000-4000-8000-000000000000", adminToken);

    expect(res.status).toBe(404);
    expect(res.body.error).toBe("USER_NOT_FOUND");
    expect(await prisma.authAuditEvent.count({ where: { event: "user_disabled" } })).toBe(0);
  });
});
