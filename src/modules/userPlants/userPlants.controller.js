import { pick } from '../../common/utils/pick.js';
import { paginated, readPage } from '../../common/utils/pagination.js';
import * as service from './userPlants.service.js';

const FIELDS = ['plantId', 'placeId', 'potSize', 'startedAs', 'stage', 'nickname', 'plantingDate'];
const fields = (req) => pick(req.body, FIELDS);

export const create = async (req, res) => {
  res.status(201).json(await service.create(req.user.id, fields(req), req.lang));
};

export const list = async (req, res) => {
  const result = await service.list(req.user.id, readPage(req), req.lang);
  res.json(paginated(result.items, result));
};

export const get = async (req, res) => {
  res.json(await service.get(req.user.id, req.params.id, req.lang));
};

export const update = async (req, res) => {
  res.json(await service.update(req.user.id, req.params.id, fields(req), req.lang));
};

export const remove = async (req, res) => {
  await service.remove(req.user.id, req.params.id);
  res.status(204).end();
};
