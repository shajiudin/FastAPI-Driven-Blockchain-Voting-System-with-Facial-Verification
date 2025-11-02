'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Create user_role enum
    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE user_role AS ENUM ('admin', 'voter');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // Create election_status enum
    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE election_status AS ENUM ('draft', 'active', 'completed');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS user_role CASCADE');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS election_status CASCADE');
  }
};




