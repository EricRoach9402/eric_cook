import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { api, ApiError } from './api';
import { CartLine, Order, Photo, Recipe, SEED_RECIPES } from './model';

/**
 * Recipes and orders live in the cloud (Netlify Blobs via /api); every device
 * polls for changes. The cart and the chef password stay on this device.
 */
const CACHE_KEY = 'haohao-chifan:cache:v3';
const PIN_KEY = 'haohao-chifan:chef-pin';
const POLL_MS = 6000;

type Sync = 'loading' | 'ok' | 'offline';

type Store = {
  ready: boolean;
  sync: Sync;
  recipes: Recipe[];
  orders: Order[];
  cart: CartLine[];
  /** True once the chef password has been verified by the server. */
  chef: boolean;
  refresh: () => Promise<void>;
  // chef access
  checkAuth: () => Promise<{ pinSet: boolean }>;
  unlock: (pin: string) => Promise<boolean>;
  setupPin: (pin: string) => Promise<void>;
  lock: () => void;
  // chef actions (throw ApiError on failure)
  saveRecipe: (r: Recipe) => Promise<void>;
  deleteRecipe: (id: string) => Promise<void>;
  setOrderDone: (id: string, done: boolean) => Promise<void>;
  // guest actions
  addToCart: (id: string) => void;
  decrementCart: (id: string) => void;
  submitOrder: () => Promise<Order>;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [sync, setSync] = useState<Sync>('loading');
  const [recipes, setRecipes] = useState<Recipe[]>(SEED_RECIPES);
  const [orders, setOrders] = useState<Order[]>([]);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [chef, setChef] = useState(false);
  const pin = useRef<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const s = await api.state(pin.current);
      if (pin.current && !s.chef) {
        // Password changed or reset on the server.
        pin.current = null;
        AsyncStorage.removeItem(PIN_KEY).catch(() => {});
      }
      setChef(s.chef);
      setRecipes(s.recipes);
      setOrders(s.orders);
      setSync('ok');
      const ids = new Set(s.recipes.map((r) => r.id));
      setCart((c) => c.filter((l) => ids.has(l.recipeId)));
    } catch {
      setSync('offline');
    }
  }, []);

  // Load cache + saved password, then sync.
  useEffect(() => {
    (async () => {
      try {
        const [cache, savedPin] = await Promise.all([AsyncStorage.getItem(CACHE_KEY), AsyncStorage.getItem(PIN_KEY)]);
        if (cache) {
          const c = JSON.parse(cache);
          if (Array.isArray(c.recipes)) setRecipes(c.recipes);
          if (Array.isArray(c.cart)) setCart(c.cart);
        }
        pin.current = savedPin;
      } catch {}
      setReady(true);
      await refresh();
    })();
  }, [refresh]);

  // Keep a local copy so the menu still shows offline.
  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ recipes, cart })).catch(() => {});
  }, [ready, recipes, cart]);

  // Poll while the app is in the foreground.
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      if (!timer) timer = setInterval(refresh, POLL_MS);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };
    start();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        refresh();
        start();
      } else stop();
    });
    return () => {
      stop();
      sub.remove();
    };
  }, [refresh]);

  const needPin = () => {
    if (!pin.current) throw new ApiError(401, '需要掌廚密碼');
    return pin.current;
  };

  const api_ = useMemo<Store>(
    () => ({
      ready,
      sync,
      recipes,
      orders,
      cart,
      chef,
      refresh,
      checkAuth: async () => api.auth(null),
      unlock: async (p) => {
        const r = await api.auth(p);
        if (!r.ok) return false;
        pin.current = p;
        await AsyncStorage.setItem(PIN_KEY, p).catch(() => {});
        setChef(true);
        await refresh();
        return true;
      },
      setupPin: async (p) => {
        await api.setupPin(p);
        pin.current = p;
        await AsyncStorage.setItem(PIN_KEY, p).catch(() => {});
        setChef(true);
        await refresh();
      },
      lock: () => {
        pin.current = null;
        AsyncStorage.removeItem(PIN_KEY).catch(() => {});
        setChef(false);
        setOrders([]);
        refresh();
      },
      saveRecipe: async (r) => {
        const p = needPin();
        const upload = async (photo: Photo | undefined): Promise<Photo> => {
          if (photo && 'uri' in photo) return { remote: (await api.uploadPhoto(p, photo.uri)).key };
          return photo ?? null;
        };
        const photo = await upload(r.photo);
        const steps = await Promise.all(r.steps.map(async (s) => ({ ...s, photo: await upload(s.photo) })));
        const saved = await api.saveRecipe(p, { ...r, photo, steps });
        setRecipes((list) => (list.some((x) => x.id === saved.id) ? list.map((x) => (x.id === saved.id ? saved : x)) : [...list, saved]));
      },
      deleteRecipe: async (id) => {
        await api.deleteRecipe(needPin(), id);
        setRecipes((list) => list.filter((r) => r.id !== id));
        setCart((c) => c.filter((l) => l.recipeId !== id));
      },
      setOrderDone: async (id, done) => {
        setOrders((os) => os.map((o) => (o.id === id ? { ...o, done } : o)));
        try {
          await api.setOrderDone(needPin(), id, done);
        } catch (e) {
          setOrders((os) => os.map((o) => (o.id === id ? { ...o, done: !done } : o)));
          throw e;
        }
      },
      addToCart: (id) =>
        setCart((c) => (c.some((l) => l.recipeId === id) ? c.map((l) => (l.recipeId === id ? { ...l, qty: l.qty + 1 } : l)) : [...c, { recipeId: id, qty: 1 }])),
      decrementCart: (id) => setCart((c) => c.map((l) => (l.recipeId === id ? { ...l, qty: l.qty - 1 } : l)).filter((l) => l.qty > 0)),
      submitOrder: async () => {
        const order = await api.placeOrder(cart);
        setCart([]);
        return order;
      },
    }),
    [ready, sync, recipes, orders, cart, chef, refresh],
  );

  return <Ctx.Provider value={api_}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside StoreProvider');
  return s;
}
