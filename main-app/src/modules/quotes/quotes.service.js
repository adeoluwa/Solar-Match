const crypto = require("crypto");
const { Op } = require("sequelize");
const { sequelize } = require("../../shared/models");
const repo = require("./quotes.repository");
const selects = require("./quotes.selects");
const energyRepo = require("../energy/energy.repository");
const energySelects = require("../energy/energy.selects");
const AppError = require("../../shared/utils/AppError");
const {
  QUOTE_REQUEST_STATUS,
  QUOTATION_STATUS,
  DEFAULT_CURRENCY,
} = require("../../shared/constants/quotes");

// --- helpers ---

function generateReference() {
  return `QR-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
}

// Normalize a validated Nigerian number to E.164 (+234…).
function normalizePhone(input) {
  const value = String(input).trim();
  if (value.startsWith("+234")) return value;
  if (value.startsWith("234")) return `+${value}`;
  if (value.startsWith("0")) return `+234${value.slice(1)}`;
  return value;
}

// Total price is derived from the two subtotals, never stored. Use BigInt so
// large kobo amounts don't lose precision.
function withTotal(quotation) {
  const total =
    BigInt(quotation.equipmentSubtotalMinor) +
    BigInt(quotation.installationSubtotalMinor);
  return { ...quotation, totalMinor: total.toString() };
}

// The frozen inputs a quotation is based on: property + appliances + the
// calculation. Reused for the customer's own view and the installer view.
async function getRequirements(revisionId, calculationId) {
  const [propertyDetails, loads, calculation] = await Promise.all([
    energyRepo.propertyDetails.findOne({
      where: { profileRevisionId: revisionId },
      attributes: energySelects.propertyDetails,
    }),
    energyRepo.loads.findMany({
      where: { profileRevisionId: revisionId },
      attributes: energySelects.load,
      order: [
        ["sortOrder", "ASC"],
        ["id", "ASC"],
      ],
    }),
    energyRepo.calculations.findOne({
      where: { id: calculationId },
      attributes: energySelects.calculation,
    }),
  ]);

  let calc = calculation;
  if (calc) {
    const items = await energyRepo.calculationItems.findMany({
      where: { calculationId: calc.id },
      attributes: energySelects.calculationItem,
      order: [["id", "ASC"]],
    });
    calc = { ...calc, items };
  }

  return { propertyDetails: propertyDetails || null, loads, calculation: calc };
}

async function copyRevisionInputs(fromRevisionId, toRevisionId, tx) {
  const property = await energyRepo.propertyDetails.findOne(
    {
      where: { profileRevisionId: fromRevisionId },
      attributes: energySelects.propertyDetails,
    },
    tx,
  );
  if (property) {
    const { id: _id, profileRevisionId: _r, ...rest } = property;
    await energyRepo.propertyDetails.create(
      { data: { ...rest, profileRevisionId: toRevisionId } },
      tx,
    );
  }

  const loads = await energyRepo.loads.findMany(
    {
      where: { profileRevisionId: fromRevisionId },
      attributes: energySelects.load,
    },
    tx,
  );
  for (const load of loads) {
    const { id: _id, profileRevisionId: _r, createdAt: _c, ...rest } = load;
    await energyRepo.loads.create(
      { data: { ...rest, profileRevisionId: toRevisionId } },
      tx,
    );
  }
}

async function getOwnedRequest(customerId, requestId) {
  const request = await repo.requests.findOne({
    where: { id: requestId },
    attributes: selects.request,
  });
  if (!request) throw new AppError("Quote request not found", 404);
  if (request.customerId !== customerId) {
    throw new AppError("You can only access your own quote requests", 403);
  }
  return request;
}

async function listQuotationsForRequest(requestId) {
  const quotations = await repo.quotations.findMany({
    where: { quoteRequestId: requestId },
    attributes: selects.quotation,
    order: [["createdAt", "ASC"]],
  });

  const result = [];
  for (const quotation of quotations) {
    const equipment = await repo.equipment.findMany({
      where: { quotationId: quotation.id },
      attributes: selects.equipment,
      order: [
        ["sortOrder", "ASC"],
        ["id", "ASC"],
      ],
    });
    result.push(withTotal({ ...quotation, equipment }));
  }
  return result;
}

// --- customer: requests ---

async function submitRequest(
  customerId,
  {
    profileId,
    preferredTimelineCode,
    siteNotes,
    whatsappPhone,
    consentVersion,
  },
) {
  const profile = await energyRepo.profiles.findOne({
    where: { id: profileId },
    attributes: energySelects.profile,
  });
  if (!profile) throw new AppError("Energy profile not found", 404);
  if (profile.customerId !== customerId) {
    throw new AppError("You can only submit your own energy profiles", 403);
  }

  const [revision] = await energyRepo.revisions.findMany({
    where: { energyProfileId: profile.id },
    attributes: energySelects.revision,
    order: [["revisionNumber", "DESC"]],
    limit: 1,
  });
  if (!revision) throw new AppError("Profile has no revision", 500);
  if (revision.frozenAt) {
    throw new AppError("This profile has already been submitted", 409);
  }

  const [calculation] = await energyRepo.calculations.findMany({
    where: { profileRevisionId: revision.id },
    attributes: ["id"],
    order: [["calculatedAt", "DESC"]],
    limit: 1,
  });
  if (!calculation) {
    throw new AppError(
      "Calculate your energy demand before submitting a request",
      400,
    );
  }

  const phone = normalizePhone(whatsappPhone);
  const referenceNumber = generateReference();
  const now = new Date();

  return sequelize.transaction(async (tx) => {
    // Freeze the submitted revision so the request keeps its exact inputs.
    await energyRepo.revisions.update(
      {
        where: { id: revision.id },
        data: { frozenAt: now },
        attributes: ["id"],
      },
      tx,
    );

    // Clone inputs into a fresh editable revision so the customer can keep
    // editing their profile without touching the submitted one.
    const nextRevision = await energyRepo.revisions.create(
      {
        data: {
          energyProfileId: profile.id,
          revisionNumber: revision.revisionNumber + 1,
        },
        attributes: energySelects.revision,
      },
      tx,
    );
    await copyRevisionInputs(revision.id, nextRevision.id, tx);

    const request = await repo.requests.create(
      {
        data: {
          referenceNumber,
          customerId,
          profileRevisionId: revision.id,
          calculationId: calculation.id,
          preferredTimelineCode,
          siteNotes: siteNotes || null,
          status: QUOTE_REQUEST_STATUS.OPEN,
          consentVersion,
          consentedAt: now,
          submittedAt: now,
        },
        attributes: selects.request,
      },
      tx,
    );

    await repo.contacts.create(
      {
        data: { quoteRequestId: request.id, whatsappPhone: phone },
        attributes: ["quoteRequestId"],
      },
      tx,
    );

    return request;
  });
}

function listMyRequests(customerId) {
  return repo.requests.findMany({
    where: { customerId },
    attributes: selects.request,
    order: [["submittedAt", "DESC"]],
  });
}

async function getMyRequest(customerId, requestId) {
  const request = await getOwnedRequest(customerId, requestId);
  const [requirements, contact, quotations] = await Promise.all([
    getRequirements(request.profileRevisionId, request.calculationId),
    repo.contacts.findOne({
      where: { quoteRequestId: request.id },
      attributes: ["whatsappPhone"],
    }),
    listQuotationsForRequest(request.id),
  ]);
  return { ...request, requirements, contact: contact || null, quotations };
}

async function cancelRequest(customerId, requestId) {
  const request = await getOwnedRequest(customerId, requestId);
  if (request.status !== QUOTE_REQUEST_STATUS.OPEN) {
    throw new AppError("Only an open request can be cancelled", 409);
  }
  return repo.requests.update({
    where: { id: request.id },
    data: { status: QUOTE_REQUEST_STATUS.CANCELLED },
    attributes: selects.request,
  });
}

async function acceptQuotation(customerId, quotationId) {
  const quotation = await repo.quotations.findOne({
    where: { id: quotationId },
    attributes: selects.quotation,
  });
  if (!quotation) throw new AppError("Quotation not found", 404);

  const request = await repo.requests.findOne({
    where: { id: quotation.quoteRequestId },
    attributes: selects.request,
  });
  if (!request || request.customerId !== customerId) {
    throw new AppError("You can only act on your own quote requests", 403);
  }
  if (request.status !== QUOTE_REQUEST_STATUS.OPEN) {
    throw new AppError("This request is no longer open", 409);
  }
  if (quotation.status !== QUOTATION_STATUS.SUBMITTED) {
    throw new AppError("Only a submitted quotation can be accepted", 409);
  }

  return sequelize.transaction(async (tx) => {
    // Claim the request first. This only matches while it is still OPEN, so if
    // two accepts race, the second one matches nothing and is turned away.
    const claimed = await repo.requests.update(
      {
        where: { id: request.id, status: QUOTE_REQUEST_STATUS.OPEN },
        data: { status: QUOTE_REQUEST_STATUS.ACCEPTED },
        attributes: ["id"],
      },
      tx,
    );
    if (!claimed) {
      throw new AppError("This request is no longer open", 409);
    }

    // Only a quotation that is still SUBMITTED can be accepted.
    const accepted = await repo.quotations.update(
      {
        where: { id: quotation.id, status: QUOTATION_STATUS.SUBMITTED },
        data: { status: QUOTATION_STATUS.ACCEPTED },
        attributes: selects.quotation,
      },
      tx,
    );
    if (!accepted) {
      throw new AppError("Only a submitted quotation can be accepted", 409);
    }

    // Reject the other submitted quotations on this request.
    await repo.quotations.updateMany(
      {
        where: {
          quoteRequestId: request.id,
          id: { [Op.ne]: quotation.id },
          status: QUOTATION_STATUS.SUBMITTED,
        },
        data: { status: QUOTATION_STATUS.REJECTED },
      },
      tx,
    );
    return withTotal(accepted);
  });
}

// --- verified installer: marketplace + quotations ---

function listOpenRequests() {
  return repo.requests.findMany({
    where: { status: QUOTE_REQUEST_STATUS.OPEN },
    attributes: selects.marketplaceRequest,
    order: [["submittedAt", "DESC"]],
  });
}

async function getRequestForInstaller(requestId) {
  // Same rule as the marketplace list: only open requests are visible.
  const request = await repo.requests.findOne({
    where: { id: requestId, status: QUOTE_REQUEST_STATUS.OPEN },
    attributes: selects.marketplaceRequest,
  });
  if (!request) throw new AppError("Quote request not found", 404);
  const requirements = await getRequirements(
    request.profileRevisionId,
    request.calculationId,
  );
  return { ...request, requirements }; // no contact, no customer identity
}

async function submitQuotation(installerId, requestId, data) {
  const request = await repo.requests.findOne({
    where: { id: requestId },
    attributes: selects.request,
  });
  if (!request) throw new AppError("Quote request not found", 404);
  if (request.status !== QUOTE_REQUEST_STATUS.OPEN) {
    throw new AppError("This request is not accepting quotations", 409);
  }

  const existing = await repo.quotations.findOne({
    where: { quoteRequestId: requestId, installerId },
    attributes: ["id"],
  });
  if (existing) {
    throw new AppError("You have already quoted on this request", 409);
  }

  const now = new Date();

  return sequelize.transaction(async (tx) => {
    const quotation = await repo.quotations.create(
      {
        data: {
          quoteRequestId: requestId,
          installerId,
          status: QUOTATION_STATUS.SUBMITTED,
          systemArchitecture: data.systemArchitecture,
          currency: data.currency || DEFAULT_CURRENCY,
          equipmentSubtotalMinor: data.equipmentSubtotalMinor,
          installationSubtotalMinor: data.installationSubtotalMinor,
          installationTimeline: data.installationTimeline,
          warrantySummary: data.warrantySummary,
          customerNotes: data.customerNotes || null,
          submittedAt: now,
        },
        attributes: selects.quotation,
      },
      tx,
    );

    const equipment = [];
    for (const [index, item] of data.equipment.entries()) {
      equipment.push(
        await repo.equipment.create(
          {
            data: {
              quotationId: quotation.id,
              category: item.category,
              brand: item.brand || null,
              model: item.model || null,
              description: item.description,
              quantity: item.quantity,
              specifications: item.specifications || {},
              sortOrder: item.sortOrder ?? index,
            },
            attributes: selects.equipment,
          },
          tx,
        ),
      );
    }

    return withTotal({ ...quotation, equipment });
  });
}

async function listMyQuotations(installerId) {
  const quotations = await repo.quotations.findMany({
    where: { installerId },
    attributes: selects.quotation,
    order: [["createdAt", "DESC"]],
  });
  return quotations.map(withTotal);
}

// The gated reveal: the customer's phone, only to the accepted installer.
async function getQuotationContact(installerId, quotationId) {
  const quotation = await repo.quotations.findOne({
    where: { id: quotationId },
    attributes: selects.quotation,
  });
  if (!quotation) throw new AppError("Quotation not found", 404);
  if (quotation.installerId !== installerId) {
    throw new AppError("This quotation isn't yours", 403);
  }
  if (quotation.status !== QUOTATION_STATUS.ACCEPTED) {
    throw new AppError(
      "The customer's contact is available only after your quotation is accepted",
      403,
    );
  }

  const contact = await repo.contacts.findOne({
    where: { quoteRequestId: quotation.quoteRequestId },
    attributes: ["whatsappPhone"],
  });
  if (!contact) {
    throw new AppError("Customer contact not found for this request", 404);
  }
  return {
    quotationId: quotation.id,
    whatsappPhone: contact.whatsappPhone ?? null,
  };
}

module.exports = {
  submitRequest,
  listMyRequests,
  getMyRequest,
  cancelRequest,
  acceptQuotation,
  listOpenRequests,
  getRequestForInstaller,
  submitQuotation,
  listMyQuotations,
  getQuotationContact,
};
