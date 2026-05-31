const bcrypt = require('bcryptjs');
const { query } = require('../database/db');
const { apiResponse, getPagination } = require('../utils/helpers');
const logger = require('../utils/logger');

const getAllUsers = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPagination(req.query.page, req.query.limit);
    const { role, search } = req.query;

    let whereClause = 'WHERE 1=1';
    const params = [];
    let paramIdx = 1;

    if (role) {
      whereClause += ` AND role = $${paramIdx++}`;
      params.push(role);
    }
    if (search) {
      whereClause += ` AND (first_name ILIKE $${paramIdx} OR last_name ILIKE $${paramIdx} OR email ILIKE $${paramIdx})`;
      params.push(`%${search}%`);
      paramIdx++;
    }

    const countResult = await query(`SELECT COUNT(*) FROM users ${whereClause}`, params);
    const total = parseInt(countResult.rows[0].count);

    const result = await query(
      `SELECT id, first_name, last_name, email, role, is_active, created_at
       FROM users ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`,
      [...params, limit, offset]
    );

    return apiResponse(res, 200, true, 'Users retrieved.', 
      result.rows.map(u => ({
        id: u.id, firstName: u.first_name, lastName: u.last_name,
        email: u.email, role: u.role, isActive: u.is_active, createdAt: u.created_at,
      })),
      { total, page, limit, totalPages: Math.ceil(total / limit) }
    );
  } catch (error) {
    next(error);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const result = await query(
      'SELECT id, first_name, last_name, email, role, is_active, created_at FROM users WHERE id = $1',
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return apiResponse(res, 404, false, 'User not found.');
    }
    const u = result.rows[0];
    return apiResponse(res, 200, true, 'User retrieved.', {
      id: u.id, firstName: u.first_name, lastName: u.last_name,
      email: u.email, role: u.role, isActive: u.is_active, createdAt: u.created_at,
    });
  } catch (error) {
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const { firstName, lastName, role, isActive } = req.body;
    const { id } = req.params;

    const existing = await query('SELECT id FROM users WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return apiResponse(res, 404, false, 'User not found.');
    }

    const result = await query(
      `UPDATE users SET
        first_name = COALESCE($1, first_name),
        last_name = COALESCE($2, last_name),
        role = COALESCE($3, role),
        is_active = COALESCE($4, is_active),
        updated_at = NOW()
       WHERE id = $5
       RETURNING id, first_name, last_name, email, role, is_active`,
      [firstName, lastName, role, isActive, id]
    );

    const u = result.rows[0];
    logger.info(`User updated: ${u.email}`);
    return apiResponse(res, 200, true, 'User updated.', {
      id: u.id, firstName: u.first_name, lastName: u.last_name,
      email: u.email, role: u.role, isActive: u.is_active,
    });
  } catch (error) {
    next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const result = await query(
      'UPDATE users SET is_active = false, updated_at = NOW() WHERE id = $1 RETURNING id, email',
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return apiResponse(res, 404, false, 'User not found.');
    }
    logger.info(`User deactivated: ${result.rows[0].email}`);
    return apiResponse(res, 200, true, 'User deactivated successfully.');
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllUsers, getUserById, updateUser, deleteUser };
