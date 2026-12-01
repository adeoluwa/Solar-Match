"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("installer_reviews", {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      installerProfileId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "installer_profiles", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      reviewedBy: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL", // keep the history even if the admin is removed
      },
      decision: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      reason: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      // No updatedAt: this table is append-only.
    });

    // History lookups are always by installer, newest first.
    await queryInterface.addIndex("installer_reviews", ["installerProfileId"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("installer_reviews");
  },
};
