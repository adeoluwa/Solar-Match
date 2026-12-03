// Sequelize `attributes` lists for the energy calculator.
module.exports = {
  idOnly: ["id"],

  profile: [
    "id",
    "customerId",
    "name",
    "status",
    "currentStep",
    "createdAt",
    "updatedAt",
  ],

  revision: [
    "id",
    "energyProfileId",
    "revisionNumber",
    "frozenAt",
    "createdAt",
    "updatedAt",
  ],

  propertyDetails: [
    "id",
    "profileRevisionId",
    "propertyUse",
    "residentialPropertyType",
    "commercialFacilityType",
    "countryCode",
    "stateCode",
    "cityArea",
    "operatingScheduleCode",
    "buildingPowerPhase",
  ],

  load: [
    "id",
    "profileRevisionId",
    "applianceVariantId",
    "nameSnapshot",
    "variantLabelSnapshot",
    "quantity",
    "hoursPerDay",
    "wattsMin",
    "wattsTypical",
    "wattsMax",
    "dutyCycle",
    "assumptionSource",
    "assumptionVersion",
    "sortOrder",
    "createdAt",
  ],

  calculation: [
    "id",
    "profileRevisionId",
    "calculationVersion",
    "dailyWhMin",
    "dailyWhTypical",
    "dailyWhMax",
    "assumptions",
    "calculatedAt",
  ],

  calculationItem: [
    "id",
    "calculationId",
    "applianceLoadId",
    "dailyWhMin",
    "dailyWhTypical",
    "dailyWhMax",
  ],

  catalog: ["id", "code", "name", "description", "sortOrder"],

  variant: [
    "id",
    "applianceId",
    "code",
    "label",
    "wattsMin",
    "wattsTypical",
    "wattsMax",
    "defaultDutyCycle",
    "assumptionVersion",
  ],
};
