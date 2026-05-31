const express = require('express');
const router = express.Router();
const { getOutgoingReport, getEnteredCarsReport, getDashboardStats } = require('../controllers/reportController');
const { authenticate, authorize } = require('../middleware/auth');

/**
 * @swagger
 * tags:
 *   name: Reports
 *   description: Reporting and analytics
 */

/**
 * @swagger
 * /api/reports/dashboard:
 *   get:
 *     summary: Get dashboard statistics
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard stats
 */
router.get('/dashboard', authenticate, getDashboardStats);

/**
 * @swagger
 * /api/reports/outgoing:
 *   get:
 *     summary: Report - All outgoing cars with total charged amount between two datetimes
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema: { type: string, format: date-time }
 *         example: "2024-01-01T00:00:00Z"
 *       - in: query
 *         name: endDate
 *         required: true
 *         schema: { type: string, format: date-time }
 *         example: "2024-12-31T23:59:59Z"
 *       - in: query
 *         name: parkingCode
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *     responses:
 *       200:
 *         description: Outgoing cars report with total revenue
 *       400:
 *         description: Missing date parameters
 */
router.get('/outgoing', authenticate, getOutgoingReport);

/**
 * @swagger
 * /api/reports/entered:
 *   get:
 *     summary: Report - All entered cars between two datetimes
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema: { type: string, format: date-time }
 *         example: "2024-01-01T00:00:00Z"
 *       - in: query
 *         name: endDate
 *         required: true
 *         schema: { type: string, format: date-time }
 *         example: "2024-12-31T23:59:59Z"
 *       - in: query
 *         name: parkingCode
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *     responses:
 *       200:
 *         description: Entered cars report
 *       400:
 *         description: Missing date parameters
 */
router.get('/entered', authenticate, getEnteredCarsReport);

module.exports = router;
