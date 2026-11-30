import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/functions';
import { handle, KV } from './kitchen';

function blobsKV(): KV {
  const store = getStore({ name: 'kitchen', consistency: 'strong' });
  return {
    getJSON: (key) => store.get(key, { type: 'json' }),
    setJSON: async (key, value) => {
      await store.setJSON(key, value);
    },
    getBytes: async (key) => {
      const got = await store.getWithMetadata(key, { type: 'arrayBuffer' });
      if (!got) return null;
      return { data: got.data, contentType: String(got.metadata?.contentType ?? 'image/jpeg') };
    },
    setBytes: async (key, data, contentType) => {
      await store.set(key, data, { metadata: { contentType } });
    },
    delete: (key) => store.delete(key),
    keys: async (prefix) => (await store.list({ prefix })).blobs.map((b) => b.key),
  };
}

export default (req: Request) => handle(req, blobsKV());

export const config: Config = { path: '/api/*' };
