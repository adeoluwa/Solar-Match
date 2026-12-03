"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("quote_request_contacts", {
      // PK == FK: one contact row per request.
      quoteRequestId: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        allowNull: false,
        references: { model: "quote_requests", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      // Normalized E.164 phone (plaintext for MVP; access-gated in the app).
      whatsappPhone: {
        type: Sequelize.STRING(20),
        allowNull: false,
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("quote_request_contacts");
  },
};
