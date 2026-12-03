"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("quotation_equipment_items", {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      quotationId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "installer_quotations", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      category: {
        type: Sequelize.STRING(30),
        allowNull: false,
      },
      brand: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      model: {
        type: Sequelize.STRING(150),
        allowNull: true,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      quantity: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      specifications: {
        type: Sequelize.JSONB,
        allowNull: false,
        defaultValue: {},
      },
      sortOrder: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      // No timestamps: items are part of a quotation's content.
    });

    await queryInterface.addIndex("quotation_equipment_items", ["quotationId"]);

    await queryInterface.sequelize.query(`
      ALTER TABLE "quotation_equipment_items"
      ADD CONSTRAINT "quotation_equipment_items_quantity_chk"
      CHECK ("quantity" > 0);
    `);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("quotation_equipment_items");
  },
};
