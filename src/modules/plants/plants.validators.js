import { query } from 'express-validator';
import { DIFFICULTIES } from './plant.model.js';
import { pageRules } from '../../common/utils/pagination.js';

export const listPlantsRules = [
  ...pageRules,
  query('difficulty').optional().isIn(DIFFICULTIES).withMessage('enum_invalid'),
  query('search').optional().isString().trim().isLength({ max: 60 }).withMessage('text_length'),
];
