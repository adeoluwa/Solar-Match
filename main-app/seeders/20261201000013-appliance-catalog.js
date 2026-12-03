"use strict";

// Seeds the appliance catalog + variants used by the energy calculator's picker.
//
// IMPORTANT: the wattage and duty-cycle figures below are DRAFT examples for
// development (tagged assumption_version "v1-draft"). Replace them with
// product-validated values before production. Duty cycle < 1 is used for
// appliances whose compressor/thermostat cycles (fridge, AC) so a 24h runtime
// isn't counted as 24h of full draw; rated-power appliances use 1.
const ASSUMPTION_VERSION = "v1-draft";

const APPLIANCES = [
  {
    code: "lighting",
    name: "Lighting",
    sortOrder: 10,
    variants: [
      {
        code: "led_bulb",
        label: "LED bulb",
        wattsMin: 5,
        wattsTypical: 9,
        wattsMax: 15,
      },
      {
        code: "fluorescent_tube",
        label: "Fluorescent tube",
        wattsMin: 18,
        wattsTypical: 36,
        wattsMax: 40,
      },
    ],
  },
  {
    code: "ceiling_fan",
    name: "Ceiling fan",
    sortOrder: 20,
    variants: [
      {
        code: "standard",
        label: "Standard ceiling fan",
        wattsMin: 40,
        wattsTypical: 60,
        wattsMax: 75,
      },
    ],
  },
  {
    code: "standing_fan",
    name: "Standing / rechargeable fan",
    sortOrder: 30,
    variants: [
      {
        code: "standard",
        label: "Standing fan",
        wattsMin: 25,
        wattsTypical: 45,
        wattsMax: 70,
      },
    ],
  },
  {
    code: "television",
    name: "Television",
    sortOrder: 40,
    variants: [
      {
        code: "led_32",
        label: 'LED TV 32"',
        wattsMin: 30,
        wattsTypical: 45,
        wattsMax: 60,
      },
      {
        code: "led_43_55",
        label: 'LED TV 43–55"',
        wattsMin: 60,
        wattsTypical: 90,
        wattsMax: 120,
      },
    ],
  },
  {
    code: "decoder",
    name: "TV decoder (DStv / GOtv)",
    sortOrder: 50,
    variants: [
      {
        code: "standard",
        label: "Decoder / set-top box",
        wattsMin: 10,
        wattsTypical: 15,
        wattsMax: 25,
      },
    ],
  },
  {
    code: "refrigerator",
    name: "Refrigerator / Freezer",
    sortOrder: 60,
    variants: [
      {
        code: "single_door",
        label: "Single-door fridge",
        wattsMin: 80,
        wattsTypical: 120,
        wattsMax: 150,
        dutyCycle: 0.4,
      },
      {
        code: "double_door",
        label: "Double-door fridge / freezer",
        wattsMin: 150,
        wattsTypical: 200,
        wattsMax: 300,
        dutyCycle: 0.4,
      },
    ],
  },
  {
    code: "air_conditioner",
    name: "Air conditioner",
    sortOrder: 70,
    variants: [
      {
        code: "ac_1hp",
        label: "1 HP AC",
        wattsMin: 700,
        wattsTypical: 900,
        wattsMax: 1100,
        dutyCycle: 0.6,
      },
      {
        code: "ac_1_5hp",
        label: "1.5 HP AC",
        wattsMin: 1000,
        wattsTypical: 1200,
        wattsMax: 1500,
        dutyCycle: 0.6,
      },
    ],
  },
  {
    code: "water_pump",
    name: "Water pump",
    sortOrder: 80,
    variants: [
      {
        code: "pump_1hp",
        label: "1 HP water pump",
        wattsMin: 600,
        wattsTypical: 750,
        wattsMax: 900,
      },
    ],
  },
  {
    code: "washing_machine",
    name: "Washing machine",
    sortOrder: 90,
    variants: [
      {
        code: "automatic",
        label: "Automatic washing machine",
        wattsMin: 350,
        wattsTypical: 500,
        wattsMax: 700,
      },
    ],
  },
  {
    code: "microwave",
    name: "Microwave oven",
    sortOrder: 100,
    variants: [
      {
        code: "standard",
        label: "Microwave oven",
        wattsMin: 700,
        wattsTypical: 1000,
        wattsMax: 1200,
      },
    ],
  },
  {
    code: "electric_iron",
    name: "Electric iron",
    sortOrder: 110,
    variants: [
      {
        code: "dry_iron",
        label: "Dry / box iron",
        wattsMin: 800,
        wattsTypical: 1000,
        wattsMax: 1200,
      },
    ],
  },
  {
    code: "blender",
    name: "Blender",
    sortOrder: 120,
    variants: [
      {
        code: "standard",
        label: "Blender",
        wattsMin: 300,
        wattsTypical: 400,
        wattsMax: 600,
      },
    ],
  },
  {
    code: "laptop",
    name: "Laptop",
    sortOrder: 130,
    variants: [
      {
        code: "standard",
        label: "Laptop",
        wattsMin: 45,
        wattsTypical: 65,
        wattsMax: 100,
      },
    ],
  },
  {
    code: "phone_charger",
    name: "Phone charger",
    sortOrder: 140,
    variants: [
      {
        code: "fast_charger",
        label: "Phone fast charger",
        wattsMin: 10,
        wattsTypical: 20,
        wattsMax: 45,
      },
    ],
  },
];

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    // Insert only catalog rows that don't already exist (idempotent re-run).
    const [existing] = await queryInterface.sequelize.query(
      "SELECT code FROM appliance_catalog",
    );
    const existingCodes = new Set(existing.map((a) => a.code));

    const newAppliances = APPLIANCES.filter((a) => !existingCodes.has(a.code));
    if (newAppliances.length) {
      await queryInterface.bulkInsert(
        "appliance_catalog",
        newAppliances.map((a) => ({
          code: a.code,
          name: a.name,
          description: null,
          isActive: true,
          sortOrder: a.sortOrder,
          createdAt: now,
          updatedAt: now,
        })),
      );
    }

    // Map code -> id now that every appliance exists.
    const [rows] = await queryInterface.sequelize.query(
      "SELECT id, code FROM appliance_catalog",
    );
    const idByCode = new Map(rows.map((r) => [r.code, r.id]));

    // Skip variants that already exist (by appliance + variant code).
    const [existingVariants] = await queryInterface.sequelize.query(
      'SELECT "applianceId", code FROM appliance_variants',
    );
    const seen = new Set(
      existingVariants.map((v) => `${v.applianceId}:${v.code}`),
    );

    const variantRows = [];
    for (const appliance of APPLIANCES) {
      const applianceId = idByCode.get(appliance.code);
      for (const v of appliance.variants) {
        if (seen.has(`${applianceId}:${v.code}`)) continue;
        variantRows.push({
          applianceId,
          code: v.code,
          label: v.label,
          wattsMin: v.wattsMin,
          wattsTypical: v.wattsTypical,
          wattsMax: v.wattsMax,
          defaultDutyCycle: v.dutyCycle ?? 1,
          assumptionVersion: ASSUMPTION_VERSION,
          isActive: true,
          createdAt: now,
          updatedAt: now,
        });
      }
    }
    if (variantRows.length) {
      await queryInterface.bulkInsert("appliance_variants", variantRows);
    }
  },

  async down(queryInterface) {
    // Variants cascade when their catalog row is removed (FK ON DELETE CASCADE).
    await queryInterface.bulkDelete("appliance_catalog", {
      code: APPLIANCES.map((a) => a.code),
    });
  },
};
