/**
 * Generates a unique appointment reference code in the format: MC-YYYY-XXXXXX
 * Example: MC-2026-000123
 */
const generateAppointmentReference = () => {
  const currentYear = new Date().getFullYear();
  const randomNum = Math.floor(100000 + Math.random() * 900000);
  return `MC-${currentYear}-${randomNum}`;
};

module.exports = {
  generateAppointmentReference
};
