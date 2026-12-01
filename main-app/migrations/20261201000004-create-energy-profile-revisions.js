"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("energy_profile_revisions", {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      energyProfileId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "energy_profiles", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      revisionNumber: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      frozenAt: {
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

    await queryInterface.addIndex(
      "energy_profile_revisions",
      ["energyProfileId", "revisionNumber"],
      { unique: true, name: "energy_profile_revisions_profile_number_unique" },
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("energy_profile_revisions");
  },
};
