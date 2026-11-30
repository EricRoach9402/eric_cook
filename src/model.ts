/** Platform-free model, shared by the app and the Netlify function. */
import { MENU_DETAILS, RawDetails } from './menuDetails';

export type Category = '主食' | '蔬菜' | '肉類' | '海鮮' | '湯品' | '甜點';

/** Menu sections, in display order (from the Notion "Menu" page). */
export const CATEGORIES: Category[] = ['主食', '蔬菜', '肉類', '海鮮', '湯品', '甜點'];

export const CATEGORY_EN: Record<Category, string> = {
  主食: 'STAPLE FOOD',
  蔬菜: 'VEGETABLE',
  肉類: 'MEAT',
  海鮮: 'FISH',
  湯品: 'SOUP',
  甜點: 'DESSERT',
};

/** Older category names → current ones. */
const LEGACY: Record<string, Category> = { 蔬食: '蔬菜', 小點: '甜點' };
export const normalizeCategory = (c: unknown): Category =>
  CATEGORIES.includes(c as Category) ? (c as Category) : LEGACY[c as string] ?? '主食';

export type AssetKey = 'pasta' | 'chicken' | 'salad' | 'tiramisu';
/** asset: bundled photo · remote: uploaded to the cloud (photo key) · uri: local file not yet uploaded */
export type Photo = { asset: AssetKey } | { remote: string } | { uri: string } | null;

export type Ingredient = { id: string; name: string; amount: string };
export type Step = { id: string; title: string; body: string; /** optional photo for this step */ photo?: Photo };

export type Recipe = {
  id: string;
  name: string;
  /** Short tagline under the name in the chef table. */
  tagline: string;
  /** Ingredient highlights shown on the customer card. */
  highlights: string;
  /** Line shown under the dish in the customer's "我的餐桌". */
  tableNote: string;
  description: string;
  category: Category;
  /** 0 = not filled in yet */
  minutes: number;
  /** 0 = not filled in yet */
  servings: number;
  difficulty: '簡單' | '普通' | '費工';
  photo: Photo;
  /** Optional link to the full recipe (e.g. the Notion page). */
  link: string;
  ingredients: Ingredient[];
  steps: Step[];
  updatedAt: number;
};

export type CartLine = { recipeId: string; qty: number };

export type Order = {
  id: string;
  createdAt: number;
  lines: { recipeId: string; name: string; qty: number }[];
  done: boolean;
};

export const DEFAULT_TABLE_NOTE: Record<Category, string> = {
  主食: '先來一份暖暖的主食',
  蔬菜: '來點清爽的綠',
  肉類: '今晚的大主角',
  海鮮: '鮮甜的海味',
  湯品: '先暖暖胃',
  甜點: '飯後留點甜',
};

export const minutesLabel = (m: number) => (m > 0 ? `${m} 分鐘` : '');
export const servingsLabel = (s: number) => (s > 0 ? `${s} 人份` : '');

let counter = 0;
export const uid = (p = 'id') => `${p}_${Date.now().toString(36)}_${(counter++).toString(36)}`;

const notion = (id: string) => `https://app.notion.com/p/${id}`;

/** The house menu, imported from the Notion "Menu" page. */
const MENU: [Category, string, string][] = [
  ['主食', '咖哩烏龍麵', 'ef3f429e6c9845718968f4ae341b3a48'],
  ['主食', '蔥油鮮蝦湯麵', '2a179dc6a74b80e9b820dea4a9a33993'],
  ['主食', '蛤蠣義大利麵', 'eda492bc43ec43fc94e3eab23f548967'],
  ['蔬菜', '高麗菜炒豆皮', '6f43ac35309d4cde8f013ec405741557'],
  ['蔬菜', '炒空心菜', '215cf71cd6894c759375713daaa273f7'],
  ['蔬菜', '番茄炒蛋', 'ff2dd0a03a2b4e3f96b2e14b43cbb8b4'],
  ['肉類', '沙嗲雞', 'b0819e319241481e939c053c84599d74'],
  ['肉類', '青椒鑲肉', '1a24a480cce544928e3fcbcf9a485519'],
  ['肉類', '韓式炸雞', '81a5a09fd0ed4c02ba2294fd8304fbab'],
  ['肉類', '蔥爆牛（豬）', 'e2aade550ad3407fbb05f5824d19c708'],
  ['肉類', '三杯雞', 'fbbc06162b0944e4a1ac6aaa904593be'],
  ['肉類', '蒜泥白肉', '3613a309daab4a26bea1bcc4b4c11ff1'],
  ['肉類', '馬鈴薯燉肉', 'd85dce5dda3b4d7cac141a34e4e077ca'],
  ['海鮮', '醬油糖魚', '65a8195ed56b44c783aae51ed9ebc8dd'],
  ['海鮮', '蒜泥胡椒蝦', 'fb65a4706a1c48bba0bd1f168c85f5ca'],
  ['湯品', '蒜頭雞湯', 'e4092af924fb48b2b867b58c772149db'],
  ['甜點', '法式軟可麗餅', '7b344430c9d2494e8f0e550d9c2c0a44'],
  ['甜點', '起酥蛋塔', 'c24490fee6bf422bae2c46f2a9a187d4'],
  ['甜點', '法式焦糖烤布蕾', 'a2ff0e572957452d843f1505436630ad'],
  ['甜點', '檸檬塔', '5a15d0c3ae5349b6b965296294d610df'],
  ['甜點', '流心巧克力', '3caa292febdf4a7ca1670c88935edb26'],
  ['甜點', '巧克力布郎尼', 'd6bfbd3d73f84f5bba610ca61b9c61d0'],
  ['甜點', '白色戀人', '1f84207b67364ca99f53f1547d32b4ed'],
  ['甜點', '牛軋餅', '2fcb0257b46f440691a8679ef0b35ab6'],
  ['甜點', '布朗尼', '47a98e41c12c4c4591947216120192c1'],
];

/** Bump when the seed menu changes; the server replaces old seed dishes once. */
export const SEED_VERSION = 3;
/** Seed ids from version 1 (the Figma sample dishes). */
export const OLD_SEED_IDS = ['pasta', 'chicken', 'salad', 'tiramisu'];

const GENERIC = new Set(['水', '油', '食用油', '鹽', '鹽巴', '糖', '砂糖', '細砂糖', '白胡椒', '黑胡椒', '竹籤', '清水']);

/** Turns the imported Notion text into ingredients, steps and a short highlight line. */
export function buildDetails(id: string, raw: RawDetails | undefined = MENU_DETAILS[id]) {
  const ingredients: Ingredient[] = (raw?.ing ?? []).map((line, i) => {
    const iid = `${id}-i${i}`;
    if (line.startsWith('# ')) return { id: iid, name: `【${line.slice(2).trim()}】`, amount: '' };
    const m = line.match(/^(\S+)\s+(.+)$/);
    return { id: iid, name: (m ? m[1] : line).trim(), amount: (m ? m[2] : '').trim() };
  });
  const steps: Step[] = [];
  let current: Step | null = null;
  for (const line of raw?.steps ?? []) {
    if (line.startsWith('## ')) {
      current = { id: `${id}-s${steps.length}`, title: line.slice(3).trim(), body: '' };
      steps.push(current);
    } else if (current) {
      current.body = current.body ? `${current.body}\n${line}` : line;
    } else {
      steps.push({ id: `${id}-s${steps.length}`, title: '', body: line });
    }
  }
  const highlights = ingredients
    .filter((x) => !x.name.startsWith('【'))
    .map((x) => x.name.replace(/（.*?）|\(.*?\)/g, ''))
    .filter((n) => n && !GENERIC.has(n))
    .slice(0, 3)
    .join('・');
  return { ingredients, steps, highlights, description: raw?.note ?? '' };
}

export const SEED_RECIPES: Recipe[] = MENU.map(([category, name, page], i) => {
  const id = `m${String(i + 1).padStart(2, '0')}`;
  return {
    id,
    name,
    tagline: '',
    tableNote: '',
    category,
    minutes: 0,
    servings: 0,
    difficulty: '簡單',
    photo: null,
    link: notion(page),
    updatedAt: 0,
    ...buildDetails(id),
  };
});

const ing = (name: string, amount: string): Ingredient => ({ id: uid('ing'), name, amount });
const step = (title: string, body: string): Step => ({ id: uid('step'), title, body });

export function blankRecipe(): Recipe {
  return {
    id: uid('recipe'),
    name: '',
    tagline: '',
    highlights: '',
    tableNote: '',
    description: '',
    category: '主食',
    minutes: 0,
    servings: 2,
    difficulty: '簡單',
    photo: null,
    link: '',
    ingredients: [ing('', '')],
    steps: [step('', '')],
    updatedAt: Date.now(),
  };
}

export const newIngredient = () => ing('', '');
export const newStep = () => step('', '');

export function formatUpdated(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (d.toDateString() === now.toDateString()) return `今天 ${hm}`;
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return `昨天 ${hm}`;
  return `${d.getMonth() + 1}/${d.getDate()} ${hm}`;
}

export const pad2 = (n: number) => String(n).padStart(2, '0');

/** First line of the description, used when a recipe has no tagline yet. */
export const firstLine = (s: string) => s.split('\n')[0] ?? '';

/** Cloud photo keys used by a recipe (cover + steps). */
export function remotePhotoKeys(r: Pick<Recipe, 'photo' | 'steps'> | null | undefined): string[] {
  if (!r) return [];
  const all = [r.photo, ...(r.steps ?? []).map((s) => s.photo)];
  return all.flatMap((p) => (p && typeof p === 'object' && 'remote' in p ? [p.remote] : []));
}

/** Recipes grouped by menu section, sections in CATEGORIES order, empty ones dropped. */
export function groupByCategory(recipes: Recipe[]): { category: Category; recipes: Recipe[] }[] {
  return CATEGORIES.map((category) => ({ category, recipes: recipes.filter((r) => r.category === category) })).filter((g) => g.recipes.length > 0);
}
