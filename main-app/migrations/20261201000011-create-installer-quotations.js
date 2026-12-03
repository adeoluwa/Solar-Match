"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("installer_quotations", {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      quoteRequestId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "quote_requests", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      installerId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      status: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: "draft",
      },
      systemArchitecture: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      currency: {
        type: Sequelize.CHAR(3),
        allowNull: false,
        defaultValue: "NGN",
      },
      equipmentSubtotalMinor: {
        type: Sequelize.BIGINT,
        allowNull: false,
      },
      installationSubtotalMinor: {
        type: Sequelize.BIGINT,
        allowNull: false,
      },
      installationTimeline: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      warrantySummary: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      customerNotes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      submittedAt: {
        type: Sequelize.DATE,
        allowNull: true,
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

    // One quotation per installer per request.
    await queryInterface.addIndex(
      "installer_quotations",
      ["quoteRequestId", "installerId"],
      { unique: true, name: "installer_quotations_request_installer_unique" },
    );

    // At most one ACCEPTED quotation per request (partial unique index).
    await queryInterface.sequelize.query(`
      CREATE UNIQUE INDEX "installer_quotations_one_accepted_per_request"
      ON "installer_quotations" ("quoteRequestId")
      WHERE "status" = 'accepted';
    `);

    // Subtotals are nonnegative (minor units).
    await queryInterface.sequelize.query(`
      ALTER TABLE "installer_quotations"
      ADD CONSTRAINT "installer_quotations_subtotals_chk"
      CHECK ("equipmentSubtotalMinor" >= 0 AND "installationSubtotalMinor" >= 0);
    `);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("installer_quotations");
  },
};
