// Step 4 result: the overall daily energy demand for a revision. Immutable once
// written; kWh is derived (Wh ÷ 1000), never stored. A revision may accumulate
// several calculations over time (recalculated when draft inputs change).
module.exports = (sequelize, DataTypes) => {
  const EnergyCalculation = sequelize.define(
    "EnergyCalculation",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      profileRevisionId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      // Formula version, e.g. "v1".
      calculationVersion: {
        type: DataTypes.STRING(30),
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
      // Settings and caveats captured with the result.
      assumptions: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {},
      },
      calculatedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      tableName: "energy_calculations",
      timestamps: false, // immutable result; only calculatedAt matters
    },
  );

  EnergyCalculation.associate = (db) => {
    EnergyCalculation.belongsTo(db.EnergyProfileRevision, {
      foreignKey: "profileRevisionId",
      as: "revision",
    });
    EnergyCalculation.hasMany(db.EnergyCalculationItem, {
      foreignKey: "calculationId",
      as: "items",
    });
  };

  return EnergyCalculation;
};
