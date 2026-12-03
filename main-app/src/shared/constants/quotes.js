// Controlled vocabularies for quote requests and installer quotations. Columns
// stay plain strings; values are enforced in the app layer (no Postgres enums).

// A customer's request lifecycle.
const QUOTE_REQUEST_STATUS = {
  OPEN: "open", // visible to verified installers, accepting quotations
  ACCEPTED: "accepted", // customer accepted a quotation
  CANCELLED: "cancelled", // customer withdrew the request
  CLOSED: "closed", // no longer active
};
const QUOTE_REQUEST_STATUSES = Object.values(QUOTE_REQUEST_STATUS);

// An installer's quotation lifecycle.
const QUOTATION_STATUS = {
  DRAFT: "draft",
  SUBMITTED: "submitted",
  ACCEPTED: "accepted",
  REJECTED: "rejected",
  WITHDRAWN: "withdrawn",
};
const QUOTATION_STATUSES = Object.values(QUOTATION_STATUS);

// Equipment line-item categories (explicit in the spec).
const EQUIPMENT_CATEGORIES = [
  "inverter",
  "battery",
  "solar_panel",
  "balance_of_system",
];

// Proposed system shapes. Placeholder set — confirm the final list with product.
const SYSTEM_ARCHITECTURES = [
  "solar_only",
  "hybrid_solar_battery",
  "battery_backup",
  "grid_tied_no_battery",
];

// Customer's preferred installation timeline. Placeholder set — confirm with product.
const PREFERRED_TIMELINES = [
  "within_one_month",
  "one_to_three_months",
  "three_to_six_months",
  "flexible",
];

const DEFAULT_CURRENCY = "NGN";

module.exports = {
  QUOTE_REQUEST_STATUS,
  QUOTE_REQUEST_STATUSES,
  QUOTATION_STATUS,
  QUOTATION_STATUSES,
  EQUIPMENT_CATEGORIES,
  SYSTEM_ARCHITECTURES,
  PREFERRED_TIMELINES,
  DEFAULT_CURRENCY,
};
