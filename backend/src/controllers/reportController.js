const { query } = require('../database/db');
const { apiResponse, getPagination } = require('../utils/helpers');
const logger = require('../utils/logger');

// Report 1: All outgoing cars with total amount charged between two datetimes
const getOutgoingReport = async (req, res, next) => {
  try {
    const { startDate, endDate, parkingCode } = req.query;
    const { page, limit, offset } = getPagination(req.query.page, req.query.limit);

    if (!startDate || !endDate) {
      return apiResponse(res, 400, false, 'startDate and endDate are required.');
    }

    let whereClause = `WHERE ce.status = 'exited' AND ce.exit_date_time BETWEEN $1 AND $2`;
    const params = [new Date(startDate), new Date(endDate)];
    let paramIdx = 3;

    if (parkingCode) {
      whereClause += ` AND ce.parking_code = $${paramIdx++}`;
      params.push(parkingCode.toUpperCase());
    }

    const summaryResult = await query(
      `SELECT COUNT(*) as total_cars, COALESCE(SUM(charged_amount), 0) as total_revenue
       FROM car_entries ce ${whereClause}`,
      params
    );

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
       ORDER BY ce.exit_date_time DESC
       LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`,
      [...params, limit, offset]
    );

    const summary = summaryResult.rows[0];

    return apiResponse(res, 200, true, 'Outgoing report generated.',
      result.rows.map(formatReportEntry),
      {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        summary: {
          totalCars: parseInt(summary.total_cars),
          totalRevenue: parseFloat(summary.total_revenue),
          currency: 'RWF',
          startDate,
          endDate,
        },
      }
    );
  } catch (error) {
    next(error);
  }
};

// Report 2: All entered cars between two datetimes
const getEnteredCarsReport = async (req, res, next) => {
  try {
    const { startDate, endDate, parkingCode } = req.query;
    const { page, limit, offset } = getPagination(req.query.page, req.query.limit);

    if (!startDate || !endDate) {
      return apiResponse(res, 400, false, 'startDate and endDate are required.');
    }

    let whereClause = `WHERE ce.entry_date_time BETWEEN $1 AND $2`;
    const params = [new Date(startDate), new Date(endDate)];
    let paramIdx = 3;

    if (parkingCode) {
      whereClause += ` AND ce.parking_code = $${paramIdx++}`;
      params.push(parkingCode.toUpperCase());
    }

    const countResult = await query(
      `SELECT COUNT(*) FROM car_entries ce ${whereClause}`, params
    );
    const total = parseInt(countResult.rows[0].count);

    const summaryResult = await query(
      `SELECT 
        COUNT(*) as total_entries,
        COUNT(CASE WHEN status = 'parked' THEN 1 END) as currently_parked,
        COUNT(CASE WHEN status = 'exited' THEN 1 END) as exited
       FROM car_entries ce ${whereClause}`,
      params
    );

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

    const summary = summaryResult.rows[0];

    return apiResponse(res, 200, true, 'Entered cars report generated.',
      result.rows.map(formatReportEntry),
      {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        summary: {
          totalEntries: parseInt(summary.total_entries),
          currentlyParked: parseInt(summary.currently_parked),
          exited: parseInt(summary.exited),
          startDate,
          endDate,
        },
      }
    );
  } catch (error) {
    next(error);
  }
};

// Dashboard stats
const getDashboardStats = async (req, res, next) => {
  try {
    const [parkingStats, entryStats, revenueStats, recentEntries] = await Promise.all([
      query(`SELECT COUNT(*) as total, SUM(total_spaces) as total_spaces, SUM(available_spaces) as available_spaces FROM parkings WHERE is_active = true`),
      query(`SELECT COUNT(*) as total_entries, COUNT(CASE WHEN status = 'parked' THEN 1 END) as currently_parked FROM car_entries`),
      query(`SELECT COALESCE(SUM(charged_amount), 0) as total_revenue, COUNT(*) as total_exits FROM car_entries WHERE status = 'exited' AND exit_date_time >= NOW() - INTERVAL '30 days'`),
      query(`SELECT ce.plate_number, ce.parking_code, ce.entry_date_time, ce.status, ce.ticket_number, p.name as parking_name FROM car_entries ce LEFT JOIN parkings p ON p.code = ce.parking_code ORDER BY ce.entry_date_time DESC LIMIT 5`),
    ]);

    return apiResponse(res, 200, true, 'Dashboard stats retrieved.', {
      parkings: {
        total: parseInt(parkingStats.rows[0].total),
        totalSpaces: parseInt(parkingStats.rows[0].total_spaces) || 0,
        availableSpaces: parseInt(parkingStats.rows[0].available_spaces) || 0,
        occupiedSpaces: (parseInt(parkingStats.rows[0].total_spaces) || 0) - (parseInt(parkingStats.rows[0].available_spaces) || 0),
      },
      entries: {
        total: parseInt(entryStats.rows[0].total_entries),
        currentlyParked: parseInt(entryStats.rows[0].currently_parked),
      },
      revenue: {
        last30Days: parseFloat(revenueStats.rows[0].total_revenue),
        totalExits: parseInt(revenueStats.rows[0].total_exits),
        currency: 'RWF',
      },
      recentEntries: recentEntries.rows.map(e => ({
        plateNumber: e.plate_number,
        parkingCode: e.parking_code,
        parkingName: e.parking_name,
        entryDateTime: e.entry_date_time,
        status: e.status,
        ticketNumber: e.ticket_number,
      })),
    });
  } catch (error) {
    next(error);
  }
};

const formatReportEntry = (e) => ({
  id: e.id,
  plateNumber: e.plate_number,
  parkingCode: e.parking_code,
  parkingName: e.parking_name,
  parkingLocation: e.parking_location,
  ticketNumber: e.ticket_number,
  entryDateTime: e.entry_date_time,
  exitDateTime: e.exit_date_time,
  chargedAmount: parseFloat(e.charged_amount),
  status: e.status,
  attendant: e.attendant_first ? `${e.attendant_first} ${e.attendant_last}` : null,
});

module.exports = { getOutgoingReport, getEnteredCarsReport, getDashboardStats };
