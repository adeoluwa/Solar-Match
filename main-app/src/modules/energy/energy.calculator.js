// Pure energy-demand math. No DB, no I/O — easy to unit test.
//
//   Appliance daily Wh = quantity × watts × hoursPerDay × dutyCycle
//   Total daily Wh     = Σ appliance daily Wh
//   Total daily kWh    = total Wh ÷ 1000   (derived by callers, never stored)
//
// The formula is applied separately to the min / typical / max wattage to give
// an estimated range (not a statistical interval). If a wattage already reflects
// average consumption, pass dutyCycle = 1 so consumption isn't reduced twice.

const CALCULATION_VERSION = "v1";

// Round to 4 dp to match DECIMAL(18,4) and avoid binary-float noise.
const round4 = (n) => Math.round((n + Number.EPSILON) * 1e4) / 1e4;

const dailyWh = (quantity, watts, hoursPerDay, dutyCycle) =>
  quantity * watts * hoursPerDay * dutyCycle;

// Per-load breakdown across the min/typical/max wattage range. DECIMAL columns
// come back from Sequelize as strings, so coerce with Number().
function breakdownForLoad(load) {
  const quantity = Number(load.quantity);
  const hours = Number(load.hoursPerDay);
  const duty = Number(load.dutyCycle);

  return {
    applianceLoadId: load.id,
    dailyWhMin: round4(dailyWh(quantity, Number(load.wattsMin), hours, duty)),
    dailyWhTypical: round4(
      dailyWh(quantity, Number(load.wattsTypical), hours, duty),
    ),
    dailyWhMax: round4(dailyWh(quantity, Number(load.wattsMax), hours, duty)),
  };
}

// Breakdown rows + summed totals for a set of loads.
function calculate(loads) {
  const items = loads.map(breakdownForLoad);

  const totals = items.reduce(
    (acc, it) => ({
      dailyWhMin: acc.dailyWhMin + it.dailyWhMin,
      dailyWhTypical: acc.dailyWhTypical + it.dailyWhTypical,
      dailyWhMax: acc.dailyWhMax + it.dailyWhMax,
    }),
    { dailyWhMin: 0, dailyWhTypical: 0, dailyWhMax: 0 },
  );

  return {
    items,
    totals: {
      dailyWhMin: round4(totals.dailyWhMin),
      dailyWhTypical: round4(totals.dailyWhTypical),
      dailyWhMax: round4(totals.dailyWhMax),
    },
  };
}

module.exports = { CALCULATION_VERSION, calculate, breakdownForLoad };
