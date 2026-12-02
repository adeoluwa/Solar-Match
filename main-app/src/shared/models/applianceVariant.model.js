// A selectable size/type of an appliance, carrying the power assumptions used by
// the calculator. e.g. "Medium TV — 40–50 inches" with its watt range.
module.exports = (sequelize, DataTypes) => {
  const ApplianceVariant = sequelize.define(
    "ApplianceVariant",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      applianceId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      // Variant identifier, unique within its appliance (see the composite index).
      code: {
        type: DataTypes.STRING(80),
        allowNull: false,
        validate: { notEmpty: { msg: "Variant code is required" } },
      },
      label: {
        type: DataTypes.STRING(150),
        allowNull: false,
        validate: { notEmpty: { msg: "Variant label is required" } },
      },
      // Power estimates in watts. DB CHECK enforces 0 < min <= typical <= max.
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
      // Active fraction of an hour the appliance actually draws power.
      // DB CHECK enforces 0 < dutyCycle <= 1.
      defaultDutyCycle: {
        type: DataTypes.DECIMAL(5, 4),
        allowNull: false,
        defaultValue: 1.0,
      },
      // Version tag of the estimation assumptions these watts came from.
      assumptionVersion: {
        type: DataTypes.STRING(30),
        allowNull: false,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      tableName: "appliance_variants",
      timestamps: true,
      indexes: [
        // One variant code per appliance.
        { unique: true, fields: ["applianceId", "code"] },
      ],
    },
  );

  ApplianceVariant.associate = (db) => {
    ApplianceVariant.belongsTo(db.ApplianceCatalog, {
      foreignKey: "applianceId",
      as: "appliance",
    });
  };

  return ApplianceVariant;
};
