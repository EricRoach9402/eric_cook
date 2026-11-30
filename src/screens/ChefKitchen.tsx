import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { firstLine, formatUpdated, minutesLabel, Order, pad2, Recipe } from '../data';
import { useStore } from '../store';
import { colors, sans, serif } from '../theme';
import { Chip, confirm, notify, Footer, Photo, PillButton, RecipeSheet, Rule, Stats, useLayout } from '../ui';

type Tab = 'recipes' | 'orders';

export default function ChefKitchen({ onEdit, onCreate }: { onEdit: (r: Recipe) => void; onCreate: () => void }) {
  const { recipes, orders, deleteRecipe, sync, lock } = useStore();
  const { wide, pad, phone } = useLayout();
  const [tab, setTab] = useState<Tab>('recipes');
  const [selectedId, setSelectedId] = useState<string | null>(recipes[0]?.id ?? null);
  const [sheet, setSheet] = useState<Recipe | null>(null);

  const selected = recipes.find((r) => r.id === selectedId) ?? recipes[0] ?? null;
  const selectedIndex = selected ? recipes.indexOf(selected) : 0;
  const categoryCount = new Set(recipes.map((r) => r.category)).size;
  const pending = orders.filter((o) => !o.done).length;

  const remove = async (r: Recipe) => {
    const ok = await confirm('刪除這道食譜？', `「${r.name || '未命名料理'}」刪除後就找不回來了。`, '刪除');
    if (ok) {
      try {
        await deleteRecipe(r.id);
        if (selectedId === r.id) setSelectedId(null);
      } catch (e: any) {
        notify(e?.message || '刪除失敗，請再試一次。');
      }
    }
  };

  const tabItem = (t: Tab, label: string, n: number) => {
    const active = tab === t;
    return (
      <Pressable onPress={() => setTab(t)} style={styles.tab} accessibilityRole="tab" accessibilityState={{ selected: active }}>
        <Text style={sans(16, active ? colors.ink : colors.muted, active ? 'bold' : 'regular')}>
          {label}  {pad2(n)}
        </Text>
        {active && <View style={styles.tabBar} />}
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView>
        <View style={[styles.workspace, { paddingHorizontal: pad }]}>
          {/* Title */}
          <View style={[styles.titleRow, phone && { flexDirection: 'column', alignItems: 'flex-start' }]}>
            <View style={{ flexShrink: 1 }}>
              <Text style={sans(11, colors.accent, 'bold')}>MY KITCHEN / 掌廚的人</Text>
              <Text style={[serif(phone ? 26 : 34), { marginTop: 14 }]}>把喜歡的味道，留下來。</Text>
              <Text style={[sans(14, colors.muted), { marginTop: 12 }]}>這是你的食譜小宇宙。慢慢收藏，也慢慢分享。</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, flexWrap: 'wrap' }}>
                <View style={[styles.dot, { backgroundColor: sync === 'offline' ? colors.accent : sync === 'ok' ? '#5c8a5a' : colors.rule }]} />
                <Text style={sans(12, colors.muted)}>{sync === 'offline' ? '離線中，連上網路後會自動同步' : sync === 'ok' ? '已連上雲端廚房 · 點餐會自動出現' : '連線中…'}</Text>
                <Pressable onPress={lock} hitSlop={8} style={{ marginLeft: 14 }} accessibilityRole="button">
                  <Text style={sans(12, colors.ink, 'bold')}>離開廚房</Text>
                </Pressable>
              </View>
            </View>
            <PillButton label="＋ 新增食譜" bg={colors.accent} style={[{ width: 174 }, phone && { marginTop: 18 }]} onPress={onCreate} />
          </View>

          {/* Tabs */}
          <View style={styles.tabs}>
            {tabItem('recipes', '我的食譜', recipes.length)}
            {tabItem('orders', '今日點餐', pending)}
          </View>
          <Rule />

          {tab === 'recipes' ? (
            <View style={[{ marginTop: 32 }, wide && { flexDirection: 'row', alignItems: 'flex-start' }]}>
              <View style={wide ? { flex: 1, marginRight: 48 } : undefined}>
                <Text style={serif(22)}>我的手作收藏</Text>
                <Text style={[sans(12, colors.muted), { marginTop: 12, marginBottom: 24 }]}>
                  {recipes.length} 道食譜  /  {categoryCount} 個分類
                </Text>

                <View style={styles.table}>
                  {!phone && (
                    <View style={styles.thead}>
                      <Text style={[sans(12, colors.muted), { flex: 1 }]}>料理</Text>
                      <Text style={[sans(12, colors.muted), styles.colMeta]}>料理時間</Text>
                      <Text style={[sans(12, colors.muted), styles.colStatus]}>分類</Text>
                      <Text style={[sans(12, colors.muted), styles.colActions]}>食譜操作</Text>
                    </View>
                  )}
                  {recipes.length === 0 && (
                    <Text style={[sans(14, colors.muted), { padding: 24 }]}>還沒有食譜，從「＋ 新增食譜」開始吧。</Text>
                  )}
                  {recipes.map((r, i) => {
                    const isSel = wide && selected?.id === r.id;
                    const status = (
                      <Chip
                        label={r.category}
                        bg={colors.sage}
                        color={colors.ink}
                        size={11}
                        height={28}
                        style={{ paddingHorizontal: 15 }}
                      />
                    );
                    const actions = (
                      <View style={[{ flexDirection: 'row' }, !phone && styles.colActions]}>
                        <Pressable onPress={() => onEdit(r)} hitSlop={8} accessibilityRole="button">
                          <Text style={sans(13, colors.ink, 'bold')}>編輯</Text>
                        </Pressable>
                        <Pressable onPress={() => remove(r)} hitSlop={8} style={{ marginLeft: phone ? 24 : 56 }} accessibilityRole="button">
                          <Text style={sans(13, colors.accent)}>刪除</Text>
                        </Pressable>
                      </View>
                    );
                    return (
                      <View key={r.id}>
                        {i > 0 && <Rule style={{ marginHorizontal: 19 }} />}
                        <Pressable
                          onPress={() => (wide ? setSelectedId(r.id) : setSheet(r))}
                          style={[styles.row, isSel && { backgroundColor: colors.sageLight }, phone && { height: 'auto', paddingVertical: 14 }]}
                        >
                          <Photo recipe={r} style={phone ? styles.thumbPhone : styles.thumb} />
                          <View style={{ flex: 1, marginLeft: phone ? 14 : 18 }}>
                            <Pressable onPress={() => setSheet(r)} hitSlop={6}>
                              <Text style={sans(phone ? 16 : 17, colors.ink, 'bold')} numberOfLines={1}>
                                {r.name || '未命名料理'}  ↗
                              </Text>
                            </Pressable>
                            <Text style={[sans(12, colors.muted), { marginTop: 8 }]} numberOfLines={1}>
                              {phone ? minutesLabel(r.minutes) || r.tagline || firstLine(r.description) : r.tagline || firstLine(r.description)}
                            </Text>
                            {phone && (
                              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
                                {status}
                                {actions}
                              </View>
                            )}
                          </View>
                          {!phone && (
                            <>
                              <Text style={[sans(12, colors.muted), styles.colMeta]}>
                                {minutesLabel(r.minutes) || '—'}
                              </Text>
                              <View style={styles.colStatus}>{status}</View>
                              {actions}
                            </>
                          )}
                        </Pressable>
                      </View>
                    );
                  })}
                </View>

                <View style={styles.tip}>
                  <Text style={sans(15, colors.ink, 'bold')}>一點小提醒</Text>
                  <Text style={[sans(13), { marginTop: 10, lineHeight: 19 }]}>這裡的每一道食譜，都會依分類出現在「來吃飯的」菜單上。</Text>
                </View>
              </View>

              {wide && selected && (
                <View style={styles.preview}>
                  <Text style={sans(12, colors.accent, 'bold')}>翻開這一道</Text>
                  <Photo recipe={selected} tall initialSize={56} style={styles.previewPhoto} />
                  <Text style={[sans(10, colors.muted), { marginTop: 22 }]}>RECIPE NO. {pad2(selectedIndex + 1)}</Text>
                  <Text style={[serif(28), { marginTop: 10 }]} numberOfLines={1}>{selected.name || '未命名料理'}</Text>
                  <Text style={[sans(14, colors.muted), { marginTop: 10, lineHeight: 21, minHeight: 42 }]} numberOfLines={2}>
                    {selected.description}
                  </Text>
                  <Rule style={{ marginTop: 22, marginBottom: 17 }} />
                  <Stats recipe={selected} />
                  <PillButton label="打開完整食譜  ↗" style={{ marginTop: 40 }} onPress={() => setSheet(selected)} />
                  <Text style={[sans(11, colors.muted), { marginTop: 27 }]}>最後更新：{formatUpdated(selected.updatedAt)}</Text>
                </View>
              )}
            </View>
          ) : (
            <Orders orders={orders} />
          )}
        </View>
        <Footer />
      </ScrollView>
      <RecipeSheet showLink recipe={sheet} index={sheet ? recipes.indexOf(sheet) : undefined} onClose={() => setSheet(null)} />
    </View>
  );
}

function Orders({ orders }: { orders: Order[] }) {
  const { recipes, setOrderDone } = useStore();
  const { wide } = useLayout();
  const sorted = [...orders].sort((a, b) => Number(a.done) - Number(b.done) || b.createdAt - a.createdAt);
  const time = (ts: number) => {
    const d = new Date(ts);
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  };
  return (
    <View style={{ marginTop: 32 }}>
      <Text style={serif(22)}>今天的心願菜單</Text>
      <Text style={[sans(12, colors.muted), { marginTop: 12, marginBottom: 24 }]}>
        {orders.filter((o) => !o.done).length} 張等開飯  /  {orders.filter((o) => o.done).length} 張已上桌
      </Text>
      {orders.length === 0 && (
        <View style={styles.tip}>
          <Text style={sans(15, colors.ink, 'bold')}>還沒有人點餐</Text>
          <Text style={[sans(13), { marginTop: 10 }]}>切到「來吃飯的」挑幾道料理送出，就會出現在這裡。</Text>
        </View>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20 }}>
        {sorted.map((o, i) => (
          <View key={o.id} style={[styles.order, { width: wide ? 416 : '100%' }, o.done && { opacity: 0.6 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={sans(11, colors.accent, 'bold')}>ORDER · {time(o.createdAt)} 送出</Text>
              <Chip label={o.done ? '已上桌' : '等開飯'} bg={o.done ? colors.tableHeader : colors.sage} size={11} height={26} />
            </View>
            <Text style={[serif(22), { marginTop: 8 }]}>第 {pad2(orders.length - orders.indexOf(o))} 張心願菜單</Text>
            <Rule style={{ marginVertical: 16 }} />
            {o.lines.map((l) => {
              const r = recipes.find((x) => x.id === l.recipeId);
              return (
                <View key={l.recipeId} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  {r ? <Photo recipe={r} style={{ width: 44, height: 44, borderRadius: 8 }} /> : <View style={{ width: 44, height: 44, borderRadius: 8, backgroundColor: colors.sage }} />}
                  <Text style={[sans(15, colors.ink, 'bold'), { flex: 1, marginLeft: 12 }]}>{l.name}</Text>
                  <Text style={sans(14, colors.muted)}>× {l.qty}</Text>
                </View>
              );
            })}
            <PillButton
              label={o.done ? '還沒好，改回等開飯' : '上桌了  ✓'}
              bg={o.done ? colors.cancel : colors.ink}
              color={o.done ? colors.ink : colors.white}
              align="center"
              style={{ marginTop: 8 }}
              onPress={() => setOrderDone(o.id, !o.done).catch((e) => notify(e?.message || '更新失敗'))}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  workspace: { paddingTop: 30, paddingBottom: 32, maxWidth: 1440, width: '100%', alignSelf: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tabs: { flexDirection: 'row', marginTop: 38, height: 57 },
  tab: { marginRight: 56, paddingTop: 11, height: 57 },
  tabBar: { position: 'absolute', left: 0, right: -8, bottom: 0, height: 2, backgroundColor: colors.ink },
  table: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.rule, borderRadius: 14, overflow: 'hidden' },
  thead: { height: 44, backgroundColor: colors.tableHeader, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 19 },
  row: { height: 106, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 19 },
  thumb: { width: 94, height: 74, borderRadius: 10 },
  thumbPhone: { width: 80, height: 80, borderRadius: 10 },
  colMeta: { width: 147 },
  colStatus: { width: 128 },
  colActions: { width: 140 },
  tip: { backgroundColor: colors.sage, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 16, marginTop: 28 },
  preview: { width: 416, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.rule, borderRadius: 16, padding: 23, paddingTop: 18 },
  previewPhoto: { width: '100%', aspectRatio: 368 / 214, borderRadius: 10, marginTop: 18 },
  dot: { width: 7, height: 7, borderRadius: 4, marginRight: 8 },
  order: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.rule, borderRadius: 16, padding: 23 },
});
