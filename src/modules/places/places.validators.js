import { body } from 'express-validator';
import { PLACE_KINDS } from './place.model.js';

export const createPlaceRules = [body('kind').isIn(PLACE_KINDS).withMessage('enum_invalid')];
