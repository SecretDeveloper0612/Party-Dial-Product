export async function readDoStore(env, key, defaultValue = {}) {
  if (!env?.REALTIME_DO) {
    throw new Error('REALTIME_DO binding is missing.');
  }
  const id = env.REALTIME_DO.idFromName(`store_${key}`);
  const stub = env.REALTIME_DO.get(id);
  const res = await stub.fetch(`https://internal/store/${encodeURIComponent(key)}`, {
    method: 'GET',
  });
  if (!res.ok) {
    throw new Error(`Failed to read Durable Object store: ${key}`);
  }
  const json = await res.json();
  return json?.data ?? defaultValue;
}

export async function writeDoStore(env, key, data) {
  if (!env?.REALTIME_DO) {
    throw new Error('REALTIME_DO binding is missing.');
  }
  const id = env.REALTIME_DO.idFromName(`store_${key}`);
  const stub = env.REALTIME_DO.get(id);
  const res = await stub.fetch(`https://internal/store/${encodeURIComponent(key)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data }),
  });
  if (!res.ok) {
    const errJson = await res.json().catch(() => null);
    throw new Error(errJson?.error || `Failed to write Durable Object store: ${key}`);
  }
  return data;
}
