"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("energy_calculations", {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      profileRevisionId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "energy_profile_revisions", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      calculationVersion: {
        type: Sequelize.STRING(30),
        allowNull: false,
      },
      dailyWhMin: {
        type: Sequelize.DECIMAL(18, 4),
        allowNull: false,
      },
      dailyWhTypical: {
        type: Sequelize.DECIMAL(18, 4),
        allowNull: false,
      },
      dailyWhMax: {
        type: Sequelize.DECIMAL(18, 4),
        allowNull: false,
      },
      assumptions: {
        type: Sequelize.JSONB,
        allowNull: false,
        defaultValue: {},
      },
      calculatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      // No createdAt/updatedAt: calculation records are immutable.
    });

    await queryInterface.addIndex("energy_calculations", ["profileRevisionId"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("energy_calculations");
  },
};
