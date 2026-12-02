const {
  PROFILE_STATUS,
  MIN_CALCULATOR_STEP,
} = require("../constants/energyCalculator");

// A customer's calculator session. Lets them save and resume; the actual inputs
// live on revisions so a submitted quote keeps its original requirements.
module.exports = (sequelize, DataTypes) => {
  const EnergyProfile = sequelize.define(
    "EnergyProfile",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      customerId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      // Optional label, e.g. "My Lagos Apartment".
      name: {
        type: DataTypes.STRING(150),
        allowNull: true,
      },
      // draft | completed | archived — validated in the app layer.
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: PROFILE_STATUS.DRAFT,
      },
      // Calculator step 1..3 (DB CHECK enforces the range).
      currentStep: {
        type: DataTypes.SMALLINT,
        allowNull: false,
        defaultValue: MIN_CALCULATOR_STEP,
      },
    },
    {
      tableName: "energy_profiles",
      timestamps: true,
    },
  );

  EnergyProfile.associate = (db) => {
    EnergyProfile.belongsTo(db.User, {
      foreignKey: "customerId",
      as: "customer",
    });
    EnergyProfile.hasMany(db.EnergyProfileRevision, {
      foreignKey: "energyProfileId",
      as: "revisions",
    });
  };

  return EnergyProfile;
};
