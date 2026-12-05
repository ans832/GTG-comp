/**
 * Express 5 compatible NoSQL injection & control-character sanitizer.
 * Recursively strips keys starting with '$' or containing '.' from objects.
 */
function sanitizeObject(obj) {
  if (obj === null || typeof obj !== 'object') {
    if (typeof obj === 'string') {
      // Remove null bytes
      return obj.replace(/\0/g, '');
    }
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeObject(item));
  }

  const cleaned = {};
  for (const [key, value] of Object.entries(obj)) {
    if (key.startsWith('$') || key.includes('.')) {
      continue;
    }
    cleaned[key] = sanitizeObject(value);
  }
  return cleaned;
}

function sanitizeInPlace(target) {
  if (!target || typeof target !== 'object') return;
  for (const key of Object.keys(target)) {
    if (key.startsWith('$') || key.includes('.')) {
      delete target[key];
      continue;
    }
    const val = target[key];
    if (typeof val === 'string') {
      target[key] = val.replace(/\0/g, '');
    } else if (val && typeof val === 'object') {
      sanitizeInPlace(val);
    }
  }
}

function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  if (req.params && typeof req.params === 'object') {
    sanitizeInPlace(req.params);
  }
  if (req.query && typeof req.query === 'object') {
    sanitizeInPlace(req.query);
  }
  next();
}

module.exports = { sanitizeRequest, sanitizeObject };
