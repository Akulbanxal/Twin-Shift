import { kvs, WhereConditions } from '@forge/kvs';

const MAX_KEY_LENGTH = 500;
const MAX_SAFE_CHUNK_BYTES = 180 * 1024; // 180 KiB safety margin under Forge's 240 KiB cap

function assertValidKey(key: string): void {
  if (!key || key.length > MAX_KEY_LENGTH) {
    throw new Error(`Invalid KVS key length (${key.length}). Must be 1..${MAX_KEY_LENGTH} chars.`);
  }
}

export async function kvsGetJson<T>(key: string): Promise<T | null> {
  assertValidKey(key);
  const value = await kvs.get<T>(key);
  return value ?? null;
}

export async function kvsSetJson<T>(key: string, value: T): Promise<void> {
  assertValidKey(key);
  const serialized = JSON.stringify(value);
  const bytes = Buffer.byteLength(serialized, 'utf8');
  if (bytes > MAX_SAFE_CHUNK_BYTES) {
    throw new Error(
      `KVS payload for key "${key}" is ${bytes} bytes, exceeding safe limit of ${MAX_SAFE_CHUNK_BYTES} bytes.`
    );
  }
  await kvs.set(key, value);
}

export async function kvsDeleteKey(key: string): Promise<void> {
  assertValidKey(key);
  await kvs.delete(key);
}

export async function kvsListByPrefix<T>(prefix: string, limit = 50): Promise<Array<{ key: string; value: T }>> {
  assertValidKey(prefix);
  const response = await kvs
    .query()
    .where('key', WhereConditions.beginsWith(prefix))
    .limit(limit)
    .getMany();

  return response.results.map((item) => ({
    key: item.key,
    value: item.value as T,
  }));
}

export async function kvsHealthProbe(): Promise<boolean> {
  try {
    await kvs.get('__twin_shift_health_probe__');
    return true;
  } catch {
    return false;
  }
}
