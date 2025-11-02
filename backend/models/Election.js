module.exports = (sequelize, DataTypes) => {
  const Election = sequelize.define('Election', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    status: {
      type: DataTypes.ENUM('draft', 'active', 'completed'),
      allowNull: false,
      defaultValue: 'draft'
    },
    start_date: {
      type: DataTypes.DATE,
      allowNull: true
    },
    end_date: {
      type: DataTypes.DATE,
      allowNull: true
    },
    created_by: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  }, {
    tableName: 'elections',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  Election.associate = function(models) {
    Election.belongsTo(models.User, {
      foreignKey: 'created_by',
      as: 'creator'
    });
    Election.hasMany(models.Candidate, {
      foreignKey: 'election_id',
      as: 'candidates',
      onDelete: 'CASCADE'
    });
    Election.hasMany(models.BlockchainVote, {
      foreignKey: 'election_id',
      as: 'blockchain_votes'
    });
    Election.hasMany(models.VoteVerification, {
      foreignKey: 'election_id',
      as: 'vote_verifications'
    });
  };

  return Election;
};




