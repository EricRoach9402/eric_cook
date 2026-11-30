import { ImageSourcePropType } from 'react-native';

export type Category = '主食' | '蔬食' | '湯品' | '甜點' | '小點';
export const CATEGORIES: Category[] = ['主食', '蔬食', '湯品', '甜點', '小點'];

export type Photo = { asset: keyof typeof ASSETS } | { uri: string } | null;

export type Ingredient = { id: string; name: string; amount: string };
export type Step = { id: string; title: string; body: string };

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
  minutes: number;
  servings: number;
  difficulty: '簡單' | '普通' | '費工';
  visible: boolean;
  photo: Photo;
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

export const ASSETS = {
  pasta: require('../assets/dishes/pasta.png'),
  pastaTall: require('../assets/dishes/pasta-tall.png'),
  chicken: require('../assets/dishes/chicken.png'),
  salad: require('../assets/dishes/salad.png'),
  tiramisu: require('../assets/dishes/tiramisu.png'),
};

/** Resolves a recipe photo; `tall` prefers the taller crop when one exists. */
export function photoSource(photo: Photo, tall = false): ImageSourcePropType | null {
  if (!photo) return null;
  if ('uri' in photo) return { uri: photo.uri };
  if (tall && photo.asset === 'pasta') return ASSETS.pastaTall;
  return ASSETS[photo.asset];
}

export const DEFAULT_TABLE_NOTE: Record<Category, string> = {
  主食: '先來一份暖暖的主食',
  蔬食: '來點清爽的綠',
  湯品: '先暖暖胃',
  甜點: '飯後留點甜',
  小點: '邊聊邊吃的小點',
};

let counter = 0;
export const uid = (p = 'id') => `${p}_${Date.now().toString(36)}_${(counter++).toString(36)}`;

const ing = (name: string, amount: string): Ingredient => ({ id: uid('ing'), name, amount });
const step = (title: string, body: string): Step => ({ id: uid('step'), title, body });

const today = new Date();
today.setHours(16, 20, 0, 0);

export const SEED_RECIPES: Recipe[] = [
  {
    id: 'pasta',
    name: '奶油野菇寬麵',
    tagline: '一口就是家的味道',
    highlights: '濃郁菇香・帕瑪森・手作寬麵',
    tableNote: '先來一份暖暖的主食',
    description: '濃郁奶香裡，藏著煎到金黃的野菇。\n想念舒服的晚餐時，就做這一道。',
    category: '主食',
    minutes: 25,
    servings: 2,
    difficulty: '簡單',
    visible: true,
    photo: { asset: 'pasta' },
    ingredients: [
      ing('寬麵', '180 g'),
      ing('綜合野菇', '200 g'),
      ing('鮮奶油', '100 ml'),
      ing('蒜頭', '2 瓣'),
      ing('帕瑪森起司', '20 g'),
      ing('鹽、黑胡椒', '適量'),
    ],
    steps: [
      step('先把菇香煎出來', '野菇切片、蒜頭切末。熱鍋加一點橄欖油，將野菇煎至金黃，再加入蒜末炒香。'),
      step('讓醬汁與麵條相遇', '寬麵煮至八分熟。鍋中倒入鮮奶油與半杯煮麵水，加入寬麵，拌煮 2 分鐘收汁。'),
      step('最後一點，是靈魂', '拌入帕瑪森起司，以鹽和黑胡椒調味。盛盤後撒上百里香，趁熱上桌。'),
    ],
    updatedAt: today.getTime(),
  },
  {
    id: 'chicken',
    name: '檸檬香草烤雞',
    tagline: '週末餐桌的主角',
    highlights: '外皮酥脆・迷迭香・烤小馬鈴薯',
    tableNote: '今晚的大主角',
    description: '檸檬和迷迭香一起進烤箱，\n出爐時整個家都是香的。',
    category: '主食',
    minutes: 45,
    servings: 2,
    difficulty: '普通',
    visible: true,
    photo: { asset: 'chicken' },
    ingredients: [
      ing('去骨雞腿', '2 隻'),
      ing('小馬鈴薯', '300 g'),
      ing('檸檬', '1 顆'),
      ing('迷迭香', '2 支'),
      ing('蒜頭', '4 瓣'),
      ing('橄欖油、鹽', '適量'),
    ],
    steps: [
      step('先讓雞腿入味', '雞腿以鹽、檸檬汁、蒜末和迷迭香抓勻，冷藏醃 20 分鐘。'),
      step('馬鈴薯鋪底', '小馬鈴薯對切，拌橄欖油和鹽鋪在烤盤上，雞腿皮朝上放在最上面。'),
      step('高溫烤到金黃', '220°C 烤 25 分鐘，最後 5 分鐘放上檸檬片，烤到外皮酥脆。'),
    ],
    updatedAt: today.getTime(),
  },
  {
    id: 'salad',
    name: '暖烤南瓜沙拉',
    tagline: '把當季的顏色吃進去',
    highlights: '當季南瓜・芝麻葉・核桃',
    tableNote: '來點清爽的綠',
    description: '烤到微焦的南瓜配上芝麻葉，\n甜甜的、暖暖的，很適合秋天。',
    category: '蔬食',
    minutes: 20,
    servings: 2,
    difficulty: '簡單',
    visible: true,
    photo: { asset: 'salad' },
    ingredients: [
      ing('南瓜', '300 g'),
      ing('芝麻葉', '1 把'),
      ing('核桃', '30 g'),
      ing('小番茄', '6 顆'),
      ing('費達起司', '40 g'),
      ing('巴薩米克醋', '1 大匙'),
    ],
    steps: [
      step('南瓜烤到微焦', '南瓜切塊拌橄欖油和鹽，200°C 烤 15 分鐘至邊緣微焦。'),
      step('核桃炒香', '乾鍋小火將核桃炒到出香味，放涼後略為壓碎。'),
      step('全部拌在一起', '芝麻葉、小番茄、南瓜和核桃拌勻，撒上費達起司，淋上巴薩米克醋。'),
    ],
    updatedAt: today.getTime(),
  },
  {
    id: 'tiramisu',
    name: '大人的提拉米蘇',
    tagline: '給晚餐一個甜甜的句點',
    highlights: '咖啡香・馬斯卡彭・一點點微醺',
    tableNote: '飯後留點甜',
    description: '濃縮咖啡泡過的手指餅乾，\n加一點蘭姆酒，是大人的甜。',
    category: '甜點',
    minutes: 30,
    servings: 2,
    difficulty: '普通',
    visible: true,
    photo: { asset: 'tiramisu' },
    ingredients: [
      ing('馬斯卡彭起司', '250 g'),
      ing('手指餅乾', '12 根'),
      ing('濃縮咖啡', '150 ml'),
      ing('蛋黃', '2 顆'),
      ing('細砂糖', '40 g'),
      ing('蘭姆酒、可可粉', '適量'),
    ],
    steps: [
      step('打一盆柔滑的餡', '蛋黃加糖隔水打發，拌入馬斯卡彭起司至滑順。'),
      step('餅乾泡咖啡', '咖啡加一點蘭姆酒，手指餅乾快速沾一下，鋪在容器底部。'),
      step('一層一層疊起來', '餡料與餅乾交錯疊兩層，冷藏 4 小時以上，享用前篩上可可粉。'),
    ],
    updatedAt: today.getTime(),
  },
];

export function blankRecipe(): Recipe {
  return {
    id: uid('recipe'),
    name: '',
    tagline: '',
    highlights: '',
    tableNote: '',
    description: '',
    category: '主食',
    minutes: 30,
    servings: 2,
    difficulty: '簡單',
    visible: false,
    photo: null,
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
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) return `今天 ${hm}`;
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return `昨天 ${hm}`;
  return `${d.getMonth() + 1}/${d.getDate()} ${hm}`;
}

export const pad2 = (n: number) => String(n).padStart(2, '0');

/** First line of the description, used when a chef-created recipe has no tagline yet. */
export const firstLine = (s: string) => s.split('\n')[0] ?? '';
