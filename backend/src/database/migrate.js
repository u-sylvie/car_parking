require('dotenv').config();
const { pool } = require('./db');
const logger = require('../utils/logger');

const createTables = async () => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL DEFAULT 'attendant' CHECK (role IN ('admin', 'attendant')),
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    // Parkings table
    await client.query(`
      CREATE TABLE IF NOT EXISTS parkings (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        code VARCHAR(20) UNIQUE NOT NULL,
        name VARCHAR(200) NOT NULL,
        total_spaces INTEGER NOT NULL CHECK (total_spaces > 0),
        available_spaces INTEGER NOT NULL CHECK (available_spaces >= 0),
        location VARCHAR(300) NOT NULL,
        fee_per_hour DECIMAL(10,2) NOT NULL CHECK (fee_per_hour >= 0),
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    // Car entries table
    await client.query(`
      CREATE TABLE IF NOT EXISTS car_entries (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        plate_number VARCHAR(20) NOT NULL,
        parking_code VARCHAR(20) NOT NULL REFERENCES parkings(code) ON UPDATE CASCADE,
        entry_date_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        exit_date_time TIMESTAMP WITH TIME ZONE DEFAULT NULL,
        charged_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        ticket_number VARCHAR(50) UNIQUE NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'parked' CHECK (status IN ('parked', 'exited')),
        attendant_id UUID REFERENCES users(id),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    // Indexes for performance
    await client.query(`CREATE INDEX IF NOT EXISTS idx_car_entries_plate ON car_entries(plate_number);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_car_entries_parking_code ON car_entries(parking_code);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_car_entries_status ON car_entries(status);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_car_entries_entry_dt ON car_entries(entry_date_time);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_car_entries_exit_dt ON car_entries(exit_date_time);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);`);

    await client.query('COMMIT');
    logger.info('✅ Database migration completed successfully');
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('❌ Migration failed:', error.message);
    throw error;
  } finally {
    client.release();
  }
};

createTables()
  .then(() => {
    logger.info('Migration done');
    process.exit(0);
  })
  .catch((err) => {
    logger.error('Migration error:', err);
    process.exit(1);
  });
