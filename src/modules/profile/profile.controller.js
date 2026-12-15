import { matchedData } from 'express-validator';
import { asyncHandler } from '../../common/utils/asyncHandler.js';
import * as profileService from './profile.service.js';

export const getProfile = asyncHandler(async (req, res) => {
  res.json(await profileService.getProfile(req.user.id));
});

export const updateProfile = asyncHandler(async (req, res) => {
  // matchedData keeps only validated fields, which prevents mass assignment.
  const updates = matchedData(req, { locations: ['body'] });
  res.json(await profileService.updateProfile(req.user.id, updates));
});

export const deleteAccount = asyncHandler(async (req, res) => {
  await profileService.deleteAccount(req.user.id, req.body.password);
  res.status(204).end();
});
