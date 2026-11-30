import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CartLine, Order, Recipe, SEED_RECIPES, uid } from './data';

const KEY = 'haohao-chifan:v1';

type Persisted = { recipes: Recipe[]; cart: CartLine[]; orders: Order[] };

type Store = Persisted & {
  ready: boolean;
  saveRecipe: (r: Recipe) => void;
  deleteRecipe: (id: string) => void;
  addToCart: (id: string) => void;
  decrementCart: (id: string) => void;
  submitOrder: () => Order | null;
  setOrderDone: (id: string, done: boolean) => void;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Persisted>({
    recipes: SEED_RECIPES,
    cart: [
      { recipeId: 'pasta', qty: 1 },
      { recipeId: 'tiramisu', qty: 1 },
    ],
    orders: [],
  });
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setState(JSON.parse(raw));
      })
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
        setReady(true);
      });
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state]);

  const api = useMemo<Store>(
    () => ({
      ...state,
      ready,
      saveRecipe: (r) =>
        setState((s) => {
          const next = { ...r, updatedAt: Date.now() };
          const exists = s.recipes.some((x) => x.id === r.id);
          const recipes = exists ? s.recipes.map((x) => (x.id === r.id ? next : x)) : [...s.recipes, next];
          // A dish taken off the menu can't stay in a guest's cart.
          const cart = next.visible ? s.cart : s.cart.filter((c) => c.recipeId !== r.id);
          return { ...s, recipes, cart };
        }),
      deleteRecipe: (id) =>
        setState((s) => ({
          ...s,
          recipes: s.recipes.filter((r) => r.id !== id),
          cart: s.cart.filter((c) => c.recipeId !== id),
        })),
      addToCart: (id) =>
        setState((s) => {
          const line = s.cart.find((c) => c.recipeId === id);
          const cart = line
            ? s.cart.map((c) => (c.recipeId === id ? { ...c, qty: c.qty + 1 } : c))
            : [...s.cart, { recipeId: id, qty: 1 }];
          return { ...s, cart };
        }),
      decrementCart: (id) =>
        setState((s) => ({
          ...s,
          cart: s.cart
            .map((c) => (c.recipeId === id ? { ...c, qty: c.qty - 1 } : c))
            .filter((c) => c.qty > 0),
        })),
      submitOrder: () => {
        if (state.cart.length === 0) return null;
        const order: Order = {
          id: uid('order'),
          createdAt: Date.now(),
          done: false,
          lines: state.cart.map((c) => ({
            recipeId: c.recipeId,
            qty: c.qty,
            name: state.recipes.find((r) => r.id === c.recipeId)?.name ?? '',
          })),
        };
        setState((s) => ({ ...s, cart: [], orders: [order, ...s.orders] }));
        return order;
      },
      setOrderDone: (id, done) =>
        setState((s) => ({ ...s, orders: s.orders.map((o) => (o.id === id ? { ...o, done } : o)) })),
    }),
    [state, ready],
  );

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside StoreProvider');
  return s;
}
