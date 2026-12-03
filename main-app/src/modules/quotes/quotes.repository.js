const createRepository = require("../../shared/repository/baseRepository");

module.exports = {
  requests: createRepository("QuoteRequest"),
  contacts: createRepository("QuoteRequestContact"),
  quotations: createRepository("InstallerQuotation"),
  equipment: createRepository("QuotationEquipmentItem"),
};
