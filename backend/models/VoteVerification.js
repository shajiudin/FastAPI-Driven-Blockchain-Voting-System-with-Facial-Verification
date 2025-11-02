module.exports = (sequelize, DataTypes) => {
  const VoteVerification = sequelize.define('VoteVerification', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    voter_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    election_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'elections',
        key: 'id'
      }
    },
    has_voted: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: true
    },
    voted_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  }, {
    tableName: 'vote_verification',
    timestamps: false,
    indexes: [
      {
        unique: true,
        fields: ['voter_id', 'election_id']
      }
    ]
  });

  VoteVerification.associate = function(models) {
    VoteVerification.belongsTo(models.User, {
      foreignKey: 'voter_id',
      as: 'voter'
    });
    VoteVerification.belongsTo(models.Election, {
      foreignKey: 'election_id',
      as: 'election'
    });
  };

  return VoteVerification;
};




