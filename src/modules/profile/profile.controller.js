import { matchedData } from 'express-validator';
import { pick } from '../../common/utils/pick.js';
import * as service from './profile.service.js';

export const get = async (req, res) => {
  res.json(await service.getProfile(req.user.id));
};

export const update = async (req, res) => {
  const changes = pick(req.body, [
    'name',
    'governorate',
    'city',
    'language',
    'userType',
    'lat',
    'lng',
  ]);
  res.json(await service.updateProfile(req.user.id, changes));
};

export const remove = async (req, res) => {
  await service.deleteAccount(req.user.id, req.body?.password);
  res.status(204).end();
};

export const getReminders = async (req, res) => {
  res.json(await service.getReminders(req.user.id));
};

export const putReminders = async (req, res) => {
  const { enabled, time, water, tasks, seasonTips } = matchedData(req, { locations: ['body'] });
  res.json(await service.setReminders(req.user.id, { enabled, time, water, tasks, seasonTips }));
};
