import { body } from 'express-validator';
import { isValidDay, today } from '../../common/utils/dates.js';
import { pageRules } from '../../common/utils/pagination.js';
import { POT_SIZES, STARTED_AS, STAGES } from './userPlant.model.js';

export const listUserPlantsRules = pageRules;

const plantingDate = () =>
  body('plantingDate')
    .optional({ nullable: true })
    .custom((value) => {
      if (!isValidDay(value) || value < '2000-01-01') throw new Error('date_invalid');
      if (value > today()) throw new Error('date_in_future');
      return true;
    });

const nickname = () =>
  body('nickname')
    .optional({ nullable: true })
    .isString()
    .withMessage('nickname_length')
    .bail()
    .trim()
    .isLength({ min: 1, max: 40 })
    .withMessage('nickname_length');

export const createUserPlantRules = [
  body('plantId')
    .isString()
    .withMessage('field_required')
    .bail()
    .notEmpty()
    .withMessage('field_required'),
  body('placeId')
    .isString()
    .withMessage('field_required')
    .bail()
    .notEmpty()
    .withMessage('field_required'),
  body('potSize').isIn(POT_SIZES).withMessage('enum_invalid'),
  body('startedAs').isIn(STARTED_AS).withMessage('enum_invalid'),
  nickname(),
  plantingDate(),
];

export const updateUserPlantRules = [
  body('placeId').optional().isString().notEmpty().withMessage('field_invalid'),
  body('potSize').optional().isIn(POT_SIZES).withMessage('enum_invalid'),
  body('stage').optional().isIn(STAGES).withMessage('enum_invalid'),
  nickname(),
  body('plantingDate')
    .optional()
    .custom((value) => {
      if (!isValidDay(value) || value < '2000-01-01') throw new Error('date_invalid');
      if (value > today()) throw new Error('date_in_future');
      return true;
    }),
  body().custom((_value, { req }) => {
    const keys = ['nickname', 'placeId', 'potSize', 'stage', 'plantingDate'];
    if (!keys.some((key) => req.body?.[key] !== undefined)) throw new Error('no_fields');
    return true;
  }),
];
