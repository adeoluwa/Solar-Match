"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("appliance_loads", {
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
      // Keep the load (and its snapshot) if the catalog variant is removed.
      applianceVariantId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "appliance_variants", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      nameSnapshot: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      variantLabelSnapshot: {
        type: Sequelize.STRING(150),
        allowNull: true,
      },
      quantity: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      hoursPerDay: {
        type: Sequelize.DECIMAL(4, 2),
        allowNull: true,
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
      dutyCycle: {
        type: Sequelize.DECIMAL(5, 4),
        allowNull: false,
        defaultValue: 1.0,
      },
      assumptionSource: {
        type: Sequelize.STRING(20),
        allowNull: false,
      },
      assumptionVersion: {
        type: Sequelize.STRING(30),
        allowNull: true,
      },
      sortOrder: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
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

    await queryInterface.addIndex("appliance_loads", ["profileRevisionId"]);

    // Physical/usage invariants (columns are camelCase, so quote them).
    await queryInterface.sequelize.query(`
      ALTER TABLE "appliance_loads"
      ADD CONSTRAINT "appliance_loads_quantity_chk" CHECK ("quantity" > 0);
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE "appliance_loads"
      ADD CONSTRAINT "appliance_loads_watts_order_chk"
      CHECK ("wattsMin" > 0 AND "wattsMin" <= "wattsTypical" AND "wattsTypical" <= "wattsMax");
    `);
    await queryInterface.sequelize.query(`
      ALTER TABLE "appliance_loads"
      ADD CONSTRAINT "appliance_loads_duty_cycle_chk"
      CHECK ("dutyCycle" > 0 AND "dutyCycle" <= 1);
    `);
    // Nullable while drafting; when set, must be 0.5–24.
    await queryInterface.sequelize.query(`
      ALTER TABLE "appliance_loads"
      ADD CONSTRAINT "appliance_loads_hours_chk"
      CHECK ("hoursPerDay" IS NULL OR ("hoursPerDay" >= 0.5 AND "hoursPerDay" <= 24));
    `);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("appliance_loads");
  },
};
