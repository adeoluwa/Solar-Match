// Step 1: home/business details for a revision. One row per revision.
// The residential vs commercial conditional rules are enforced in the service
// layer (the columns are nullable at the DB level per the spec).
module.exports = (sequelize, DataTypes) => {
  const PropertyDetails = sequelize.define(
    "PropertyDetails",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      profileRevisionId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: { msg: "This revision already has property details" },
      },
      // residential | commercial
      propertyUse: {
        type: DataTypes.STRING(20),
        allowNull: false,
      },
      // Required for residential (e.g. apartment_flat, duplex); else null.
      residentialPropertyType: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      // Required for commercial (e.g. office, shop, clinic); else null.
      commercialFacilityType: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      countryCode: {
        type: DataTypes.CHAR(2),
        allowNull: false,
        defaultValue: "NG",
      },
      // e.g. "NG-LA"
      stateCode: {
        type: DataTypes.STRING(10),
        allowNull: false,
      },
      // e.g. "Lekki Phase 1"
      cityArea: {
        type: DataTypes.STRING(150),
        allowNull: false,
      },
      // Required for commercial (e.g. daytime_business); optional otherwise.
      operatingScheduleCode: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      // single_phase | three_phase | unknown
      buildingPowerPhase: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
    },
    {
      tableName: "property_details",
      timestamps: true,
    },
  );

  PropertyDetails.associate = (db) => {
    PropertyDetails.belongsTo(db.EnergyProfileRevision, {
      foreignKey: "profileRevisionId",
      as: "revision",
    });
  };

  return PropertyDetails;
};
