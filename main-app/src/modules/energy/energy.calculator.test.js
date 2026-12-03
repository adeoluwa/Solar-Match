const { calculate, breakdownForLoad } = require("./energy.calculator");

// DECIMAL columns arrive from Sequelize as strings, so the calculator is fed
// string wattage/hours/dutyCycle here on purpose.
const load = (over = {}) => ({
  id: 1,
  quantity: "1",
  hoursPerDay: "5",
  wattsMin: "60",
  wattsTypical: "90",
  wattsMax: "120",
  dutyCycle: "1",
  ...over,
});

describe("energy.calculator", () => {
  it("computes daily Wh = quantity × watts × hours × dutyCycle for one load", () => {
    const b = breakdownForLoad(load());
    // 1 × 90 × 5 × 1 = 450 (typical)
    expect(b.dailyWhMin).toBe(300);
    expect(b.dailyWhTypical).toBe(450);
    expect(b.dailyWhMax).toBe(600);
    expect(b.applianceLoadId).toBe(1);
  });

  it("applies quantity and duty cycle", () => {
    const b = breakdownForLoad(
      load({ quantity: "3", hoursPerDay: "4", dutyCycle: "0.5" }),
    );
    // typical: 3 × 90 × 4 × 0.5 = 540
    expect(b.dailyWhTypical).toBe(540);
  });

  it("sums the breakdown into totals", () => {
    const { items, totals } = calculate([
      load({ id: 1 }),
      load({ id: 2, quantity: "2", wattsTypical: "100", hoursPerDay: "2" }),
    ]);

    expect(items).toHaveLength(2);
    // typical: 450 + (2 × 100 × 2 × 1 = 400) = 850
    expect(totals.dailyWhTypical).toBe(850);
  });

  it("rounds to 4 decimal places", () => {
    const b = breakdownForLoad(
      load({
        quantity: "1",
        wattsTypical: "33.333",
        hoursPerDay: "1",
        dutyCycle: "1",
      }),
    );
    expect(b.dailyWhTypical).toBe(33.333);
  });
});
