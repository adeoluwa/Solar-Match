// Step 5: one row of the per-appliance energy breakdown for a calculation.
// Immutable; join to appliance_loads for the name/quantity/hours to display.
module.exports = (sequelize, DataTypes) => {
  const EnergyCalculationItem = sequelize.define(
    "EnergyCalculationItem",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      calculationId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      applianceLoadId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      dailyWhMin: {
        type: DataTypes.DECIMAL(18, 4),
        allowNull: false,
      },
      dailyWhTypical: {
        type: DataTypes.DECIMAL(18, 4),
        allowNull: false,
      },
      dailyWhMax: {
        type: DataTypes.DECIMAL(18, 4),
        allowNull: false,
      },
    },
    {
      tableName: "energy_calculation_items",
      timestamps: false,
      indexes: [{ unique: true, fields: ["calculationId", "applianceLoadId"] }],
    },
  );

  EnergyCalculationItem.associate = (db) => {
    EnergyCalculationItem.belongsTo(db.EnergyCalculation, {
      foreignKey: "calculationId",
      as: "calculation",
    });
    EnergyCalculationItem.belongsTo(db.ApplianceLoad, {
      foreignKey: "applianceLoadId",
      as: "load",
    });
  };

  return EnergyCalculationItem;
};
