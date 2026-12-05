/**
 * Store and compute all money values in integer paise (1 INR = 100 paise)
 * to eliminate IEEE-754 floating-point rounding errors.
 */

function rupeesToPaise(rupees) {
  if (rupees === null || rupees === undefined || rupees === '') return 0;
  const num = Number(rupees);
  if (!Number.isFinite(num)) {
    throw new Error(`Invalid monetary value: ${rupees}`);
  }
  return Math.round(num * 100);
}

function paiseToRupees(paise) {
  const num = Number(paise || 0);
  return Math.round(num) / 100;
}

function roundPaise(value) {
  return Math.round(Number(value || 0));
}

function formatINR(paise) {
  const rupees = paiseToRupees(paise);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

module.exports = {
  rupeesToPaise,
  paiseToRupees,
  roundPaise,
  formatINR,
};
