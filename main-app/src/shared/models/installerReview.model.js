// Append-only audit log: one row per admin decision on an installer submission.
// The installer_profiles row holds the *latest* decision (reviewedBy/reviewedAt)
// for no-join reads; this table keeps the full history and is queried only on
// demand (the admin detail view), never in the common "list installers" path.
module.exports = (sequelize, DataTypes) => {
  const InstallerReview = sequelize.define(
    "InstallerReview",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      installerProfileId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      // Admin who made the decision. Nullable so removing an admin account
      // doesn't delete the history (FK is ON DELETE SET NULL).
      reviewedBy: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      // "verified" | "rejected" — plain string, validated in the app layer.
      decision: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      // The rejection reason; null for approvals.
      reason: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      tableName: "installer_reviews",
      timestamps: true,
      updatedAt: false, // append-only: rows are never updated
    },
  );

  InstallerReview.associate = (db) => {
    InstallerReview.belongsTo(db.InstallerProfile, {
      foreignKey: "installerProfileId",
      as: "profile",
    });
    InstallerReview.belongsTo(db.User, {
      foreignKey: "reviewedBy",
      as: "reviewer",
    });
  };

  return InstallerReview;
};
