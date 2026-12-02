// Versions the calculator inputs. Once frozen (on quote submission), further
// customer edits create a new revision, so a submitted quote keeps its inputs.
module.exports = (sequelize, DataTypes) => {
  const EnergyProfileRevision = sequelize.define(
    "EnergyProfileRevision",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      energyProfileId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      // Starts at 1, increments per profile (see the composite unique index).
      revisionNumber: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      // Non-null once the inputs are locked; frozen revisions are read-only.
      frozenAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      tableName: "energy_profile_revisions",
      timestamps: true,
      indexes: [
        { unique: true, fields: ["energyProfileId", "revisionNumber"] },
      ],
    },
  );

  EnergyProfileRevision.associate = (db) => {
    EnergyProfileRevision.belongsTo(db.EnergyProfile, {
      foreignKey: "energyProfileId",
      as: "profile",
    });
    EnergyProfileRevision.hasOne(db.PropertyDetails, {
      foreignKey: "profileRevisionId",
      as: "propertyDetails",
    });
    EnergyProfileRevision.hasMany(db.ApplianceLoad, {
      foreignKey: "profileRevisionId",
      as: "loads",
    });
    EnergyProfileRevision.hasMany(db.EnergyCalculation, {
      foreignKey: "profileRevisionId",
      as: "calculations",
    });
  };

  return EnergyProfileRevision;
};
