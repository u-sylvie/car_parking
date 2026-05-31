const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'XWZ Parking Management System API',
      version: '1.0.0',
      description: `
## XWZ LTD - Car Parking Management System

A comprehensive REST API for managing car parking operations in Kigali, Rwanda.

### Features
- User authentication with JWT
- Role-based access control (Admin, Attendant)
- Parking space management
- Car entry/exit tracking
- Automated billing
- Real-time reporting

### Authentication
Use the \`/api/auth/login\` endpoint to get a JWT token, then include it in the Authorization header:
\`Authorization: Bearer <token>\`
      `,
      contact: {
        name: 'XWZ LTD Support',
        email: 'support@xwzparking.rw',
      },
    },
    servers: [
      {
        url: 'http://localhost:5000',
        description: 'Development Server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            email: { type: 'string', format: 'email' },
            role: { type: 'string', enum: ['admin', 'attendant'] },
            isActive: { type: 'boolean' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Parking: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            code: { type: 'string' },
            name: { type: 'string' },
            totalSpaces: { type: 'integer' },
            availableSpaces: { type: 'integer' },
            location: { type: 'string' },
            feePerHour: { type: 'number' },
            isActive: { type: 'boolean' },
          },
        },
        CarEntry: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            plateNumber: { type: 'string' },
            parkingCode: { type: 'string' },
            entryDateTime: { type: 'string', format: 'date-time' },
            exitDateTime: { type: 'string', format: 'date-time', nullable: true },
            chargedAmount: { type: 'number' },
            ticketNumber: { type: 'string' },
            status: { type: 'string', enum: ['parked', 'exited'] },
          },
        },
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string' },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/routes/*.js'],
};

module.exports = swaggerJsdoc(options);
