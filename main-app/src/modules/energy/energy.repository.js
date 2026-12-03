const createRepository = require("../../shared/repository/baseRepository");

module.exports = {
  profiles: createRepository("EnergyProfile"),
  revisions: createRepository("EnergyProfileRevision"),
  propertyDetails: createRepository("PropertyDetails"),
  loads: createRepository("ApplianceLoad"),
  calculations: createRepository("EnergyCalculation"),
  calculationItems: createRepository("EnergyCalculationItem"),
  catalog: createRepository("ApplianceCatalog"),
  variants: createRepository("ApplianceVariant"),
};
