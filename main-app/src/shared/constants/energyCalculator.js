// Controlled vocabularies for the energy calculator. Columns stay plain strings
// in the DB; these values are enforced in the service/validation layer (same
// no-Postgres-enum approach as installer verification).

const PROFILE_STATUS = {
  DRAFT: "draft",
  COMPLETED: "completed",
  ARCHIVED: "archived",
};
const PROFILE_STATUSES = Object.values(PROFILE_STATUS);

const PROPERTY_USE = {
  RESIDENTIAL: "residential",
  COMMERCIAL: "commercial",
};
const PROPERTY_USES = Object.values(PROPERTY_USE);

const BUILDING_POWER_PHASES = ["single_phase", "three_phase", "unknown"];

// Where an appliance load's power assumptions came from.
const ASSUMPTION_SOURCE = {
  CATALOG: "catalog", // copied from an appliance_variant
  CUSTOMER: "customer", // entered by the customer (custom appliance)
  ADMIN: "admin", // overridden by an admin
};
const ASSUMPTION_SOURCES = Object.values(ASSUMPTION_SOURCE);

// Calculator wizard steps.
const MIN_CALCULATOR_STEP = 1;
const MAX_CALCULATOR_STEP = 3;

// Usage-hours bounds for a selected appliance (per spec).
const MIN_HOURS_PER_DAY = 0.5;
const MAX_HOURS_PER_DAY = 24;

module.exports = {
  PROFILE_STATUS,
  PROFILE_STATUSES,
  PROPERTY_USE,
  PROPERTY_USES,
  BUILDING_POWER_PHASES,
  ASSUMPTION_SOURCE,
  ASSUMPTION_SOURCES,
  MIN_CALCULATOR_STEP,
  MAX_CALCULATOR_STEP,
  MIN_HOURS_PER_DAY,
  MAX_HOURS_PER_DAY,
};
