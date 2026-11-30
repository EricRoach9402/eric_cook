import { Platform } from 'react-native';
import type { Order, Recipe } from './model';

const PROD = 'https://eric-cook.netlify.app';

/**
 * On the deployed website the API lives on the same origin; the native apps
 * (and local dev) talk to the Netlify site. Override with EXPO_PUBLIC_API_URL.
 */
export const API_BASE: string =
  process.env.EXPO_PUBLIC_API_URL ??
  (Platform.OS === 'web' && typeof location !== 'undefined' && location.hostname.endsWith('netlify.app') ? '' : PROD);

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function call<T>(method: string, path: string, opts: { pin?: string | null; body?: unknown; raw?: Blob; type?: string } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (opts.pin) headers['x-chef-pin'] = opts.pin;
  let body: BodyInit | undefined;
  if (opts.raw) {
    headers['content-type'] = opts.type || opts.raw.type || 'image/jpeg';
    body = opts.raw;
  } else if (opts.body !== undefined) {
    headers['content-type'] = 'application/json';
    body = JSON.stringify(opts.body);
  }
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api${path}`, { method, headers, body });
  } catch {
    throw new ApiError(0, '連不上廚房，請檢查網路');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data?.error || '出了點狀況');
  return data as T;
}

export type State = { chef: boolean; recipes: Recipe[]; orders: Order[] };

export const api = {
  state: (pin: string | null) => call<State>('GET', '/state', { pin }),
  auth: (pin: string | null) => call<{ pinSet: boolean; ok: boolean }>('GET', '/auth', { pin }),
  setupPin: (pin: string) => call<{ ok: true }>('POST', '/auth/setup', { body: { pin } }),
  saveRecipe: (pin: string, r: Recipe) => call<Recipe>('PUT', `/recipes/${encodeURIComponent(r.id)}`, { pin, body: r }),
  deleteRecipe: (pin: string, id: string) => call<{ ok: true }>('DELETE', `/recipes/${encodeURIComponent(id)}`, { pin }),
  placeOrder: (lines: { recipeId: string; qty: number }[]) => call<Order>('POST', '/orders', { body: { lines } }),
  setOrderDone: (pin: string, id: string, done: boolean) => call<Order>('PATCH', `/orders/${id}`, { pin, body: { done } }),
  uploadPhoto: async (pin: string, localUri: string) => {
    const blob = await (await fetch(localUri)).blob();
    const type = /^image\//.test(blob.type) ? blob.type : 'image/jpeg';
    return call<{ key: string }>('POST', '/photos', { pin, raw: blob, type });
  },
};
