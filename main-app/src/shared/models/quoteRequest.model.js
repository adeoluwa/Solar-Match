const { QUOTE_REQUEST_STATUS } = require("../constants/quotes");

// A customer's submitted request for quotations. It references a *frozen*
// energy_profile_revision and its calculation, so the requirements never change
// after submission. Contact details live in a separate, access-gated table.
module.exports = (sequelize, DataTypes) => {
  const QuoteRequest = sequelize.define(
    "QuoteRequest",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      // Customer-facing reference, generated on submit.
      referenceNumber: {
        type: DataTypes.STRING(40),
        allowNull: false,
        unique: { msg: "Reference number already exists" },
      },
      customerId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      profileRevisionId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      calculationId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      preferredTimelineCode: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      siteNotes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      // open | accepted | cancelled | closed — validated in the app layer.
      status: {
        type: DataTypes.STRING(30),
        allowNull: false,
        defaultValue: QUOTE_REQUEST_STATUS.OPEN,
      },
      consentVersion: {
        type: DataTypes.STRING(30),
        allowNull: false,
      },
      consentedAt: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      submittedAt: {
        type: DataTypes.DATE,
        allowNull: false,
      },
    },
    {
      tableName: "quote_requests",
      timestamps: true,
    },
  );

  QuoteRequest.associate = (db) => {
    QuoteRequest.belongsTo(db.User, {
      foreignKey: "customerId",
      as: "customer",
    });
    QuoteRequest.belongsTo(db.EnergyProfileRevision, {
      foreignKey: "profileRevisionId",
      as: "revision",
    });
    QuoteRequest.belongsTo(db.EnergyCalculation, {
      foreignKey: "calculationId",
      as: "calculation",
    });
    QuoteRequest.hasOne(db.QuoteRequestContact, {
      foreignKey: "quoteRequestId",
      as: "contact",
    });
    QuoteRequest.hasMany(db.InstallerQuotation, {
      foreignKey: "quoteRequestId",
      as: "quotations",
    });
  };

  return QuoteRequest;
};
