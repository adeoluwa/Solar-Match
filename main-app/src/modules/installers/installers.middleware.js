const repo = require("./installers.repository");
const AppError = require("../../shared/utils/AppError");
const {
  VERIFICATION_STATUS,
} = require("../../shared/constants/installerVerification");

// Gate for installer-only features that require a verified business (e.g. the
// quote marketplace). Run AFTER authenticate + authorizeRoles("installer"):
// loads the caller's installer profile and rejects unless it's verified.
async function requireVerifiedInstaller(req, _res, next) {
  try {
    const profile = await repo.profiles.findOne({
      where: { userId: req.user.id },
      attributes: ["id", "userId", "verificationStatus"],
    });

    if (!profile) {
      return next(
        new AppError("Create and verify your installer profile first", 403),
      );
    }
    if (profile.verificationStatus !== VERIFICATION_STATUS.VERIFIED) {
      return next(
        new AppError("Only verified installers can access this", 403),
      );
    }

    req.installerProfile = profile; // available to downstream handlers
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { requireVerifiedInstaller };
