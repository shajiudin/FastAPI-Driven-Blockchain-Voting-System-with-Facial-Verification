'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('blockchain_votes', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      block_hash: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true
      },
      previous_block_hash: {
        type: Sequelize.STRING,
        allowNull: true
      },
      voter_id_hash: {
        type: Sequelize.STRING,
        allowNull: false
      },
      candidate_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'candidates',
          key: 'id'
        }
      },
      election_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'elections',
          key: 'id'
        }
      },
      timestamp_voted: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      },
      nonce: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      is_verified: {
        type: Sequelize.BOOLEAN,
        allowNull: true,
        defaultValue: true
      },
      merkle_root: {
        type: Sequelize.STRING,
        allowNull: true
      },
      block_index: {
        type: Sequelize.INTEGER,
        allowNull: false
      }
    });

    // Add indexes
    await queryInterface.addIndex('blockchain_votes', ['election_id']);
    await queryInterface.addIndex('blockchain_votes', ['candidate_id']);
    await queryInterface.addIndex('blockchain_votes', ['voter_id_hash']);
    await queryInterface.addIndex('blockchain_votes', ['block_hash']);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('blockchain_votes');
  }
};




