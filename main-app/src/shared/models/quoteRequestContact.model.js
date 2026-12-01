// Restricted contact info for a quote request, kept out of the request itself so
// it's never returned in general request/list responses. Shared only with the
// installer whose quotation the customer accepts (enforced in the service).
//
// MVP: the phone is stored as a normalized E.164 plaintext string. Access
// control is the real protection here; at-rest encryption is a later upgrade.
module.exports = (sequelize, DataTypes) => {
  const QuoteRequestContact = sequelize.define(
    "QuoteRequestContact",
    {
      // PK == FK: one contact row per request.
      quoteRequestId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
      },
      whatsappPhone: {
        type: DataTypes.STRING(20),
        allowNull: false,
      },
    },
    {
      tableName: "quote_request_contacts",
      timestamps: true,
    },
  );

  QuoteRequestContact.associate = (db) => {
    QuoteRequestContact.belongsTo(db.QuoteRequest, {
      foreignKey: "quoteRequestId",
      as: "request",
    });
  };

  return QuoteRequestContact;
};
