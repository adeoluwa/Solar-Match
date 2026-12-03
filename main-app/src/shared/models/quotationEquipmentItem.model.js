// A line item in an installer's quotation. `specifications` holds
// category-specific keys (e.g. capacity_va, voltage_v, capacity_kwh, chemistry,
// panel_wattage_w), validated per category in the app layer.
module.exports = (sequelize, DataTypes) => {
  const QuotationEquipmentItem = sequelize.define(
    "QuotationEquipmentItem",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      quotationId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      // inverter | battery | solar_panel | balance_of_system
      category: {
        type: DataTypes.STRING(30),
        allowNull: false,
      },
      brand: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      model: {
        type: DataTypes.STRING(150),
        allowNull: true,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      // DB CHECK enforces > 0.
      quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      specifications: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {},
      },
      sortOrder: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      tableName: "quotation_equipment_items",
      timestamps: false,
    },
  );

  QuotationEquipmentItem.associate = (db) => {
    QuotationEquipmentItem.belongsTo(db.InstallerQuotation, {
      foreignKey: "quotationId",
      as: "quotation",
    });
  };

  return QuotationEquipmentItem;
};
