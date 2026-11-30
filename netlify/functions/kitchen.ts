/**
 * The kitchen API. Pure request → response logic over two key/value stores,
 * so it can run on Netlify Blobs in production and an in-memory map in tests.
 *
 *   GET    /api/state            recipes (+ orders when chef)
 *   GET    /api/auth             { pinSet, ok }
 *   POST   /api/auth/setup       { pin }  — first-time chef password
 *   PUT    /api/recipes/:id      chef
 *   DELETE /api/recipes/:id      chef
 *   POST   /api/orders           anyone: { lines: [{ recipeId, qty }] }
 *   PATCH  /api/orders/:id       chef:   { done }
 *   POST   /api/photos           chef:   raw image bytes → { key }
 *   GET    /api/photos/:key      image bytes
 */
import { CATEGORIES, normalizeCategory, remotePhotoKeys, OLD_SEED_IDS, Order, Recipe, SEED_RECIPES, SEED_VERSION } from '../../src/model';

export interface KV {
  getJSON<T>(key: string): Promise<T | null>;
  setJSON(key: string, value: unknown): Promise<void>;
  getBytes(key: string): Promise<{ data: ArrayBuffer; contentType: string } | null>;
  setBytes(key: string, data: ArrayBuffer, contentType: string): Promise<void>;
  delete(key: string): Promise<void>;
  keys(prefix: string): Promise<string[]>;
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
  'access-control-allow-headers': 'content-type,x-chef-pin',
};
const MAX_PHOTO = 5 * 1024 * 1024;
const ORDER_DAYS = 7;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS } });
const error = (status: number, message: string) => json({ error: message }, status);

async function sha256(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

type Pin = { salt: string; hash: string };

async function isChef(req: Request, kv: KV) {
  const pin = req.headers.get('x-chef-pin');
  if (!pin) return false;
  const stored = await kv.getJSON<Pin>('meta/pin');
  if (!stored) return false;
  return (await sha256(stored.salt + pin)) === stored.hash;
}

type Stored = Recipe & { order?: number; visible?: boolean };

async function migrateSeeds(kv: KV) {
  const version = (await kv.getJSON<number>('meta/seedVersion')) ?? ((await kv.getJSON('meta/seeded')) ? 1 : 0);
  if (version >= SEED_VERSION) return;
  // v1 seeded the Figma sample dishes; the real menu replaces them.
  if (version === 1) await Promise.all(OLD_SEED_IDS.map((id) => kv.delete(`recipe/${id}`)));
  const now = Date.now();
  for (const r of SEED_RECIPES) {
    const existing = await kv.getJSON<Stored>(`recipe/${r.id}`);
    if (!existing) {
      if (version < 2) await kv.setJSON(`recipe/${r.id}`, { ...r, updatedAt: now });
      continue;
    }
    // v3 imported the Notion recipe details: fill them into dishes the chef hasn't written up yet.
    const blank = !(existing.ingredients?.length || existing.steps?.length);
    if (blank) {
      await kv.setJSON(`recipe/${r.id}`, {
        ...existing,
        ingredients: r.ingredients,
        steps: r.steps,
        highlights: existing.highlights || r.highlights,
        description: existing.description || r.description,
        updatedAt: now,
      });
    }
  }
  await kv.setJSON('meta/seedVersion', SEED_VERSION);
}

/** Fill in fields added after a recipe was stored. */
function normalize(r: Stored): Stored {
  const { visible, ...rest } = r;
  return { ...rest, link: rest.link ?? '', category: normalizeCategory(rest.category) };
}

async function loadRecipes(kv: KV): Promise<Stored[]> {
  await migrateSeeds(kv);
  const keys = await kv.keys('recipe/');
  const recipes = ((await Promise.all(keys.map((k) => kv.getJSON<Stored>(k)))).filter(Boolean) as Stored[]).map(normalize);
  // Menu section order, then the house menu order, then chef-created recipes by creation time.
  const seedIdx = (id: string) => {
    const i = SEED_RECIPES.findIndex((s) => s.id === id);
    return i < 0 ? Infinity : i;
  };
  return recipes.sort(
    (a, b) =>
      CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) ||
      seedIdx(a.id) - seedIdx(b.id) ||
      (a.order ?? 0) - (b.order ?? 0),
  );
}

async function loadOrders(kv: KV): Promise<Order[]> {
  const since = Date.now() - ORDER_DAYS * 86400_000;
  const keys = await kv.keys('order/');
  const orders = (await Promise.all(keys.map((k) => kv.getJSON<Order>(k)))).filter(Boolean) as Order[];
  return orders.filter((o) => o.createdAt >= since).sort((a, b) => b.createdAt - a.createdAt).slice(0, 200);
}

const str = (v: unknown, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v: unknown, lo: number, hi: number, d: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};

/** Accept only the fields we know, with sane bounds. */
function cleanPhoto(photo: any): Recipe['photo'] {
  if (!photo || typeof photo !== 'object') return null;
  if (['pasta', 'chicken', 'salad', 'tiramisu'].includes(photo.asset)) return { asset: photo.asset };
  if (typeof photo.remote === 'string' && /^[\w-]{1,80}$/.test(photo.remote)) return { remote: photo.remote };
  return null;
}

function cleanRecipe(id: string, body: any, existing: Stored | null): Recipe & { order: number } {
  return {
    id,
    name: str(body?.name, 60).trim() || '未命名料理',
    tagline: str(body?.tagline, 120),
    highlights: str(body?.highlights, 120),
    tableNote: str(body?.tableNote, 60),
    description: str(body?.description, 500),
    category: normalizeCategory(body?.category),
    minutes: num(body?.minutes, 0, 1440, 0),
    servings: num(body?.servings, 0, 50, 0),
    difficulty: ['簡單', '普通', '費工'].includes(body?.difficulty) ? body.difficulty : '簡單',
    photo: cleanPhoto(body?.photo),
    link: /^https?:\/\/\S+$/.test(str(body?.link, 500).trim()) ? str(body?.link, 500).trim() : '',
    ingredients: (Array.isArray(body?.ingredients) ? body.ingredients : []).slice(0, 60).map((x: any, i: number) => ({
      id: str(x?.id, 80) || `i${i}`,
      name: str(x?.name, 60),
      amount: str(x?.amount, 40),
    })),
    steps: (Array.isArray(body?.steps) ? body.steps : []).slice(0, 40).map((x: any, i: number) => ({
      id: str(x?.id, 80) || `s${i}`,
      title: str(x?.title, 80),
      body: str(x?.body, 1000),
      photo: cleanPhoto(x?.photo),
    })),
    updatedAt: Date.now(),
    order: existing?.order ?? Date.now(),
  };
}

export async function handle(req: Request, kv: KV): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const url = new URL(req.url);
  const parts = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);
  const [res, id, sub] = parts;
  const m = req.method;

  try {
    // ---- auth
    if (res === 'auth' && !id && m === 'GET') {
      const pinSet = !!(await kv.getJSON('meta/pin'));
      return json({ pinSet, ok: pinSet && (await isChef(req, kv)) });
    }
    if (res === 'auth' && id === 'setup' && m === 'POST') {
      if (await kv.getJSON('meta/pin')) return error(409, '已經設定過掌廚密碼了');
      const { pin } = (await req.json().catch(() => ({}))) as { pin?: string };
      if (typeof pin !== 'string' || pin.length < 6 || pin.length > 64) return error(400, '密碼至少 6 個字');
      const salt = crypto.randomUUID();
      await kv.setJSON('meta/pin', { salt, hash: await sha256(salt + pin) } satisfies Pin);
      return json({ ok: true });
    }

    // ---- state
    if (res === 'state' && m === 'GET') {
      const chef = await isChef(req, kv);
      const recipes = await loadRecipes(kv);
      return json({
        chef,
        recipes: recipes.map(({ order, ...r }) => r),
        orders: chef ? await loadOrders(kv) : [],
      });
    }

    // ---- photos (GET is public so <Image> can load them)
    if (res === 'photos' && id && m === 'GET') {
      const got = await kv.getBytes(`photo/${id}`);
      if (!got) return error(404, 'not found');
      return new Response(got.data, { headers: { 'content-type': got.contentType, 'cache-control': 'public, max-age=31536000, immutable', ...CORS } });
    }

    // ---- orders: anyone may place one
    if (res === 'orders' && !id && m === 'POST') {
      const body = (await req.json().catch(() => ({}))) as { lines?: { recipeId: string; qty: number }[] };
      const lines = Array.isArray(body.lines) ? body.lines.slice(0, 30) : [];
      const recipes = await loadRecipes(kv);
      const out: Order['lines'] = [];
      for (const l of lines) {
        const r = recipes.find((x) => x.id === l?.recipeId);
        if (r) out.push({ recipeId: r.id, name: r.name, qty: num(l.qty, 1, 20, 1) });
      }
      if (out.length === 0) return error(400, '菜單是空的，或料理已經不在菜單上了');
      const order: Order = { id: crypto.randomUUID(), createdAt: Date.now(), lines: out, done: false };
      await kv.setJSON(`order/${order.id}`, order);
      return json(order, 201);
    }

    // ---- everything below is for the chef
    if (!(await isChef(req, kv))) return error(401, '需要掌廚密碼');

    if (res === 'recipes' && id && !sub && m === 'PUT') {
      const existing = await kv.getJSON<Stored>(`recipe/${id}`);
      if (!/^[\w-]{1,80}$/.test(id)) return error(400, 'bad id');
      const recipe = cleanRecipe(id, await req.json().catch(() => ({})), existing);
      await kv.setJSON(`recipe/${id}`, recipe);
      // Photos that were replaced or removed are no longer needed.
      const keep = new Set(remotePhotoKeys(recipe));
      await Promise.all(remotePhotoKeys(existing).filter((k) => !keep.has(k)).map((k) => kv.delete(`photo/${k}`)));
      const { order, ...rest } = recipe;
      return json(rest);
    }
    if (res === 'recipes' && id && m === 'DELETE') {
      const existing = await kv.getJSON<Recipe>(`recipe/${id}`);
      await kv.delete(`recipe/${id}`);
      await Promise.all(remotePhotoKeys(existing).map((k) => kv.delete(`photo/${k}`)));
      return json({ ok: true });
    }
    if (res === 'orders' && id && m === 'PATCH') {
      const order = await kv.getJSON<Order>(`order/${id}`);
      if (!order) return error(404, 'not found');
      const body = (await req.json().catch(() => ({}))) as { done?: boolean };
      const next = { ...order, done: !!body.done };
      await kv.setJSON(`order/${id}`, next);
      return json(next);
    }
    if (res === 'photos' && !id && m === 'POST') {
      const type = req.headers.get('content-type') || '';
      if (!/^image\/(jpeg|png|webp|heic|heif|gif)$/.test(type)) return error(415, '只接受圖片');
      const data = await req.arrayBuffer();
      if (data.byteLength === 0 || data.byteLength > MAX_PHOTO) return error(413, '照片太大了（上限 5MB）');
      const key = crypto.randomUUID();
      await kv.setBytes(`photo/${key}`, data, type);
      return json({ key }, 201);
    }
    return error(404, 'not found');
  } catch (e) {
    console.error(e);
    return error(500, '廚房出了點狀況，請再試一次');
  }
}
