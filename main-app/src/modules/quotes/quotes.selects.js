// Sequelize `attributes` lists for quote requests and quotations.
module.exports = {
  idOnly: ["id"],

  // Full request (customer's own view).
  request: [
    "id",
    "referenceNumber",
    "customerId",
    "profileRevisionId",
    "calculationId",
    "preferredTimelineCode",
    "siteNotes",
    "status",
    "consentVersion",
    "consentedAt",
    "submittedAt",
    "createdAt",
  ],

  // Marketplace view for installers: no customerId, no contact, no siteNotes
  // (free text can hold phone numbers or addresses).
  marketplaceRequest: [
    "id",
    "referenceNumber",
    "profileRevisionId",
    "calculationId",
    "preferredTimelineCode",
    "status",
    "submittedAt",
  ],

  quotation: [
    "id",
    "quoteRequestId",
    "installerId",
    "status",
    "systemArchitecture",
    "currency",
    "equipmentSubtotalMinor",
    "installationSubtotalMinor",
    "installationTimeline",
    "warrantySummary",
    "customerNotes",
    "submittedAt",
    "createdAt",
  ],

  equipment: [
    "id",
    "quotationId",
    "category",
    "brand",
    "model",
    "description",
    "quantity",
    "specifications",
    "sortOrder",
  ],
};
