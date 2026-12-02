const { Router } = require("express");
const controller = require("./energy.controller");
const schemas = require("./energy.validation");
const validate = require("../../shared/middlewares/validate");
const {
  authenticate,
  authorizeRoles,
} = require("../../shared/middlewares/auth");

const router = Router();

// The calculator is for customers; every route needs an authenticated customer.
router.use(authenticate, authorizeRoles("customer"));

// Appliance catalog for the picker.
router.get("/appliances", controller.listAppliances);

// Profiles.
router
  .route("/profiles")
  .get(controller.listProfiles)
  .post(validate(schemas.createProfile), controller.createProfile);

router.get(
  "/profiles/:profileId",
  validate(schemas.profileIdParam),
  controller.getProfile,
);

// Step 1: property details.
router.put(
  "/profiles/:profileId/property",
  validate(schemas.upsertProperty),
  controller.upsertProperty,
);

// Step 2/3: appliance loads (one or more in a single request).
router.post(
  "/profiles/:profileId/loads",
  validate(schemas.addLoads),
  controller.addLoads,
);

// Step 4/5: compute the energy demand + breakdown.
router.post(
  "/profiles/:profileId/calculate",
  validate(schemas.profileIdParam),
  controller.calculate,
);

router
  .route("/loads/:loadId")
  .patch(validate(schemas.updateLoad), controller.updateLoad)
  .delete(validate(schemas.loadIdParam), controller.deleteLoad);

module.exports = router;
