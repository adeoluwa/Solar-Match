const { QUOTATION_STATUS, DEFAULT_CURRENCY } = require("../constants/quotes");

// A verified installer's quotation for a quote request. The total price is
// derived from the two subtotals (both stored in minor units / kobo), never
// stored separately.
module.exports = (sequelize, DataTypes) => {
  const InstallerQuotation = sequelize.define(
    "InstallerQuotation",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      quoteRequestId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      installerId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      // draft | submitted | accepted | rejected | withdrawn
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: QUOTATION_STATUS.DRAFT,
      },
      systemArchitecture: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      currency: {
        type: DataTypes.CHAR(3),
        allowNull: false,
        defaultValue: DEFAULT_CURRENCY,
      },
      // Minor units (kobo). DB CHECK enforces >= 0.
      equipmentSubtotalMinor: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },
      installationSubtotalMinor: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },
      installationTimeline: {
        type: DataTypes.STRING(200),
        allowNull: false,
      },
      warrantySummary: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      customerNotes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      submittedAt: {
        type: DataTypes.DATE,
        allowNull: true, // set when the draft is submitted
      },
    },
    {
      tableName: "installer_quotations",
      timestamps: true,
      indexes: [
        // One quotation per installer per request.
        { unique: true, fields: ["quoteRequestId", "installerId"] },
      ],
    },
  );

  InstallerQuotation.associate = (db) => {
    InstallerQuotation.belongsTo(db.QuoteRequest, {
      foreignKey: "quoteRequestId",
      as: "request",
    });
    InstallerQuotation.belongsTo(db.User, {
      foreignKey: "installerId",
      as: "installer",
    });
    InstallerQuotation.hasMany(db.QuotationEquipmentItem, {
      foreignKey: "quotationId",
      as: "equipment",
    });
  };

  return InstallerQuotation;
};
