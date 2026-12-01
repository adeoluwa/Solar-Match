"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("appliance_variants", {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      applianceId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "appliance_catalog", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      code: {
        type: Sequelize.STRING(80),
        allowNull: false,
      },
      label: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      wattsMin: {
        type: Sequelize.DECIMAL(12, 3),
        allowNull: false,
      },
      wattsTypical: {
        type: Sequelize.DECIMAL(12, 3),
        allowNull: false,
      },
      wattsMax: {
        type: Sequelize.DECIMAL(12, 3),
        allowNull: false,
      },
      defaultDutyCycle: {
        type: Sequelize.DECIMAL(5, 4),
        allowNull: false,
        defaultValue: 1.0,
      },
      assumptionVersion: {
        type: Sequelize.STRING(30),
        allowNull: false,
      },
      isActive: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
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

    // One variant code per appliance.
    await queryInterface.addIndex(
      "appliance_variants",
      ["applianceId", "code"],
      {
        unique: true,
        name: "appliance_variants_appliance_code_unique",
      },
    );

    // Power estimates must be positive and ordered: 0 < min <= typical <= max.
    // Columns are camelCase, so they must be quoted in raw SQL.
    await queryInterface.sequelize.query(`
      ALTER TABLE "appliance_variants"
      ADD CONSTRAINT "appliance_variants_watts_order_chk"
      CHECK ("wattsMin" > 0 AND "wattsMin" <= "wattsTypical" AND "wattsTypical" <= "wattsMax");
    `);

    // Duty cycle is a fraction in (0, 1].
    await queryInterface.sequelize.query(`
      ALTER TABLE "appliance_variants"
      ADD CONSTRAINT "appliance_variants_duty_cycle_chk"
      CHECK ("defaultDutyCycle" > 0 AND "defaultDutyCycle" <= 1);
    `);
  },

  async down(queryInterface) {
    // Dropping the table removes its constraints and indexes with it.
    await queryInterface.dropTable("appliance_variants");
  },
};
