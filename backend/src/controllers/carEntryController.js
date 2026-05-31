const { query, getClient } = require('../database/db');
const { apiResponse, getPagination, generateTicketNumber, calculateChargedAmount, formatDuration } = require('../utils/helpers');
const logger = require('../utils/logger');

const registerEntry = async (req, res, next) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');
    const { plateNumber, parkingCode } = req.body;

    // Check parking exists and has space
    const parkingResult = await client.query(
      'SELECT * FROM parkings WHERE code = $1 AND is_active = true FOR UPDATE',
      [parkingCode.toUpperCase()]
    );
    if (parkingResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return apiResponse(res, 404, false, 'Parking not found.');
    }

    const parking = parkingResult.rows[0];
    if (parking.available_spaces <= 0) {
      await client.query('ROLLBACK');
      return apiResponse(res, 400, false, 'No available spaces in this parking.');
    }

    // Check if car is already parked
    const activeEntry = await client.query(
      "SELECT id FROM car_entries WHERE plate_number = $1 AND status = 'parked'",
      [plateNumber.toUpperCase()]
    );
    if (activeEntry.rows.length > 0) {
      await client.query('ROLLBACK');
      return apiResponse(res, 409, false, 'This vehicle is already parked.');
    }

    const ticketNumber = generateTicketNumber();

    const entryResult = await client.query(
      `INSERT INTO car_entries (plate_number, parking_code, ticket_number, attendant_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [plateNumber.toUpperCase().trim(), parkingCode.toUpperCase(), ticketNumber, req.user.id]
    );

    // Decrement available spaces
    await client.query(
      'UPDATE parkings SET available_spaces = available_spaces - 1, updated_at = NOW() WHERE code = $1',
      [parkingCode.toUpperCase()]
    );

    await client.query('COMMIT');

    const entry = entryResult.rows[0];
    logger.info(`Car entry: ${entry.plate_number} at ${parkingCode} - Ticket: ${ticketNumber}`);

    return apiResponse(res, 201, true, 'Car entry registered. Ticket generated.', {
      ticket: {
        ticketNumber: entry.ticket_number,
        plateNumber: entry.plate_number,
        parkingCode: entry.parking_code,
        parkingName: parking.name,
        parkingLocation: parking.location,
        feePerHour: parseFloat(parking.fee_per_hour),
        entryDateTime: entry.entry_date_time,
        status: entry.status,
        id: entry.id,
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

const registerExit = async (req, res, next) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');
    const { ticketNumber } = req.params;

    const entryResult = await client.query(
      `SELECT ce.*, p.fee_per_hour, p.name as parking_name, p.location as parking_location
       FROM car_entries ce
       JOIN parkings p ON p.code = ce.parking_code
       WHERE ce.ticket_number = $1 AND ce.status = 'parked'
       FOR UPDATE`,
      [ticketNumber.toUpperCase()]
    );

    if (entryResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return apiResponse(res, 404, false, 'Active ticket not found.');
    }

    const entry = entryResult.rows[0];
    const exitDateTime = new Date();
    const chargedAmount = calculateChargedAmount(entry.entry_date_time, exitDateTime, entry.fee_per_hour);
    const duration = formatDuration(entry.entry_date_time, exitDateTime);

    const updatedEntry = await client.query(
      `UPDATE car_entries SET
        exit_date_time = $1,
        charged_amount = $2,
        status = 'exited',
        updated_at = NOW()
       WHERE id = $3 RETURNING *`,
      [exitDateTime, chargedAmount, entry.id]
    );

    // Increment available spaces
    await client.query(
      'UPDATE parkings SET available_spaces = available_spaces + 1, updated_at = NOW() WHERE code = $1',
      [entry.parking_code]
    );

    await client.query('COMMIT');

    logger.info(`Car exit: ${entry.plate_number} from ${entry.parking_code} - Charged: ${chargedAmount} RWF`);

    return apiResponse(res, 200, true, 'Car exit processed. Bill generated.', {
      bill: {
        ticketNumber: entry.ticket_number,
        plateNumber: entry.plate_number,
        parkingCode: entry.parking_code,
        parkingName: entry.parking_name,
        parkingLocation: entry.parking_location,
        entryDateTime: entry.entry_date_time,
        exitDateTime,
        duration,
        feePerHour: parseFloat(entry.fee_per_hour),
        chargedAmount,
        currency: 'RWF',
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

const getAllEntries = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPagination(req.query.page, req.query.limit);
    const { status, parkingCode, plateNumber, search } = req.query;

    let whereClause = 'WHERE 1=1';
    const params = [];
    let paramIdx = 1;

    if (status) { whereClause += ` AND ce.status = $${paramIdx++}`; params.push(status); }
    if (parkingCode) { whereClause += ` AND ce.parking_code = $${paramIdx++}`; params.push(parkingCode.toUpperCase()); }
    if (plateNumber) { whereClause += ` AND ce.plate_number ILIKE $${paramIdx++}`; params.push(`%${plateNumber}%`); }
    if (search) {
      whereClause += ` AND (ce.plate_number ILIKE $${paramIdx} OR ce.ticket_number ILIKE $${paramIdx} OR ce.parking_code ILIKE $${paramIdx})`;
      params.push(`%${search}%`);
      paramIdx++;
    }

    const countResult = await query(
      `SELECT COUNT(*) FROM car_entries ce ${whereClause}`, params
    );
    const total = parseInt(countResult.rows[0].count);

    const result = await query(
      `SELECT ce.*, p.name as parking_name, p.location as parking_location, p.fee_per_hour,
              u.first_name as attendant_first, u.last_name as attendant_last
       FROM car_entries ce
       LEFT JOIN parkings p ON p.code = ce.parking_code
       LEFT JOIN users u ON u.id = ce.attendant_id
       ${whereClause}
       ORDER BY ce.entry_date_time DESC
       LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`,
      [...params, limit, offset]
    );

    return apiResponse(res, 200, true, 'Car entries retrieved.',
      result.rows.map(formatEntry),
      { total, page, limit, totalPages: Math.ceil(total / limit) }
    );
  } catch (error) {
    next(error);
  }
};

const getEntryByTicket = async (req, res, next) => {
  try {
    const result = await query(
      `SELECT ce.*, p.name as parking_name, p.location as parking_location, p.fee_per_hour
       FROM car_entries ce
       LEFT JOIN parkings p ON p.code = ce.parking_code
       WHERE ce.ticket_number = $1`,
      [req.params.ticketNumber.toUpperCase()]
    );
    if (result.rows.length === 0) {
      return apiResponse(res, 404, false, 'Ticket not found.');
    }
    return apiResponse(res, 200, true, 'Entry retrieved.', formatEntry(result.rows[0]));
  } catch (error) {
    next(error);
  }
};

const formatEntry = (e) => ({
  id: e.id,
  plateNumber: e.plate_number,
  parkingCode: e.parking_code,
  parkingName: e.parking_name,
  parkingLocation: e.parking_location,
  feePerHour: e.fee_per_hour ? parseFloat(e.fee_per_hour) : null,
  ticketNumber: e.ticket_number,
  entryDateTime: e.entry_date_time,
  exitDateTime: e.exit_date_time,
  chargedAmount: parseFloat(e.charged_amount),
  status: e.status,
  attendant: e.attendant_first ? `${e.attendant_first} ${e.attendant_last}` : null,
  createdAt: e.created_at,
});

module.exports = { registerEntry, registerExit, getAllEntries, getEntryByTicket };
