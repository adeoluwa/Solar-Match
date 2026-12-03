"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("property_details", {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      profileRevisionId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        unique: true, // one property-details row per revision
        references: { model: "energy_profile_revisions", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      propertyUse: {
        type: Sequelize.STRING(20),
        allowNull: false,
      },
      residentialPropertyType: {
        type: Sequelize.STRING(50),
        allowNull: true,
      },
      commercialFacilityType: {
        type: Sequelize.STRING(50),
        allowNull: true,
      },
      countryCode: {
        type: Sequelize.CHAR(2),
        allowNull: false,
        defaultValue: "NG",
      },
      stateCode: {
        type: Sequelize.STRING(10),
        allowNull: false,
      },
      cityArea: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      operatingScheduleCode: {
        type: Sequelize.STRING(50),
        allowNull: true,
      },
      buildingPowerPhase: {
        type: Sequelize.STRING(20),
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
  },

  async down(queryInterface) {
    await queryInterface.dropTable("property_details");
  },
};
