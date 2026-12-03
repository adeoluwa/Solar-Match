const request = require("supertest");

jest.mock("../../shared/queue/emailQueue", () => ({
  sendWelcomeEmail: jest.fn(),
  sendPasswordResetEmail: jest.fn(),
  sendInstallerVerificationEmail: jest.fn(),
  sendOrderConfirmationEmail: jest.fn(),
}));

// A transaction just runs its callback with a dummy tx — no Postgres.
jest.mock("../../shared/models", () => ({
  sequelize: { transaction: async (fn) => fn({}) },
}));

// Stub the data layer so the real service + calculator run against it.
jest.mock("./energy.repository", () => ({
  profiles: { findOne: jest.fn(), update: jest.fn() },
  revisions: { findMany: jest.fn() },
  propertyDetails: { findOne: jest.fn() },
  loads: { findMany: jest.fn(), bulkCreate: jest.fn() },
  calculations: { findMany: jest.fn(), create: jest.fn() },
  calculationItems: { bulkCreate: jest.fn() },
  catalog: { findMany: jest.fn() },
  variants: { findOne: jest.fn(), findMany: jest.fn() },
}));

const app = require("../../app");
const repo = require("./energy.repository");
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

const LOADS_URL = "/api/v1/energy/profiles/1/loads";
const CALC_URL = "/api/v1/energy/profiles/1/calculate";

// Owner profile + an open (unfrozen) revision. Reset per test (clearMocks only
// clears calls, so implementations are re-applied here).
beforeEach(() => {
  repo.profiles.findOne.mockResolvedValue({
    id: 1,
    customerId: 10,
    status: "draft",
    currentStep: 1,
  });
  repo.revisions.findMany.mockResolvedValue([
    { id: 5, energyProfileId: 1, revisionNumber: 1, frozenAt: null },
  ]);
  repo.calculations.findMany.mockResolvedValue([]); // nothing to invalidate
  repo.loads.findMany.mockResolvedValue([]); // no appliances added yet
  repo.profiles.update.mockResolvedValue({ id: 1 });
});

describe("POST /energy/profiles/:id/loads — batch add", () => {
  it("adds multiple custom appliances in one request", async () => {
    let next = 100;
    repo.loads.bulkCreate.mockImplementation(({ rows }) =>
      Promise.resolve(rows.map((data) => ({ id: next++, ...data }))),
    );

    const res = await request(app)
      .post(LOADS_URL)
      .set("Authorization", customerToken)
      .send({
        loads: [
          {
            quantity: 2,
            hoursPerDay: 5,
            nameSnapshot: "Ceiling fan",
            wattsMin: 40,
            wattsTypical: 60,
            wattsMax: 75,
          },
          {
            quantity: 1,
            hoursPerDay: 8,
            nameSnapshot: "Refrigerator",
            wattsMin: 100,
            wattsTypical: 150,
            wattsMax: 200,
          },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.data).toHaveLength(2);
    expect(repo.loads.bulkCreate).toHaveBeenCalledTimes(1);
    // custom appliances are tagged as customer-sourced, order preserved
    expect(res.body.data[0].nameSnapshot).toBe("Ceiling fan");
    expect(res.body.data[0].assumptionSource).toBe("customer");
    expect(res.body.data[0].sortOrder).toBe(0);
    expect(res.body.data[1].sortOrder).toBe(1);
  });

  it("rejects an unordered custom wattage (400)", async () => {
    const res = await request(app)
      .post(LOADS_URL)
      .set("Authorization", customerToken)
      .send({
        loads: [
          {
            quantity: 1,
            nameSnapshot: "Bad",
            wattsMin: 100,
            wattsTypical: 60,
            wattsMax: 75,
          },
        ],
      });

    expect(res.status).toBe(400); // wattsTypical must be >= wattsMin
    expect(repo.loads.bulkCreate).not.toHaveBeenCalled();
  });

  it("401 without a token", async () => {
    const res = await request(app)
      .post(LOADS_URL)
      .send({
        loads: [
          {
            quantity: 1,
            nameSnapshot: "X",
            wattsMin: 1,
            wattsTypical: 2,
            wattsMax: 3,
          },
        ],
      });
    expect(res.status).toBe(401);
  });

  it("403 for a non-customer role", async () => {
    const res = await request(app)
      .post(LOADS_URL)
      .set("Authorization", installerToken)
      .send({
        loads: [
          {
            quantity: 1,
            nameSnapshot: "X",
            wattsMin: 1,
            wattsTypical: 2,
            wattsMax: 3,
          },
        ],
      });
    expect(res.status).toBe(403);
  });

  it("403 when the profile isn't the caller's", async () => {
    repo.profiles.findOne.mockResolvedValue({
      id: 1,
      customerId: 999,
      status: "draft",
      currentStep: 1,
    });
    const res = await request(app)
      .post(LOADS_URL)
      .set("Authorization", customerToken)
      .send({
        loads: [
          {
            quantity: 1,
            nameSnapshot: "X",
            wattsMin: 1,
            wattsTypical: 2,
            wattsMax: 3,
          },
        ],
      });
    expect(res.status).toBe(403);
  });
});

describe("POST /energy/profiles/:id/calculate", () => {
  it("computes totals and the per-appliance breakdown", async () => {
    repo.propertyDetails.findOne.mockResolvedValue({ id: 1 });
    // DECIMAL columns come back as strings.
    repo.loads.findMany.mockResolvedValue([
      {
        id: 1,
        nameSnapshot: "Ceiling fan",
        quantity: "2",
        hoursPerDay: "5",
        wattsMin: "40",
        wattsTypical: "60",
        wattsMax: "75",
        dutyCycle: "1",
      },
    ]);
    repo.calculations.create.mockImplementation(({ data }) =>
      Promise.resolve({ id: 99, ...data }),
    );
    repo.calculationItems.bulkCreate.mockImplementation(({ rows }) =>
      Promise.resolve(rows.map((data, i) => ({ id: i + 1, ...data }))),
    );

    const res = await request(app)
      .post(CALC_URL)
      .set("Authorization", customerToken);

    expect(res.status).toBe(201);
    // typical: 2 × 60 × 5 × 1 = 600; min 400; max 750
    expect(res.body.data.dailyWhTypical).toBe(600);
    expect(res.body.data.dailyWhMin).toBe(400);
    expect(res.body.data.dailyWhMax).toBe(750);
    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.items[0].applianceLoadId).toBe(1);
    expect(res.body.data.items[0].dailyWhTypical).toBe(600);
  });

  it("400 when property details are missing", async () => {
    repo.propertyDetails.findOne.mockResolvedValue(null);
    const res = await request(app)
      .post(CALC_URL)
      .set("Authorization", customerToken);
    expect(res.status).toBe(400);
    expect(repo.loads.findMany).not.toHaveBeenCalled();
  });

  it("400 when there are no appliances", async () => {
    repo.propertyDetails.findOne.mockResolvedValue({ id: 1 });
    repo.loads.findMany.mockResolvedValue([]);
    const res = await request(app)
      .post(CALC_URL)
      .set("Authorization", customerToken);
    expect(res.status).toBe(400);
  });

  it("400 when an appliance is missing hoursPerDay", async () => {
    repo.propertyDetails.findOne.mockResolvedValue({ id: 1 });
    repo.loads.findMany.mockResolvedValue([
      {
        id: 1,
        nameSnapshot: "Ceiling fan",
        quantity: "2",
        hoursPerDay: null,
        wattsMin: "40",
        wattsTypical: "60",
        wattsMax: "75",
        dutyCycle: "1",
      },
    ]);
    const res = await request(app)
      .post(CALC_URL)
      .set("Authorization", customerToken);
    expect(res.status).toBe(400);
    expect(repo.calculations.create).not.toHaveBeenCalled();
  });
});
