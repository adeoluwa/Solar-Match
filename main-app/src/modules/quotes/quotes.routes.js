const { Router } = require("express");
const controller = require("./quotes.controller");
const schemas = require("./quotes.validation");
const validate = require("../../shared/middlewares/validate");
const {
  authenticate,
  authorizeRoles,
} = require("../../shared/middlewares/auth");
const {
  requireVerifiedInstaller,
} = require("../installers/installers.middleware");

const router = Router();

// Gate groups.
const customer = [authenticate, authorizeRoles("customer")];
const verifiedInstaller = [
  authenticate,
  authorizeRoles("installer"),
  requireVerifiedInstaller,
];

// --- customer: requests ---
router.post(
  "/requests",
  ...customer,
  validate(schemas.submitRequest),
  controller.submitRequest,
);
router.get("/requests", ...customer, controller.listMyRequests);
router.get(
  "/requests/:requestId",
  ...customer,
  validate(schemas.requestIdParam),
  controller.getMyRequest,
);
router.post(
  "/requests/:requestId/cancel",
  ...customer,
  validate(schemas.requestIdParam),
  controller.cancelRequest,
);
router.post(
  "/quotations/:quotationId/accept",
  ...customer,
  validate(schemas.quotationIdParam),
  controller.acceptQuotation,
);

// --- verified installer: marketplace + quotations ---
router.get("/marketplace", ...verifiedInstaller, controller.listOpenRequests);
router.get(
  "/marketplace/:requestId",
  ...verifiedInstaller,
  validate(schemas.requestIdParam),
  controller.getOpenRequest,
);
router.post(
  "/marketplace/:requestId/quotations",
  ...verifiedInstaller,
  validate(schemas.submitQuotation),
  controller.submitQuotation,
);
router.get("/my-quotations", ...verifiedInstaller, controller.listMyQuotations);
router.get(
  "/quotations/:quotationId/contact",
  ...verifiedInstaller,
  validate(schemas.quotationIdParam),
  controller.getQuotationContact,
);

module.exports = router;
