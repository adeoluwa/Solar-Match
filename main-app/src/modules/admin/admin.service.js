const bcrypt = require("bcryptjs");
const { sequelize } = require("../../shared/models");
const adminRepository = require("./admin.repository");
const installersRepository = require("../installers/installers.repository");
const usersRepository = require("../users/users.repository");
const { withPresignedUrls } = require("../installers/installers.service");
const selects = require("./admin.selects");
const AppError = require("../../shared/utils/AppError");
const { signAccessToken } = require("../../shared/utils/tokens");
const {
  sendInstallerVerificationEmail,
} = require("../../shared/queue/emailQueue");
const {
  VERIFICATION_STATUS,
} = require("../../shared/constants/installerVerification");

const SALT_ROUNDS = 12;

// Compared against even when the user doesn't exist, so login takes the same
// time whether or not the email is registered (no user-enumeration via timing).
const DUMMY_HASH = bcrypt.hashSync("timing-safe-placeholder", SALT_ROUNDS);

async function login({ email, password }) {
  const admin = await adminRepository.findOne({
    where: { email },
    attributes: selects.loginAdmin,
  });

  const isValidCredentials = await bcrypt.compare(
    password,
    admin?.password ?? DUMMY_HASH,
  );

  if (!admin || !isValidCredentials)
    throw new AppError("Invalid credentials", 401);

  // The password matched, so it is safe to say this login is for admins only
  if (admin.role !== "admin") {
    throw new AppError(
      "This login is for admin accounts only. Please use the customer or installer login.",
      403,
    );
  }

  const { password: _omit, ...safeAdmin } = admin;

  return { token: signAccessToken(safeAdmin), user: safeAdmin };
}

// --- Installer verification review ---

async function listInstallers({ status } = {}) {
  const where = status ? { verificationStatus: status } : {};

  return installersRepository.profiles.findMany({
    where,
    attributes: selects.installerListItem,
    order: [["submittedAt", "DESC NULLS LAST"]],
  });
}

async function getInstaller(id) {
  const profile = await installersRepository.profiles.findOne({
    where: { id },
    attributes: selects.installerDetail,
  });
  if (!profile) throw new AppError("Installer profile not found", 404);

  const [documents, applicant, reviewHistory] = await Promise.all([
    installersRepository.documents.findMany({
      where: { installerProfileId: profile.id },
      attributes: selects.installerDocument,
      order: [["createdAt", "ASC"]],
    }),
    usersRepository.findOne({
      where: { id: profile.userId },
      attributes: selects.applicant,
    }),
    // Full decision history, newest first — queried only here, not in the list.
    installersRepository.reviews.findMany({
      where: { installerProfileId: profile.id },
      attributes: selects.reviewHistory,
      order: [["createdAt", "DESC"]],
    }),
  ]);

  return {
    ...profile,
    applicant,
    documents: await withPresignedUrls(documents),
    reviewHistory,
  };
}

async function reviewInstaller(adminId, id, { decision, rejectionReason }) {
  const profile = await installersRepository.profiles.findOne({
    where: { id },
    attributes: ["id", "verificationStatus"],
  });

  if (!profile) throw new AppError("Installer profile not found", 404);

  // Only a submission that's awaiting review can be decided on.
  if (profile.verificationStatus !== VERIFICATION_STATUS.IN_REVIEW) {
    throw new AppError(
      "Only submissions that are under review can be approved or rejected",
      409,
    );
  }

  const isApproval = decision === VERIFICATION_STATUS.VERIFIED;
  const reason = isApproval ? null : rejectionReason;

  // Flip the status and append an audit-log row in one transaction. The status
  // is part of the where clause, so the check-and-decide is atomic: if two
  // admins act at once the first update wins and the second matches no row
  // (returns null) instead of overwriting the first decision. The log entry
  // commits with the decision or not at all.
  const reviewed = await sequelize.transaction(async (tx) => {
    const row = await installersRepository.profiles.update(
      {
        where: {
          id: profile.id,
          verificationStatus: VERIFICATION_STATUS.IN_REVIEW,
        },
        data: {
          verificationStatus: decision,
          rejectionReason: reason,
          reviewedBy: adminId,
          reviewedAt: new Date(),
        },
        attributes: selects.installerDetail,
      },
      tx,
    );

    if (!row) return null; // lost the race / already decided

    // Append-only history: who decided what, when, and why.
    await installersRepository.reviews.create(
      {
        data: {
          installerProfileId: row.id,
          reviewedBy: adminId,
          decision,
          reason,
        },
        attributes: selects.idOnly,
      },
      tx,
    );

    return row;
  });

  if (!reviewed) {
    throw new AppError(
      "Only submissions that are under review can be approved or rejected",
      409,
    );
  }

  // Notify the installer of the decision. enqueueEmail never throws, so a Redis
  // hiccup won't fail the review — the decision is already persisted.
  await sendInstallerVerificationEmail(reviewed);

  return reviewed;
}

module.exports = { login, listInstallers, getInstaller, reviewInstaller };
