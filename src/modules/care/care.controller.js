import * as service from './care.service.js';

export const today = async (req, res) => {
  res.json(await service.getToday(req.user.id));
};

export const complete = async (req, res) => {
  res.json(await service.complete(req.user.id, req.params.id));
};

export const undo = async (req, res) => {
  res.json(await service.undo(req.user.id, req.params.id));
};

export const snooze = async (req, res) => {
  res.json(await service.snooze(req.user.id, req.params.id, req.body.snoozedUntil));
};

export const skip = async (req, res) => {
  res.json(await service.skip(req.user.id, req.params.id));
};

export const soilWet = async (req, res) => {
  res.json(await service.soilWet(req.user.id, req.params.id));
};
