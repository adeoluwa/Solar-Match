"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("energy_calculation_items", {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      calculationId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "energy_calculations", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      // NO ACTION (checked at statement end): an appliance_load referenced by a
      // calculation can't be deleted on its own, but a revision teardown still
      // cascades cleanly (the items go first via the calculation cascade).
      applianceLoadId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "appliance_loads", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "NO ACTION",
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
      // No timestamps: breakdown rows are immutable.
    });

    // One breakdown row per (calculation, load).
    await queryInterface.addIndex(
      "energy_calculation_items",
      ["calculationId", "applianceLoadId"],
      { unique: true, name: "energy_calculation_items_calc_load_unique" },
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("energy_calculation_items");
  },
};
