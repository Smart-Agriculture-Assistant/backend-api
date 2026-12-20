import { matchedData, query } from 'express-validator';

export const pageRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('page_invalid').toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit_invalid').toInt(),
];

export function readPage(req) {
  const { page = 1, limit = 20 } = matchedData(req, { locations: ['query'] });
  return { page, limit, skip: (page - 1) * limit };
}

export const paginated = (data, { page, limit, total }) => ({
  data,
  meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
});
