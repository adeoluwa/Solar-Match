// Reference data: the appliance categories a customer can pick in the calculator.
// Managed by admins, read by customers. Each category has one or more variants
// (sizes/types) that carry the actual power assumptions.
module.exports = (sequelize, DataTypes) => {
  const ApplianceCatalog = sequelize.define(
    "ApplianceCatalog",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      // Stable machine identifier, e.g. "television". Unique across the catalog.
      code: {
        type: DataTypes.STRING(60),
        allowNull: false,
        unique: { msg: "Appliance code already exists" },
        validate: { notEmpty: { msg: "Appliance code is required" } },
      },
      // Display name, e.g. "Television".
      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: { notEmpty: { msg: "Appliance name is required" } },
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      // Inactive categories stay for historical references but aren't offered.
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      // Controls display order in the picker.
      sortOrder: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      tableName: "appliance_catalog",
      timestamps: true,
    },
  );

  ApplianceCatalog.associate = (db) => {
    ApplianceCatalog.hasMany(db.ApplianceVariant, {
      foreignKey: "applianceId",
      as: "variants",
    });
  };

  return ApplianceCatalog;
};
