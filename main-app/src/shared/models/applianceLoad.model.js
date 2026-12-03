// Steps 2 + 3: a selected appliance and its daily usage. Wattage/name are
// snapshotted from the catalog variant at selection time, so later catalog edits
// never silently change a saved profile. One daily usage value per appliance, so
// no separate usage-hours table is needed.
module.exports = (sequelize, DataTypes) => {
  const ApplianceLoad = sequelize.define(
    "ApplianceLoad",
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
      // null for a custom appliance the customer typed in themselves.
      applianceVariantId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      // Snapshots: preserved even if the catalog row later changes or is removed.
      nameSnapshot: {
        type: DataTypes.STRING(150),
        allowNull: false,
      },
      variantLabelSnapshot: {
        type: DataTypes.STRING(150),
        allowNull: true,
      },
      // Units of this appliance (DB CHECK enforces > 0).
      quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      // Required before calculation; 0.5–24 (DB CHECK enforces the range).
      hoursPerDay: {
        type: DataTypes.DECIMAL(4, 2),
        allowNull: true,
      },
      // Snapshotted power assumptions (DB CHECK enforces 0 < min <= typical <= max).
      wattsMin: {
        type: DataTypes.DECIMAL(12, 3),
        allowNull: false,
      },
      wattsTypical: {
        type: DataTypes.DECIMAL(12, 3),
        allowNull: false,
      },
      wattsMax: {
        type: DataTypes.DECIMAL(12, 3),
        allowNull: false,
      },
      // Active fraction (DB CHECK enforces 0 < dutyCycle <= 1).
      dutyCycle: {
        type: DataTypes.DECIMAL(5, 4),
        allowNull: false,
        defaultValue: 1.0,
      },
      // catalog | customer | admin — validated in the app layer.
      assumptionSource: {
        type: DataTypes.STRING(20),
        allowNull: false,
      },
      assumptionVersion: {
        type: DataTypes.STRING(30),
        allowNull: true,
      },
      sortOrder: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      tableName: "appliance_loads",
      timestamps: true,
    },
  );

  ApplianceLoad.associate = (db) => {
    ApplianceLoad.belongsTo(db.EnergyProfileRevision, {
      foreignKey: "profileRevisionId",
      as: "revision",
    });
    ApplianceLoad.belongsTo(db.ApplianceVariant, {
      foreignKey: "applianceVariantId",
      as: "variant",
    });
  };

  return ApplianceLoad;
};
