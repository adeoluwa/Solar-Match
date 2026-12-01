"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("energy_profiles", {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      customerId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      name: {
        type: Sequelize.STRING(150),
        allowNull: true,
      },
      status: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: "draft",
      },
      currentStep: {
        type: Sequelize.SMALLINT,
        allowNull: false,
        defaultValue: 1,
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

    await queryInterface.addIndex("energy_profiles", ["customerId", "status"]);

    // Calculator step is 1..3.
    await queryInterface.sequelize.query(`
      ALTER TABLE "energy_profiles"
      ADD CONSTRAINT "energy_profiles_current_step_chk"
      CHECK ("currentStep" BETWEEN 1 AND 3);
    `);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("energy_profiles");
  },
};
