const { v4: uuidv4 } = require('uuid');

/**
 * Generate a unique ticket number for car entry
 */
const generateTicketNumber = () => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `TKT-${timestamp}-${random}`;
};

/**
 * Calculate parking duration in hours (decimal)
 */
const calculateDurationHours = (entryDateTime, exitDateTime) => {
  const entry = new Date(entryDateTime);
  const exit = new Date(exitDateTime);
  const diffMs = exit - entry;
  const diffHours = diffMs / (1000 * 60 * 60);
  return Math.max(diffHours, 0);
};

/**
 * Calculate charged amount based on duration and fee per hour
 * Minimum charge: 1 hour
 */
const calculateChargedAmount = (entryDateTime, exitDateTime, feePerHour) => {
  const hours = calculateDurationHours(entryDateTime, exitDateTime);
  const billableHours = Math.ceil(hours); // Round up to nearest hour
  const amount = billableHours * parseFloat(feePerHour);
  return parseFloat(amount.toFixed(2));
};

/**
 * Format duration into human-readable string
 */
const formatDuration = (entryDateTime, exitDateTime) => {
  const entry = new Date(entryDateTime);
  const exit = new Date(exitDateTime);
  const diffMs = exit - entry;

  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);

  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
};

/**
 * Standard API response format
 */
const apiResponse = (res, statusCode, success, message, data = null, meta = null) => {
  const response = { success, message };
  if (data !== null) response.data = data;
  if (meta !== null) response.meta = meta;
  return res.status(statusCode).json(response);
};

/**
 * Pagination helper
 */
const getPagination = (page, limit) => {
  const pageNum = Math.max(parseInt(page) || 1, 1);
  const limitNum = Math.min(Math.max(parseInt(limit) || 10, 1), 100);
  const offset = (pageNum - 1) * limitNum;
  return { page: pageNum, limit: limitNum, offset };
};

module.exports = {
  generateTicketNumber,
  calculateDurationHours,
  calculateChargedAmount,
  formatDuration,
  apiResponse,
  getPagination,
};
