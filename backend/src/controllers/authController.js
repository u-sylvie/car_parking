const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../database/db');
const { apiResponse } = require('../utils/helpers');
const logger = require('../utils/logger');

const register = async (req, res, next) => {
  try {
    const { firstName, lastName, email, password } = req.body;
    // Public registration always creates attendants — admins are promoted via Users page
    const role = 'attendant';

    // Check if email exists
    const existing = await query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (existing.rows.length > 0) {
      return apiResponse(res, 409, false, 'Email already registered.');
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const result = await query(
      `INSERT INTO users (first_name, last_name, email, password, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, first_name, last_name, email, role, created_at`,
      [firstName.trim(), lastName.trim(), email.toLowerCase().trim(), hashedPassword, role]
    );

    const user = result.rows[0];
    logger.info(`New user registered: ${user.email} (${user.role})`);

    return apiResponse(res, 201, true, 'User registered successfully.', {
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
      role: user.role,
      createdAt: user.created_at,
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const result = await query(
      'SELECT * FROM users WHERE email = $1 AND is_active = true',
      [email.toLowerCase().trim()]
    );

    if (result.rows.length === 0) {
      return apiResponse(res, 401, false, 'Invalid email or password.');
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return apiResponse(res, 401, false, 'Invalid email or password.');
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    logger.info(`User logged in: ${user.email}`);

    return apiResponse(res, 200, true, 'Login successful.', {
      token,
      user: {
        id: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getProfile = async (req, res, next) => {
  try {
    const result = await query(
      'SELECT id, first_name, last_name, email, role, is_active, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    const user = result.rows[0];
    return apiResponse(res, 200, true, 'Profile retrieved.', {
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
      role: user.role,
      isActive: user.is_active,
      createdAt: user.created_at,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, getProfile };
