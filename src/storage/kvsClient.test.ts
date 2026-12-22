import { describe, expect, it, vi } from 'vitest';

vi.mock('@forge/kvs', () => ({
  kvs: {
    get: vi.fn(async () => undefined),
    set: vi.fn(async () => undefined),
    delete: vi.fn(async () => undefined),
    query: vi.fn(() => ({
      where: () => ({
        limit: () => ({
          getMany: async () => ({ results: [] }),
        }),
      }),
    })),
  },
  WhereConditions: {
    beginsWith: (prefix: string) => ({ prefix }),
  },
}));

import { kvsHealthProbe, kvsSetJson } from './kvsClient';

describe('kvsClient foundation', () => {
  it('rejects keys longer than 500 chars', async () => {
    const longKey = 'k'.repeat(501);
    await expect(kvsSetJson(longKey, { ok: true })).rejects.toThrow(/Invalid KVS key length/);
  });

  it('rejects payloads exceeding 180 KiB safe limit', async () => {
    const bigPayload = { data: 'x'.repeat(190 * 1024) };
    await expect(kvsSetJson('agent:meta:test', bigPayload)).rejects.toThrow(/exceeding safe limit/);
  });

  it('reports healthy probe when kvs.get resolves', async () => {
    await expect(kvsHealthProbe()).resolves.toBe(true);
  });
});
