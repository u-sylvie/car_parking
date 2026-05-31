const jwt = require('jsonwebtoken');
const { query } = require('../database/db');
const { apiResponse } = require('../utils/helpers');
const logger = require('../utils/logger');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return apiResponse(res, 401, false, 'Access denied. No token provided.');
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const result = await query(
      'SELECT id, first_name, last_name, email, role, is_active FROM users WHERE id = $1',
      [decoded.id]
    );

    if (result.rows.length === 0) {
      return apiResponse(res, 401, false, 'Invalid token. User not found.');
    }

    const user = result.rows[0];
    if (!user.is_active) {
      return apiResponse(res, 401, false, 'Account is deactivated. Contact admin.');
    }

    req.user = {
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
      role: user.role,
    };

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return apiResponse(res, 401, false, 'Token expired. Please login again.');
    }
    if (error.name === 'JsonWebTokenError') {
      return apiResponse(res, 401, false, 'Invalid token.');
    }
    logger.error('Auth middleware error:', error);
    return apiResponse(res, 500, false, 'Authentication error.');
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return apiResponse(res, 401, false, 'Not authenticated.');
    }
    if (!roles.includes(req.user.role)) {
      return apiResponse(res, 403, false, `Access denied. Required role: ${roles.join(' or ')}.`);
    }
    next();
  };
};

module.exports = { authenticate, authorize };
