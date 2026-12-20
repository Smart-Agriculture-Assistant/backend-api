import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import { parse } from 'yaml';
import { api, stubExternals } from './helpers/app.js';
import { startDb, stopDb } from './helpers/db.js';
import { mounts } from '../src/modules/index.js';

const spec = parse(readFileSync(new URL('../docs/openapi.yaml', import.meta.url), 'utf8'));
const METHODS = ['get', 'post', 'put', 'patch', 'delete'];

const specOperations = Object.entries(spec.paths).flatMap(([path, item]) =>
  METHODS.filter((m) => item[m]).map((m) => `${m.toUpperCase()} ${path}`),
);

const routeOperations = mounts.flatMap(([prefix, router]) =>
  router.stack
    .filter((layer) => layer.route)
    .flatMap((layer) =>
      Object.keys(layer.route.methods).map((m) =>
        `${m.toUpperCase()} ${prefix}${layer.route.path === '/' ? '' : layer.route.path}`.replace(
          /:(\w+)/g,
          '{$1}',
        ),
      ),
    ),
);

beforeAll(async () => {
  await startDb();
  stubExternals();
});
afterAll(stopDb);

describe('docs/openapi.yaml matches the code', () => {
  test('every route is documented', () => {
    expect(routeOperations.filter((r) => !specOperations.includes(r)).sort()).toEqual([]);
  });

  test('every documented operation is a real route', () => {
    expect(specOperations.filter((o) => !routeOperations.includes(o)).sort()).toEqual([]);
  });

  test('every operation has an id, a tag, and answers on the real app (not 404 route_not_found)', async () => {
    const ids = new Set();
    for (const operation of specOperations) {
      const [method, path] = operation.split(' ');
      const def = spec.paths[path][method.toLowerCase()];
      expect(def.operationId).toBeTruthy();
      expect(ids.has(def.operationId)).toBe(false);
      ids.add(def.operationId);
      expect(def.tags?.length).toBeGreaterThan(0);

      const res = await api()
        [method.toLowerCase()](`/api/v1${path.replace(/\{\w+\}/g, '665f1c2ab3c4d5e6f7a8b9c0')}`)
        .send({});
      expect(res.body?.error?.code).not.toBe('route_not_found');
    }
  });

  test('every error code the API can send is listed in the Error schema', async () => {
    const { messages } = await import('../src/common/i18n/messages.js');
    const listed = [
      ...spec.components.schemas.Error.properties.error.properties.code.enum,
      ...spec.components.schemas.ErrorDetail.properties.code.enum,
    ];
    expect(Object.keys(messages).filter((code) => !listed.includes(code))).toEqual([]);
  });
});
