require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool } = require('./db');
const logger = require('../utils/logger');

const seed = async () => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Create admin user
    const adminPassword = await bcrypt.hash('Admin@1234', 12);
    await client.query(`
      INSERT INTO users (first_name, last_name, email, password, role)
      VALUES ('System', 'Admin', 'admin@xwzparking.rw', $1, 'admin')
      ON CONFLICT (email) DO NOTHING;
    `, [adminPassword]);

    // Create attendant user
    const attendantPassword = await bcrypt.hash('Attendant@1234', 12);
    await client.query(`
      INSERT INTO users (first_name, last_name, email, password, role)
      VALUES ('John', 'Doe', 'attendant@xwzparking.rw', $1, 'attendant')
      ON CONFLICT (email) DO NOTHING;
    `, [attendantPassword]);

    // Create sample parkings
    const parkings = [
      { code: 'KGL-001', name: 'Kigali City Center Parking', spaces: 100, location: 'KN 4 Ave, Kigali City Center', fee: 500 },
      { code: 'KGL-002', name: 'Nyarugenge Parking', spaces: 50, location: 'Nyarugenge District, Kigali', fee: 300 },
      { code: 'KGL-003', name: 'Remera Parking Zone', spaces: 75, location: 'Remera, Gasabo District', fee: 400 },
      { code: 'KGL-004', name: 'Kimironko Market Parking', spaces: 60, location: 'Kimironko, Gasabo District', fee: 250 },
    ];

    for (const p of parkings) {
      await client.query(`
        INSERT INTO parkings (code, name, total_spaces, available_spaces, location, fee_per_hour)
        VALUES ($1, $2, $3, $3, $4, $5)
        ON CONFLICT (code) DO NOTHING;
      `, [p.code, p.name, p.spaces, p.location, p.fee]);
    }

    await client.query('COMMIT');
    logger.info('✅ Database seeded successfully');
    logger.info('Admin credentials: admin@xwzparking.rw / Admin@1234');
    logger.info('Attendant credentials: attendant@xwzparking.rw / Attendant@1234');
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('❌ Seeding failed:', error.message);
    throw error;
  } finally {
    client.release();
  }
};

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    logger.error(err);
    process.exit(1);
  });
