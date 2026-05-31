const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { registerEntry, registerExit, getAllEntries, getEntryByTicket } = require('../controllers/carEntryController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

/**
 * @swagger
 * tags:
 *   name: Car Entries
 *   description: Car entry and exit management
 */

/**
 * @swagger
 * /api/entries:
 *   post:
 *     summary: Register car entry (generate ticket)
 *     tags: [Car Entries]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [plateNumber, parkingCode]
 *             properties:
 *               plateNumber:
 *                 type: string
 *                 example: RAB 123 A
 *               parkingCode:
 *                 type: string
 *                 example: KGL-001
 *     responses:
 *       201:
 *         description: Car entry registered, ticket generated
 *       400:
 *         description: No available spaces
 *       404:
 *         description: Parking not found
 *       409:
 *         description: Vehicle already parked
 */
router.post('/', authenticate,
  [
    body('plateNumber').trim().notEmpty().withMessage('Plate number is required').isLength({ min: 2, max: 20 }),
    body('parkingCode').trim().notEmpty().withMessage('Parking code is required'),
  ],
  validate,
  registerEntry
);

/**
 * @swagger
 * /api/entries:
 *   get:
 *     summary: Get all car entries (paginated)
 *     tags: [Car Entries]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [parked, exited] }
 *       - in: query
 *         name: parkingCode
 *         schema: { type: string }
 *       - in: query
 *         name: plateNumber
 *         schema: { type: string }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Car entries list
 */
router.get('/', authenticate, getAllEntries);

/**
 * @swagger
 * /api/entries/ticket/{ticketNumber}:
 *   get:
 *     summary: Get entry by ticket number
 *     tags: [Car Entries]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: ticketNumber
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Entry found
 *       404:
 *         description: Ticket not found
 */
router.get('/ticket/:ticketNumber', authenticate, getEntryByTicket);

/**
 * @swagger
 * /api/entries/exit/{ticketNumber}:
 *   put:
 *     summary: Register car exit and generate bill
 *     tags: [Car Entries]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: ticketNumber
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Exit processed, bill generated
 *       404:
 *         description: Active ticket not found
 */
router.put('/exit/:ticketNumber', authenticate, registerExit);

module.exports = router;
