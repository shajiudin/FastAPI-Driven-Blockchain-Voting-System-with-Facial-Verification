module.exports = (sequelize, DataTypes) => {
  const Candidate = sequelize.define('Candidate', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    election_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'elections',
        key: 'id'
      },
      onDelete: 'CASCADE'
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    image_url: {
      type: DataTypes.STRING,
      allowNull: true
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  }, {
    tableName: 'candidates',
    timestamps: false,
    createdAt: 'created_at',
    updatedAt: false
  });

  Candidate.associate = function(models) {
    Candidate.belongsTo(models.Election, {
      foreignKey: 'election_id',
      as: 'election'
    });
    Candidate.hasMany(models.BlockchainVote, {
      foreignKey: 'candidate_id',
      as: 'blockchain_votes'
    });
  };

  return Candidate;
};




