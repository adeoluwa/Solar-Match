const Joi = require("joi");
const {
  PROPERTY_USES,
  PROPERTY_USE,
  BUILDING_POWER_PHASES,
  MIN_HOURS_PER_DAY,
  MAX_HOURS_PER_DAY,
} = require("../../shared/constants/energyCalculator");

const profileIdParam = {
  params: Joi.object({
    profileId: Joi.number().integer().positive().required(),
  }),
};

const loadIdParam = {
  params: Joi.object({
    loadId: Joi.number().integer().positive().required(),
  }),
};

const hoursPerDay = Joi.number()
  .min(MIN_HOURS_PER_DAY)
  .max(MAX_HOURS_PER_DAY)
  .messages({
    "number.min": `hoursPerDay must be at least ${MIN_HOURS_PER_DAY}`,
    "number.max": `hoursPerDay must be at most ${MAX_HOURS_PER_DAY}`,
  });

// One appliance in the step 2/3 batch. Catalog item: send applianceVariantId
// (name + wattage are snapshotted server-side, so those fields are stripped).
// Custom item: omit applianceVariantId and send nameSnapshot + ordered wattage.
const applianceLoadItem = Joi.object({
  applianceVariantId: Joi.number().integer().positive(),
  quantity: Joi.number().integer().min(1).required(),
  hoursPerDay: hoursPerDay.allow(null), // optional until calculation
  dutyCycle: Joi.number().greater(0).max(1).default(1),
  sortOrder: Joi.number().integer().min(0),
  variantLabelSnapshot: Joi.string().trim().max(150).allow("", null),
  assumptionVersion: Joi.string().trim().max(30).allow("", null),

  nameSnapshot: Joi.string().trim().max(150).when("applianceVariantId", {
    is: Joi.exist(),
    then: Joi.any().strip(),
    otherwise: Joi.required(),
  }),

  wattsMin: Joi.number().positive().when("applianceVariantId", {
    is: Joi.exist(),
    then: Joi.any().strip(),
    otherwise: Joi.required(),
  }),
  wattsTypical: Joi.number()
    .positive()
    .when("applianceVariantId", {
      is: Joi.exist(),
      then: Joi.any().strip(),
      otherwise: Joi.number().min(Joi.ref("wattsMin")).required(),
    }),
  wattsMax: Joi.number()
    .positive()
    .when("applianceVariantId", {
      is: Joi.exist(),
      then: Joi.any().strip(),
      otherwise: Joi.number().min(Joi.ref("wattsTypical")).required(),
    }),
});

module.exports = {
  profileIdParam,
  loadIdParam,

  createProfile: {
    body: Joi.object({
      name: Joi.string().trim().max(150).allow("", null),
    }),
  },

  // Step 1. Residential/commercial fields are mutually exclusive: the wrong-use
  // fields are stripped, enforcing "commercial-only fields null for residential"
  // and vice versa.
  upsertProperty: {
    params: profileIdParam.params,
    body: Joi.object({
      propertyUse: Joi.string()
        .valid(...PROPERTY_USES)
        .required(),

      residentialPropertyType: Joi.string().trim().max(50).when("propertyUse", {
        is: PROPERTY_USE.RESIDENTIAL,
        then: Joi.required(),
        otherwise: Joi.any().strip(),
      }),

      commercialFacilityType: Joi.string().trim().max(50).when("propertyUse", {
        is: PROPERTY_USE.COMMERCIAL,
        then: Joi.required(),
        otherwise: Joi.any().strip(),
      }),

      operatingScheduleCode: Joi.string().trim().max(50).when("propertyUse", {
        is: PROPERTY_USE.COMMERCIAL,
        then: Joi.required(),
        otherwise: Joi.any().strip(),
      }),

      countryCode: Joi.string().trim().uppercase().length(2).default("NG"),
      stateCode: Joi.string().trim().max(10).required(),
      cityArea: Joi.string().trim().max(150).required(),
      buildingPowerPhase: Joi.string().valid(...BUILDING_POWER_PHASES),
    }),
  },

  // Step 2/3. If applianceVariantId is given, the server snapshots the name and
  // wattage from the catalog, so those client fields are stripped. For a custom
  // appliance (no variant), name + wattage are required and must be ordered.
  addLoads: {
    params: profileIdParam.params,
    body: Joi.object({
      loads: Joi.array().min(1).max(100).items(applianceLoadItem).required(),
    }),
  },

  // Light edit: quantity / usage hours / ordering. To change wattage, remove and
  // re-add the appliance.
  updateLoad: {
    params: loadIdParam.params,
    body: Joi.object({
      quantity: Joi.number().integer().min(1),
      hoursPerDay: hoursPerDay.allow(null),
      sortOrder: Joi.number().integer().min(0),
    }).min(1),
  },
};
