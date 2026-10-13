const mongoose = require('mongoose');

const isValidEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(String(email).toLowerCase());
};

const isValidPhone = (phone) => {
  const re = /^[\+]?[0-9\s\-().]{7,20}$/;
  return re.test(String(phone).trim());
};

const isValidObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === String(id);
};

const normalizeDate = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return '';
  const trimmed = dateStr.trim();
  const match = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!match) return trimmed;
  const year = match[1];
  const month = match[2].padStart(2, '0');
  const day = match[3].padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const normalizeTime = (timeStr) => {
  if (!timeStr || typeof timeStr !== 'string') return '';
  const trimmed = timeStr.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return trimmed;
  const hour = match[1].padStart(2, '0');
  const minute = match[2];
  return `${hour}:${minute}`;
};

const isValidDateFormat = (dateStr) => {
  if (typeof dateStr !== 'string') return false;
  const normalized = normalizeDate(dateStr);
  const match = normalized.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const d = new Date(normalized);
  return d instanceof Date && !isNaN(d.getTime());
};

const isValidTimeFormat = (timeStr) => {
  if (typeof timeStr !== 'string') return false;
  const normalized = normalizeTime(timeStr);
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(normalized);
};

const isPastDate = (dateStr) => {
  const normalized = normalizeDate(dateStr);
  const today = new Date().toISOString().split('T')[0];
  return normalized < today;
};

const escapeRegex = (string) => {
  if (typeof string !== 'string') return '';
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

module.exports = {
  isValidEmail,
  isValidPhone,
  isValidObjectId,
  normalizeDate,
  normalizeTime,
  isValidDateFormat,
  isValidTimeFormat,
  isPastDate,
  escapeRegex
};
