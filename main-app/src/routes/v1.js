const { Router } = require("express");

const router = Router();

router.use("/users", require("../modules/users/users.routes"));
router.use("/installers", require("../modules/installers/installers.routes"));
router.use("/energy", require("../modules/energy/energy.routes"));
router.use("/quotes", require("../modules/quotes/quotes.routes"));
router.use("/admin", require("../modules/admin/admin.routes"));

module.exports = router;
