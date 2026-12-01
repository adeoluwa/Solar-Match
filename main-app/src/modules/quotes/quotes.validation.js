const Joi = require("joi");
const {
  PREFERRED_TIMELINES,
  SYSTEM_ARCHITECTURES,
  EQUIPMENT_CATEGORIES,
  DEFAULT_CURRENCY,
} = require("../../shared/constants/quotes");

const requestIdParam = {
  params: Joi.object({
    requestId: Joi.number().integer().positive().required(),
  }),
};

const quotationIdParam = {
  params: Joi.object({
    quotationId: Joi.number().integer().positive().required(),
  }),
};

const whatsappPhone = Joi.string()
  .trim()
  .pattern(/^(?:\+?234|0)\d{10}$/)
  .required()
  .messages({
    "string.pattern.base":
      "whatsappPhone must be a valid Nigerian number (e.g. 08012345678)",
  });

module.exports = {
  requestIdParam,
  quotationIdParam,

  // Customer submits a quote request from a calculated profile.
  submitRequest: {
    body: Joi.object({
      profileId: Joi.number().integer().positive().required(),
      preferredTimelineCode: Joi.string()
        .valid(...PREFERRED_TIMELINES)
        .required(),
      siteNotes: Joi.string().trim().max(2000).allow("", null),
      whatsappPhone,
      consentVersion: Joi.string().trim().max(30).required(),
    }),
  },

  // Verified installer submits a quotation + equipment items.
  submitQuotation: {
    params: requestIdParam.params,
    body: Joi.object({
      systemArchitecture: Joi.string()
        .valid(...SYSTEM_ARCHITECTURES)
        .required(),
      currency: Joi.string()
        .trim()
        .uppercase()
        .length(3)
        .default(DEFAULT_CURRENCY),
      equipmentSubtotalMinor: Joi.number().integer().min(0).required(),
      installationSubtotalMinor: Joi.number().integer().min(0).required(),
      installationTimeline: Joi.string().trim().max(200).required(),
      warrantySummary: Joi.string().trim().max(5000).required(),
      customerNotes: Joi.string().trim().max(5000).allow("", null),
      equipment: Joi.array()
        .min(1)
        .items(
          Joi.object({
            category: Joi.string()
              .valid(...EQUIPMENT_CATEGORIES)
              .required(),
            brand: Joi.string().trim().max(100).allow("", null),
            model: Joi.string().trim().max(150).allow("", null),
            description: Joi.string().trim().max(2000).required(),
            quantity: Joi.number().integer().min(1).required(),
            specifications: Joi.object().default({}),
            sortOrder: Joi.number().integer().min(0),
          }),
        )
        .required(),
    }),
  },
};
