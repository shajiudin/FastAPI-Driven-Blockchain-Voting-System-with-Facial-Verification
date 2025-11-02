module.exports = (sequelize, DataTypes) => {
  const BlockchainVote = sequelize.define('BlockchainVote', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    block_hash: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    previous_block_hash: {
      type: DataTypes.STRING,
      allowNull: true
    },
    voter_id_hash: {
      type: DataTypes.STRING,
      allowNull: false
    },
    candidate_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'candidates',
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
    timestamp_voted: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    nonce: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    is_verified: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: true
    },
    merkle_root: {
      type: DataTypes.STRING,
      allowNull: true
    },
    block_index: {
      type: DataTypes.INTEGER,
      allowNull: false
    }
  }, {
    tableName: 'blockchain_votes',
    timestamps: false
  });

  BlockchainVote.associate = function(models) {
    BlockchainVote.belongsTo(models.Candidate, {
      foreignKey: 'candidate_id',
      as: 'candidate'
    });
    BlockchainVote.belongsTo(models.Election, {
      foreignKey: 'election_id',
      as: 'election'
    });
  };

  return BlockchainVote;
};




