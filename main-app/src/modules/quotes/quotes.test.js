const request = require("supertest");

// Avoid Redis (the queue opens a connection when routes load).
jest.mock("../../shared/queue/emailQueue", () => ({
  sendWelcomeEmail: jest.fn(),
  sendPasswordResetEmail: jest.fn(),
  sendInstallerVerificationEmail: jest.fn(),
  sendOrderConfirmationEmail: jest.fn(),
}));

// Replace the DB layer: a transaction just runs its callback with a dummy tx,
// so the real service logic runs with no Postgres.
jest.mock("../../shared/models", () => ({
  sequelize: { transaction: async (fn) => fn({}) },
}));

// The quotes service's data access — all stubbed.
jest.mock("./quotes.repository", () => ({
  requests: {
    findOne: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
  },
  contacts: { findOne: jest.fn(), create: jest.fn() },
  quotations: {
    findOne: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
  },
  equipment: { findMany: jest.fn(), create: jest.fn() },
}));

// Drives the requireVerifiedInstaller gate.
jest.mock("../installers/installers.repository", () => ({
  profiles: { findOne: jest.fn() },
  documents: {},
  reviews: {},
}));

const app = require("../../app");
const quotesRepo = require("./quotes.repository");
const installersRepo = require("../installers/installers.repository");
const { signAccessToken } = require("../../shared/utils/tokens");

const customerToken = `Bearer ${signAccessToken({
  id: 10,
  email: "ada@example.com",
  role: "customer",
})}`;
const installerToken = `Bearer ${signAccessToken({
  id: 20,
  email: "biz@example.com",
  role: "installer",
})}`;

const verifiedProfile = { id: 1, userId: 20, verificationStatus: "verified" };

describe("verified-installer gate on /quotes/marketplace", () => {
  it("rejects a request with no token (401)", async () => {
    const res = await request(app).get("/api/v1/quotes/marketplace");
    expect(res.status).toBe(401);
  });

  it("rejects a customer (403)", async () => {
    const res = await request(app)
      .get("/api/v1/quotes/marketplace")
      .set("Authorization", customerToken);
    expect(res.status).toBe(403);
    expect(installersRepo.profiles.findOne).not.toHaveBeenCalled();
  });

  it("rejects an installer who isn't verified (403)", async () => {
    installersRepo.profiles.findOne.mockResolvedValue({
      ...verifiedProfile,
      verificationStatus: "inReview",
    });

    const res = await request(app)
      .get("/api/v1/quotes/marketplace")
      .set("Authorization", installerToken);

    expect(res.status).toBe(403);
    expect(quotesRepo.requests.findMany).not.toHaveBeenCalled();
  });

  it("lets a verified installer browse open requests (200)", async () => {
    installersRepo.profiles.findOne.mockResolvedValue(verifiedProfile);
    quotesRepo.requests.findMany.mockResolvedValue([
      { id: 3, referenceNumber: "QR-ABC", status: "open" },
    ]);

    const res = await request(app)
      .get("/api/v1/quotes/marketplace")
      .set("Authorization", installerToken);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    // Marketplace must not leak customer identity.
    expect(res.body.data[0].customerId).toBeUndefined();
  });
});

describe("contact is hidden until acceptance", () => {
  beforeEach(() => {
    installersRepo.profiles.findOne.mockResolvedValue(verifiedProfile);
  });

  it("403 when the installer's quotation is not accepted", async () => {
    quotesRepo.quotations.findOne.mockResolvedValue({
      id: 5,
      installerId: 20,
      quoteRequestId: 3,
      status: "submitted",
    });

    const res = await request(app)
      .get("/api/v1/quotes/quotations/5/contact")
      .set("Authorization", installerToken);

    expect(res.status).toBe(403);
    expect(quotesRepo.contacts.findOne).not.toHaveBeenCalled();
  });

  it("403 when the quotation isn't the caller's", async () => {
    quotesRepo.quotations.findOne.mockResolvedValue({
      id: 5,
      installerId: 999,
      quoteRequestId: 3,
      status: "accepted",
    });

    const res = await request(app)
      .get("/api/v1/quotes/quotations/5/contact")
      .set("Authorization", installerToken);

    expect(res.status).toBe(403);
  });

  it("returns the phone once accepted", async () => {
    quotesRepo.quotations.findOne.mockResolvedValue({
      id: 5,
      installerId: 20,
      quoteRequestId: 3,
      status: "accepted",
    });
    quotesRepo.contacts.findOne.mockResolvedValue({
      whatsappPhone: "+2348012345678",
    });

    const res = await request(app)
      .get("/api/v1/quotes/quotations/5/contact")
      .set("Authorization", installerToken);

    expect(res.status).toBe(200);
    expect(res.body.data.whatsappPhone).toBe("+2348012345678");
  });
});

describe("accepting a quotation", () => {
  it("accepts one, rejects the rest, and closes the request", async () => {
    quotesRepo.quotations.findOne.mockResolvedValue({
      id: 5,
      quoteRequestId: 3,
      installerId: 20,
      status: "submitted",
    });
    quotesRepo.requests.findOne.mockResolvedValue({
      id: 3,
      customerId: 10,
      status: "open",
    });
    quotesRepo.quotations.update.mockResolvedValue({
      id: 5,
      quoteRequestId: 3,
      installerId: 20,
      status: "accepted",
      equipmentSubtotalMinor: "450000000",
      installationSubtotalMinor: "120000000",
    });
    quotesRepo.quotations.updateMany.mockResolvedValue([1]);
    quotesRepo.requests.update.mockResolvedValue({ id: 3 });

    const res = await request(app)
      .post("/api/v1/quotes/quotations/5/accept")
      .set("Authorization", customerToken);

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("accepted");
    // derived total = 450000000 + 120000000
    expect(res.body.data.totalMinor).toBe("570000000");
    // the other submitted quotations on this request are rejected
    expect(quotesRepo.quotations.updateMany).toHaveBeenCalledTimes(1);
    const rejectArgs = quotesRepo.quotations.updateMany.mock.calls[0][0];
    expect(rejectArgs.data).toEqual({ status: "rejected" });
    // and the request is marked accepted
    expect(quotesRepo.requests.update).toHaveBeenCalledTimes(1);
    expect(quotesRepo.requests.update.mock.calls[0][0].data).toEqual({
      status: "accepted",
    });
  });

  it("409 when the request is no longer open", async () => {
    quotesRepo.quotations.findOne.mockResolvedValue({
      id: 5,
      quoteRequestId: 3,
      installerId: 20,
      status: "submitted",
    });
    quotesRepo.requests.findOne.mockResolvedValue({
      id: 3,
      customerId: 10,
      status: "accepted",
    });

    const res = await request(app)
      .post("/api/v1/quotes/quotations/5/accept")
      .set("Authorization", customerToken);

    expect(res.status).toBe(409);
  });

  it("403 when the request isn't the caller's", async () => {
    quotesRepo.quotations.findOne.mockResolvedValue({
      id: 5,
      quoteRequestId: 3,
      installerId: 20,
      status: "submitted",
    });
    quotesRepo.requests.findOne.mockResolvedValue({
      id: 3,
      customerId: 999,
      status: "open",
    });

    const res = await request(app)
      .post("/api/v1/quotes/quotations/5/accept")
      .set("Authorization", customerToken);

    expect(res.status).toBe(403);
  });
});
