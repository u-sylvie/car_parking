const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { createParking, getAllParkings, getParkingById, updateParking, deleteParking } = require('../controllers/parkingController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

/**
 * @swagger
 * tags:
 *   name: Parkings
 *   description: Parking management
 */

/**
 * @swagger
 * /api/parkings:
 *   post:
 *     summary: Register a new parking (Admin only)
 *     tags: [Parkings]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code, name, totalSpaces, location, feePerHour]
 *             properties:
 *               code: { type: string, example: KGL-005 }
 *               name: { type: string, example: Kacyiru Parking }
 *               totalSpaces: { type: integer, example: 80 }
 *               location: { type: string, example: Kacyiru, Gasabo District }
 *               feePerHour: { type: number, example: 500 }
 *     responses:
 *       201:
 *         description: Parking created
 *       409:
 *         description: Code already exists
 */
router.post('/', authenticate, authorize('admin'),
  [
    body('code').trim().notEmpty().withMessage('Parking code is required').isLength({ min: 2, max: 20 }),
    body('name').trim().notEmpty().withMessage('Parking name is required').isLength({ min: 3, max: 200 }),
    body('totalSpaces').isInt({ min: 1 }).withMessage('Total spaces must be a positive integer'),
    body('location').trim().notEmpty().withMessage('Location is required').isLength({ min: 3, max: 300 }),
    body('feePerHour').isFloat({ min: 0 }).withMessage('Fee per hour must be a non-negative number'),
  ],
  validate,
  createParking
);

/**
 * @swagger
 * /api/parkings:
 *   get:
 *     summary: Get all parkings (paginated)
 *     tags: [Parkings]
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
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: available
 *         schema: { type: boolean }
 *     responses:
 *       200:
 *         description: Parkings list
 */
router.get('/', authenticate, getAllParkings);

/**
 * @swagger
 * /api/parkings/{id}:
 *   get:
 *     summary: Get parking by ID
 *     tags: [Parkings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Parking found
 *       404:
 *         description: Not found
 */
router.get('/:id', authenticate, getParkingById);

/**
 * @swagger
 * /api/parkings/{id}:
 *   put:
 *     summary: Update parking (Admin only)
 *     tags: [Parkings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               totalSpaces: { type: integer }
 *               location: { type: string }
 *               feePerHour: { type: number }
 *               isActive: { type: boolean }
 *     responses:
 *       200:
 *         description: Parking updated
 */
router.put('/:id', authenticate, authorize('admin'),
  [
    body('name').optional().trim().isLength({ min: 3, max: 200 }),
    body('totalSpaces').optional().isInt({ min: 1 }),
    body('location').optional().trim().isLength({ min: 3, max: 300 }),
    body('feePerHour').optional().isFloat({ min: 0 }),
    body('isActive').optional().isBoolean(),
  ],
  validate,
  updateParking
);

/**
 * @swagger
 * /api/parkings/{id}:
 *   delete:
 *     summary: Deactivate parking (Admin only)
 *     tags: [Parkings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Parking deactivated
 */
router.delete('/:id', authenticate, authorize('admin'), deleteParking);

module.exports = router;
