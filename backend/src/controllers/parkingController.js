const { query } = require('../database/db');
const { apiResponse, getPagination } = require('../utils/helpers');
const logger = require('../utils/logger');

const createParking = async (req, res, next) => {
  try {
    const { code, name, totalSpaces, location, feePerHour } = req.body;

    const existing = await query('SELECT id FROM parkings WHERE code = $1', [code.toUpperCase()]);
    if (existing.rows.length > 0) {
      return apiResponse(res, 409, false, 'Parking code already exists.');
    }

    const result = await query(
      `INSERT INTO parkings (code, name, total_spaces, available_spaces, location, fee_per_hour)
       VALUES ($1, $2, $3, $3, $4, $5)
       RETURNING *`,
      [code.toUpperCase().trim(), name.trim(), totalSpaces, location.trim(), feePerHour]
    );

    const p = result.rows[0];
    logger.info(`Parking created: ${p.code} - ${p.name}`);

    return apiResponse(res, 201, true, 'Parking registered successfully.', formatParking(p));
  } catch (error) {
    next(error);
  }
};

const getAllParkings = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPagination(req.query.page, req.query.limit);
    const { search, available } = req.query;

    let whereClause = 'WHERE is_active = true';
    const params = [];
    let paramIdx = 1;

    if (search) {
      whereClause += ` AND (name ILIKE $${paramIdx} OR code ILIKE $${paramIdx} OR location ILIKE $${paramIdx})`;
      params.push(`%${search}%`);
      paramIdx++;
    }
    if (available === 'true') {
      whereClause += ` AND available_spaces > 0`;
    }

    const countResult = await query(`SELECT COUNT(*) FROM parkings ${whereClause}`, params);
    const total = parseInt(countResult.rows[0].count);

    const result = await query(
      `SELECT * FROM parkings ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`,
      [...params, limit, offset]
    );

    return apiResponse(res, 200, true, 'Parkings retrieved.',
      result.rows.map(formatParking),
      { total, page, limit, totalPages: Math.ceil(total / limit) }
    );
  } catch (error) {
    next(error);
  }
};

const getParkingById = async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM parkings WHERE id = $1 AND is_active = true', [req.params.id]);
    if (result.rows.length === 0) {
      return apiResponse(res, 404, false, 'Parking not found.');
    }
    return apiResponse(res, 200, true, 'Parking retrieved.', formatParking(result.rows[0]));
  } catch (error) {
    next(error);
  }
};

const updateParking = async (req, res, next) => {
  try {
    const { name, totalSpaces, location, feePerHour, isActive } = req.body;
    const { id } = req.params;

    const existing = await query('SELECT * FROM parkings WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return apiResponse(res, 404, false, 'Parking not found.');
    }

    const current = existing.rows[0];
    let newAvailable = current.available_spaces;
    if (totalSpaces !== undefined) {
      const diff = totalSpaces - current.total_spaces;
      newAvailable = Math.max(0, current.available_spaces + diff);
    }

    const result = await query(
      `UPDATE parkings SET
        name = COALESCE($1, name),
        total_spaces = COALESCE($2, total_spaces),
        available_spaces = $3,
        location = COALESCE($4, location),
        fee_per_hour = COALESCE($5, fee_per_hour),
        is_active = COALESCE($6, is_active),
        updated_at = NOW()
       WHERE id = $7 RETURNING *`,
      [name, totalSpaces, newAvailable, location, feePerHour, isActive, id]
    );

    logger.info(`Parking updated: ${result.rows[0].code}`);
    return apiResponse(res, 200, true, 'Parking updated.', formatParking(result.rows[0]));
  } catch (error) {
    next(error);
  }
};

const deleteParking = async (req, res, next) => {
  try {
    const result = await query(
      'UPDATE parkings SET is_active = false, updated_at = NOW() WHERE id = $1 RETURNING code',
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return apiResponse(res, 404, false, 'Parking not found.');
    }
    logger.info(`Parking deactivated: ${result.rows[0].code}`);
    return apiResponse(res, 200, true, 'Parking deactivated.');
  } catch (error) {
    next(error);
  }
};

const formatParking = (p) => ({
  id: p.id,
  code: p.code,
  name: p.name,
  totalSpaces: p.total_spaces,
  availableSpaces: p.available_spaces,
  occupiedSpaces: p.total_spaces - p.available_spaces,
  location: p.location,
  feePerHour: parseFloat(p.fee_per_hour),
  isActive: p.is_active,
  createdAt: p.created_at,
  updatedAt: p.updated_at,
});

module.exports = { createParking, getAllParkings, getParkingById, updateParking, deleteParking };
