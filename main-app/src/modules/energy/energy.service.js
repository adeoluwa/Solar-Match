const { sequelize } = require("../../shared/models");
const repo = require("./energy.repository");
const selects = require("./energy.selects");
const calculator = require("./energy.calculator");
const AppError = require("../../shared/utils/AppError");
const {
  PROFILE_STATUS,
  PROPERTY_USE,
  ASSUMPTION_SOURCE,
} = require("../../shared/constants/energyCalculator");

// --- ownership / revision helpers ---

async function getOwnedProfile(customerId, profileId) {
  const profile = await repo.profiles.findOne({
    where: { id: profileId },
    attributes: selects.profile,
  });
  if (!profile) throw new AppError("Energy profile not found", 404);
  if (profile.customerId !== customerId) {
    throw new AppError("You can only access your own energy profiles", 403);
  }
  return profile;
}

async function getCurrentRevision(profileId, tx) {
  const [revision] = await repo.revisions.findMany(
    {
      where: { energyProfileId: profileId },
      attributes: selects.revision,
      order: [["revisionNumber", "DESC"]],
      limit: 1,
    },
    tx,
  );
  // Every profile is created with revision 1, so this should always exist.
  if (!revision) throw new AppError("Profile has no revision", 500);
  return revision;
}

function assertEditable(revision) {
  if (revision.frozenAt) {
    throw new AppError(
      "This revision is frozen and can no longer be edited",
      409,
    );
  }
}

async function getOwnedLoad(customerId, loadId) {
  const load = await repo.loads.findOne({
    where: { id: loadId },
    attributes: selects.load,
  });
  if (!load) throw new AppError("Appliance load not found", 404);

  const revision = await repo.revisions.findOne({
    where: { id: load.profileRevisionId },
    attributes: selects.revision,
  });
  if (!revision) throw new AppError("Appliance load not found", 404);
  const profile = await repo.profiles.findOne({
    where: { id: revision.energyProfileId },
    attributes: selects.profile,
  });
  if (!profile || profile.customerId !== customerId) {
    throw new AppError("You can only access your own energy profiles", 403);
  }
  return { load, revision, profile };
}

// Any input change invalidates stored results so a stale calculation is never
// shown. Items are removed first (then the calculations) within the caller's tx.
async function invalidateCalculations(revisionId, tx) {
  const calcs = await repo.calculations.findMany(
    { where: { profileRevisionId: revisionId }, attributes: ["id"] },
    tx,
  );
  if (!calcs.length) return;
  const ids = calcs.map((c) => c.id);
  await repo.calculationItems.deleteMany({ where: { calculationId: ids } }, tx);
  await repo.calculations.deleteMany({ where: { id: ids } }, tx);
}

// Editing an input makes the saved result stale. A completed profile goes back
// to draft, so it never shows as complete while it has no result.
function reopenIfCompleted(profileId, tx) {
  return repo.profiles.update(
    {
      where: { id: profileId, status: PROFILE_STATUS.COMPLETED },
      data: { status: PROFILE_STATUS.DRAFT },
      attributes: ["id"],
    },
    tx,
  );
}

// --- profiles ---

async function createProfile(customerId, { name }) {
  return sequelize.transaction(async (tx) => {
    const profile = await repo.profiles.create(
      { data: { customerId, name: name || null }, attributes: selects.profile },
      tx,
    );
    const revision = await repo.revisions.create(
      {
        data: { energyProfileId: profile.id, revisionNumber: 1 },
        attributes: selects.revision,
      },
      tx,
    );
    return { ...profile, currentRevision: revision };
  });
}

function listProfiles(customerId) {
  return repo.profiles.findMany({
    where: { customerId },
    attributes: selects.profile,
    order: [["updatedAt", "DESC"]],
  });
}

async function getLatestCalculation(revisionId) {
  const [calc] = await repo.calculations.findMany({
    where: { profileRevisionId: revisionId },
    attributes: selects.calculation,
    order: [
      ["calculatedAt", "DESC"],
      ["id", "DESC"],
    ],
    limit: 1,
  });
  if (!calc) return null;

  const items = await repo.calculationItems.findMany({
    where: { calculationId: calc.id },
    attributes: selects.calculationItem,
    order: [["id", "ASC"]],
  });
  return { ...calc, items };
}

async function getProfile(customerId, profileId) {
  const profile = await getOwnedProfile(customerId, profileId);
  const revision = await getCurrentRevision(profile.id);

  const [propertyDetails, loads, calculation] = await Promise.all([
    repo.propertyDetails.findOne({
      where: { profileRevisionId: revision.id },
      attributes: selects.propertyDetails,
    }),
    repo.loads.findMany({
      where: { profileRevisionId: revision.id },
      attributes: selects.load,
      order: [
        ["sortOrder", "ASC"],
        ["id", "ASC"],
      ],
    }),
    getLatestCalculation(revision.id),
  ]);

  return {
    ...profile,
    currentRevision: {
      ...revision,
      propertyDetails: propertyDetails || null,
      loads,
    },
    calculation,
  };
}

// --- step 1: property details ---

// Keep only the fields that belong to the chosen property use. Switching from
// residential to commercial (or back) clears the other side's columns, so one
// row never holds both.
function keepFieldsForUse(data) {
  if (data.propertyUse === PROPERTY_USE.RESIDENTIAL) {
    return {
      ...data,
      commercialFacilityType: null,
      operatingScheduleCode: null,
    };
  }
  return { ...data, residentialPropertyType: null };
}

async function upsertPropertyDetails(customerId, profileId, data) {
  const profile = await getOwnedProfile(customerId, profileId);
  const revision = await getCurrentRevision(profile.id);
  assertEditable(revision);
  const values = keepFieldsForUse(data);

  return sequelize.transaction(async (tx) => {
    const existing = await repo.propertyDetails.findOne(
      { where: { profileRevisionId: revision.id }, attributes: ["id"] },
      tx,
    );

    const details = existing
      ? await repo.propertyDetails.update(
          {
            where: { id: existing.id },
            data: values,
            attributes: selects.propertyDetails,
          },
          tx,
        )
      : await repo.propertyDetails.create(
          {
            data: { ...values, profileRevisionId: revision.id },
            attributes: selects.propertyDetails,
          },
          tx,
        );

    await invalidateCalculations(revision.id, tx);
    await reopenIfCompleted(profile.id, tx);
    await repo.profiles.update(
      {
        where: { id: profile.id },
        data: { currentStep: Math.max(profile.currentStep, 2) },
        attributes: ["id"],
      },
      tx,
    );
    return details;
  });
}

// --- step 2/3: appliance loads ---

async function buildLoadData(revisionId, data) {
  // Catalog appliance: snapshot name + wattage from the variant (never trust
  // client-supplied wattage for a catalog item).
  if (data.applianceVariantId) {
    const variant = await repo.variants.findOne({
      where: { id: data.applianceVariantId, isActive: true },
      attributes: selects.variant,
    });
    if (!variant) {
      throw new AppError("Appliance variant not found or inactive", 404);
    }
    const appliance = await repo.catalog.findOne({
      where: { id: variant.applianceId },
      attributes: ["name"],
    });

    return {
      profileRevisionId: revisionId,
      applianceVariantId: variant.id,
      nameSnapshot: appliance?.name ?? "Appliance",
      variantLabelSnapshot: variant.label,
      quantity: data.quantity,
      hoursPerDay: data.hoursPerDay ?? null,
      wattsMin: variant.wattsMin,
      wattsTypical: variant.wattsTypical,
      wattsMax: variant.wattsMax,
      dutyCycle: variant.defaultDutyCycle,
      assumptionSource: ASSUMPTION_SOURCE.CATALOG,
      assumptionVersion: variant.assumptionVersion,
      sortOrder: data.sortOrder ?? 0,
    };
  }

  // Custom appliance: the customer supplied the name + wattage.
  return {
    profileRevisionId: revisionId,
    applianceVariantId: null,
    nameSnapshot: data.nameSnapshot,
    variantLabelSnapshot: data.variantLabelSnapshot || null,
    quantity: data.quantity,
    hoursPerDay: data.hoursPerDay ?? null,
    wattsMin: data.wattsMin,
    wattsTypical: data.wattsTypical,
    wattsMax: data.wattsMax,
    dutyCycle: data.dutyCycle ?? 1,
    assumptionSource: ASSUMPTION_SOURCE.CUSTOMER,
    assumptionVersion: data.assumptionVersion || null,
    sortOrder: data.sortOrder ?? 0,
  };
}

// Add one or more appliances in a single call. `items` is an array of load
// inputs (catalog or custom). Inserts them, invalidates stale calculations, and
// bumps the step — all in one transaction.
async function addLoads(customerId, profileId, items) {
  const profile = await getOwnedProfile(customerId, profileId);
  const revision = await getCurrentRevision(profile.id);
  assertEditable(revision);

  return sequelize.transaction(async (tx) => {
    // New rows go after the ones already on this revision, so a second batch
    // appends instead of interleaving with the first.
    const [last] = await repo.loads.findMany(
      {
        where: { profileRevisionId: revision.id },
        attributes: ["sortOrder"],
        order: [["sortOrder", "DESC"]],
        limit: 1,
      },
      tx,
    );
    const firstSortOrder = last ? Number(last.sortOrder) + 1 : 0;

    // Catalog items read their variant, so every row is built first, then all
    // rows go in with one INSERT.
    const rows = [];
    for (const [index, item] of items.entries()) {
      rows.push(
        await buildLoadData(revision.id, {
          ...item,
          sortOrder: item.sortOrder ?? firstSortOrder + index,
        }),
      );
    }

    const created = await repo.loads.bulkCreate(
      { rows, attributes: selects.load },
      tx,
    );
    await invalidateCalculations(revision.id, tx);
    await reopenIfCompleted(profile.id, tx);
    await repo.profiles.update(
      {
        where: { id: profile.id },
        data: { currentStep: Math.max(profile.currentStep, 2) },
        attributes: ["id"],
      },
      tx,
    );
    return created;
  });
}

async function updateLoad(customerId, loadId, data) {
  const { load, revision, profile } = await getOwnedLoad(customerId, loadId);
  assertEditable(revision);

  return sequelize.transaction(async (tx) => {
    const updated = await repo.loads.update(
      { where: { id: load.id }, data, attributes: selects.load },
      tx,
    );
    await invalidateCalculations(revision.id, tx);
    await reopenIfCompleted(profile.id, tx);
    return updated;
  });
}

async function deleteLoad(customerId, loadId) {
  const { load, revision, profile } = await getOwnedLoad(customerId, loadId);
  assertEditable(revision);

  await sequelize.transaction(async (tx) => {
    // Drop any calculation referencing this load first (the FK is NO ACTION).
    await invalidateCalculations(revision.id, tx);
    await repo.loads.delete({ where: { id: load.id } }, tx);
    await reopenIfCompleted(profile.id, tx);
  });
}

// --- step 4/5: calculate ---

async function calculate(customerId, profileId) {
  const profile = await getOwnedProfile(customerId, profileId);

  return sequelize.transaction(async (tx) => {
    // Read the revision, property details and loads inside the transaction, so
    // the loads we calculate from are the same rows the results are saved
    // against. A load deleted in the meantime can't slip in between.
    const revision = await getCurrentRevision(profile.id, tx);
    assertEditable(revision);

    const property = await repo.propertyDetails.findOne(
      { where: { profileRevisionId: revision.id }, attributes: ["id"] },
      tx,
    );
    if (!property)
      throw new AppError("Add property details before calculating", 400);

    const loads = await repo.loads.findMany(
      {
        where: { profileRevisionId: revision.id },
        attributes: selects.load,
        order: [
          ["sortOrder", "ASC"],
          ["id", "ASC"],
        ],
      },
      tx,
    );
    if (!loads.length) {
      throw new AppError("Add at least one appliance before calculating", 400);
    }

    const missingHours = loads.filter(
      (l) => l.hoursPerDay === null || l.hoursPerDay === undefined,
    );
    if (missingHours.length) {
      throw new AppError(
        "Set daily usage hours for every appliance before calculating",
        400,
        missingHours.map((l) => ({
          fields: `load:${l.id}`,
          message: `${l.nameSnapshot} is missing hoursPerDay`,
          in: "loads",
        })),
      );
    }

    const { items, totals } = calculator.calculate(loads);

    await invalidateCalculations(revision.id, tx);

    const calc = await repo.calculations.create(
      {
        data: {
          profileRevisionId: revision.id,
          calculationVersion: calculator.CALCULATION_VERSION,
          dailyWhMin: totals.dailyWhMin,
          dailyWhTypical: totals.dailyWhTypical,
          dailyWhMax: totals.dailyWhMax,
          assumptions: {},
        },
        attributes: selects.calculation,
      },
      tx,
    );

    const savedItems = await repo.calculationItems.bulkCreate(
      {
        rows: items.map((item) => ({ ...item, calculationId: calc.id })),
        attributes: selects.calculationItem,
      },
      tx,
    );

    await repo.profiles.update(
      {
        where: { id: profile.id },
        data: { status: PROFILE_STATUS.COMPLETED, currentStep: 3 },
        attributes: ["id"],
      },
      tx,
    );

    return { ...calc, items: savedItems };
  });
}

// --- catalog (for the appliance picker) ---

async function listAppliances() {
  const [catalog, variants] = await Promise.all([
    repo.catalog.findMany({
      where: { isActive: true },
      attributes: selects.catalog,
      order: [
        ["sortOrder", "ASC"],
        ["name", "ASC"],
      ],
    }),
    repo.variants.findMany({
      where: { isActive: true },
      attributes: selects.variant,
      order: [["label", "ASC"]],
    }),
  ]);

  const byAppliance = new Map();
  for (const variant of variants) {
    const list = byAppliance.get(variant.applianceId) ?? [];
    list.push(variant);
    byAppliance.set(variant.applianceId, list);
  }

  return catalog.map((appliance) => ({
    ...appliance,
    variants: byAppliance.get(appliance.id) ?? [],
  }));
}

module.exports = {
  createProfile,
  listProfiles,
  getProfile,
  upsertPropertyDetails,
  addLoads,
  updateLoad,
  deleteLoad,
  calculate,
  listAppliances,
};
