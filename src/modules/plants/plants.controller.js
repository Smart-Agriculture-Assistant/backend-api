import { matchedData } from 'express-validator';
import { paginated, readPage } from '../../common/utils/pagination.js';
import * as service from './plants.service.js';

export const list = async (req, res) => {
  const { difficulty, search } = matchedData(req, { locations: ['query'] });
  const result = await service.list({ ...readPage(req), difficulty, search, lang: req.lang });
  res.json(paginated(result.items, result));
};

export const get = async (req, res) => {
  res.json(await service.getById(req.params.id, req.lang));
};
