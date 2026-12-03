"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("quote_requests", {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      referenceNumber: {
        type: Sequelize.STRING(40),
        allowNull: false,
        unique: true,
      },
      customerId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      // Frozen inputs + their calculation. A request is meaningless without them,
      // so they cascade; freezing the revision on submit stops further edits.
      profileRevisionId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "energy_profile_revisions", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      calculationId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "energy_calculations", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      preferredTimelineCode: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      siteNotes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      status: {
        type: Sequelize.STRING(30),
        allowNull: false,
        defaultValue: "open",
      },
      consentVersion: {
        type: Sequelize.STRING(30),
        allowNull: false,
      },
      consentedAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      submittedAt: {
        type: Sequelize.DATE,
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

    // Marketplace browses open requests; customers filter their own by status.
    await queryInterface.addIndex("quote_requests", ["status"]);
    await queryInterface.addIndex("quote_requests", ["customerId", "status"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("quote_requests");
  },
};
