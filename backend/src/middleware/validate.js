const ApiError = require('../utils/ApiError');

/**
 * Validates req.body, req.query, and/or req.params using Zod schemas.
 * Stores parsed results on req.validated = { body, query, params }.
 */
function validate({ body, query, params } = {}) {
  return (req, _res, next) => {
    const errors = [];
    req.validated = req.validated || {};

    if (body) {
      const result = body.safeParse(req.body ?? {});
      if (!result.success) {
        for (const issue of result.error.issues) {
          errors.push({
            location: 'body',
            path: issue.path.join('.'),
            message: issue.message,
          });
        }
      } else {
        req.validated.body = result.data;
        req.body = result.data;
      }
    }

    if (query) {
      const result = query.safeParse(req.query ?? {});
      if (!result.success) {
        for (const issue of result.error.issues) {
          errors.push({
            location: 'query',
            path: issue.path.join('.'),
            message: issue.message,
          });
        }
      } else {
        req.validated.query = result.data;
      }
    }

    if (params) {
      const result = params.safeParse(req.params ?? {});
      if (!result.success) {
        for (const issue of result.error.issues) {
          errors.push({
            location: 'params',
            path: issue.path.join('.'),
            message: issue.message,
          });
        }
      } else {
        req.validated.params = result.data;
      }
    }

    if (errors.length > 0) {
      return next(new ApiError(400, errors[0].message || 'Validation failed', errors));
    }

    return next();
  };
}

module.exports = validate;
