const { TIMEZONE } = require('../config/constants');

const istDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Returns YYYY-MM-DD in Asia/Kolkata timezone.
 * @param {Date|string|number} input
 * @returns {string}
 */
function toISTDateString(input = new Date()) {
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    return input.trim();
  }
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid date input: ${input}`);
  }
  return istDateFormatter.format(date);
}

/**
 * Parses a YYYY-MM-DD string as midnight IST (+05:30) Date object.
 * @param {string} dateStr YYYY-MM-DD
 * @returns {Date}
 */
function parseISTDate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new Error(`Expected YYYY-MM-DD date string, got: ${dateStr}`);
  }
  return new Date(`${dateStr}T00:00:00.000+05:30`);
}

/**
 * Returns end of day (23:59:59.999) in IST (+05:30).
 * @param {string} dateStr YYYY-MM-DD
 * @returns {Date}
 */
function parseISTDateEnd(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new Error(`Expected YYYY-MM-DD date string, got: ${dateStr}`);
  }
  return new Date(`${dateStr}T23:59:59.999+05:30`);
}

/**
 * Returns current YYYY-MM in Asia/Kolkata timezone.
 */
function getCurrentISTMonth() {
  return toISTDateString(new Date()).slice(0, 7);
}

/**
 * Checks if a YYYY-MM-DD date falls on Monday in Asia/Kolkata.
 * @param {string} dateStr YYYY-MM-DD
 * @returns {boolean}
 */
function isMondayIST(dateStr) {
  const date = parseISTDate(dateStr);
  // getDay() in IST: shift UTC by +5:30 or use Intl
  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone: TIMEZONE,
    weekday: 'short',
  }).format(date);
  return weekday === 'Mon';
}

/**
 * Returns number of calendar days in YYYY-MM.
 * @param {number} year
 * @param {number} month 1..12
 * @returns {number}
 */
function getDaysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Returns all YYYY-MM-DD strings in a given year & month (1..12).
 */
function getAllDatesInMonth(year, month) {
  const days = getDaysInMonth(year, month);
  const mm = String(month).padStart(2, '0');
  const result = [];
  for (let d = 1; d <= days; d += 1) {
    result.push(`${year}-${mm}-${String(d).padStart(2, '0')}`);
  }
  return result;
}

/**
 * Parses YYYY-MM into { year, month, startDateStr, endDateStr, startDate, endDate }.
 */
function getMonthBoundsIST(monthStr) {
  if (!/^\d{4}-\d{2}$/.test(monthStr)) {
    throw new Error(`Expected YYYY-MM month string, got: ${monthStr}`);
  }
  const [y, m] = monthStr.split('-').map(Number);
  if (m < 1 || m > 12) {
    throw new Error(`Invalid month: ${monthStr}`);
  }
  const days = getDaysInMonth(y, m);
  const mm = String(m).padStart(2, '0');
  const startDateStr = `${y}-${mm}-01`;
  const endDateStr = `${y}-${mm}-${String(days).padStart(2, '0')}`;
  return {
    year: y,
    month: m,
    daysInMonth: days,
    startDateStr,
    endDateStr,
    startDate: parseISTDate(startDateStr),
    endDate: parseISTDateEnd(endDateStr),
  };
}

module.exports = {
  toISTDateString,
  parseISTDate,
  parseISTDateEnd,
  getCurrentISTMonth,
  isMondayIST,
  getDaysInMonth,
  getAllDatesInMonth,
  getMonthBoundsIST,
};
