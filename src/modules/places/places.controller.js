import * as service from './places.service.js';

export const list = async (req, res) => {
  res.json({ data: await service.list(req.user.id) });
};

export const create = async (req, res) => {
  res.status(201).json(await service.create(req.user.id, { kind: req.body.kind }));
};
