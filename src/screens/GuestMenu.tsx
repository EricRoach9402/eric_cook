import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Category, CATEGORY_EN, DEFAULT_TABLE_NOTE, firstLine, groupByCategory, minutesLabel, Order, pad2, Recipe } from '../data';
import { useStore } from '../store';
import { colors, sans, serif } from '../theme';
import { Chip, Footer, Photo, PillButton, RecipeSheet, Rule, useLayout } from '../ui';

export default function GuestMenu() {
  const { recipes, cart, addToCart, decrementCart, submitOrder } = useStore();
  const { wide, pad, phone, width } = useLayout();
  const insets = useSafeAreaInsets();
  const scroll = useRef<any>(null);
  const [ticketY, setTicketY] = useState(0);
  const [sent, setSent] = useState<Order | null>(null);
  const [open, setOpen] = useState<Recipe | null>(null);

  const menu = recipes;
  const groups = groupByCategory(menu);
  const [sectionY, setSectionY] = useState<Partial<Record<Category, number>>>({});
  const count = cart.reduce((n, c) => n + c.qty, 0);
  const lines = cart
    .map((c) => ({ ...c, recipe: recipes.find((r) => r.id === c.recipeId) }))
    .filter((l): l is typeof l & { recipe: Recipe } => !!l.recipe);

  const cols = width >= 700 ? 2 : 1;

  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const submit = async () => {
    setSending(true);
    setSendError('');
    try {
      setSent(await submitOrder());
    } catch (e: any) {
      setSendError(e?.message || '送不出去，請再試一次。');
    } finally {
      setSending(false);
    }
  };

  const ticket = (
    <View style={[styles.ticket, wide && { width: 416 }]}>
      <View style={styles.ticketAccent} />
      <Text style={[sans(11, colors.accent, 'bold'), { marginTop: 24, letterSpacing: 0.3 }]}>YOUR LITTLE FEAST</Text>
      <View style={styles.ticketTitleRow}>
        <Text style={serif(28)}>我的餐桌</Text>
        <Chip label={`${lines.length} 道料理`} style={{ minWidth: 86 }} />
      </View>
      <Text style={[sans(13, colors.muted), { marginTop: 18 }]}>這一餐，想和你一起慢慢吃。</Text>
      <Rule style={{ marginTop: 27 }} />

      {sent && lines.length === 0 ? (
        <View style={{ paddingVertical: 36 }}>
          <Text style={serif(22)}>收到了，等開飯！</Text>
          <Text style={[sans(13, colors.muted), { marginTop: 10, lineHeight: 20 }]}>
            廚師已經收到你的心願菜單（{sent.lines.reduce((n, l) => n + l.qty, 0)} 份）。{'\n'}18:30，記得留個胃。
          </Text>
          <PillButton label="再點一些" bg={colors.sage} color={colors.ink} style={{ marginTop: 22, alignSelf: 'flex-start' }} onPress={() => setSent(null)} />
        </View>
      ) : (
        <>
          <View style={{ paddingTop: 27, gap: 34 }}>
            {lines.length === 0 && (
              <Text style={[sans(13, colors.muted), { lineHeight: 20 }]}>還沒有挑料理。{'\n'}從{wide ? '左邊' : '上面'}的菜單，選幾道喜歡的吧。</Text>
            )}
            {lines.map((l) => (
              <View key={l.recipeId} style={styles.lineRow}>
                <Photo recipe={l.recipe} style={styles.lineThumb} />
                <View style={{ flex: 1, marginLeft: 16 }}>
                  <Text style={sans(16, colors.ink, 'bold')} numberOfLines={1}>{l.recipe.name}</Text>
                  <Text style={[sans(12, colors.muted), { marginTop: 10 }]} numberOfLines={1}>
                    {l.recipe.tableNote || DEFAULT_TABLE_NOTE[l.recipe.category]}
                  </Text>
                </View>
                <Pressable onPress={() => decrementCart(l.recipeId)} hitSlop={8} style={styles.minus} accessibilityLabel={`少一份${l.recipe.name}`}>
                  <Text style={sans(14, colors.muted, 'bold')}>−</Text>
                </Pressable>
                <Text style={[sans(14, colors.muted), { width: 30, textAlign: 'right' }]}>× {l.qty}</Text>
              </View>
            ))}
          </View>
          <Rule style={{ marginTop: 48 }} />
          <View style={styles.totalRow}>
            <Text style={sans(14, colors.muted)}>今晚的小幸福</Text>
            <Text style={sans(19, colors.ink, 'bold')}>共 {count} 份</Text>
          </View>
          <View style={styles.dinnerNote}>
            <Text style={[sans(12, colors.muted), { lineHeight: 18 }]}>不算金額，只算一起吃飯的時光。{'\n'}送出後，廚師就會收到你的心願菜單。</Text>
          </View>
          <PillButton
            label={sending ? '送出中…' : '送出，等開飯！  →'}
            bg={colors.accent}
            height={54}
            align="center"
            textStyle={{ fontSize: 16 }}
            style={{ marginTop: 28 }}
            disabled={count === 0 || sending}
            onPress={submit}
          />
          {!!sendError && <Text style={[sans(12, colors.accent), { textAlign: 'center', marginTop: 12 }]}>{sendError}</Text>}
          <Text style={[sans(12, colors.muted), { textAlign: 'center', marginTop: 26 }]}>料理會依照當天食材，用心準備。</Text>
        </>
      )}
    </View>
  );

  const kitchenNote = (
    <View style={[styles.kitchenNote, wide && { width: 416 }]}>
      <Text style={serif(19)}>來我家吃飯吧。</Text>
      <Text style={[sans(13), { marginTop: 14 }]}>這裡沒有結帳，只有「再吃一點」。</Text>
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: phone && count > 0 ? 80 : 0 }}>
        <View style={[styles.workspace, { paddingHorizontal: pad }, wide && { flexDirection: 'row', alignItems: 'flex-start' }]}>
          <View style={wide ? { flex: 1, marginRight: 48 } : undefined}>
            {/* Welcome */}
            <View style={[styles.hero, !wide && { height: 'auto', paddingBottom: 24 }, phone && { paddingHorizontal: 20 }]}>
              <View style={{ flex: 1 }}>
                <Text style={sans(11, colors.ink, 'bold')}>THE TABLE IS SET  /  私人廚房</Text>
                <Text style={[serif(phone ? 28 : 38), { marginTop: phone ? 14 : 18 }]}>今天，想吃點什麼？</Text>
                <Text style={[sans(15), { marginTop: phone ? 12 : 20, lineHeight: 22 }]}>
                  沒有制式菜單，只有今天想為你做的料理。{'\n'}挑幾道喜歡的，把晚餐交給我。
                </Text>
                {phone && (
                  <View style={styles.invitePill}>
                    <Text style={serif(15)}>今晚開飯</Text>
                    <Text style={[serif(17, colors.accent), { marginLeft: 10 }]}>18:30</Text>
                    <Text style={[sans(11, colors.muted), { marginLeft: 10 }]}>留個胃，一起吃。</Text>
                  </View>
                )}
              </View>
              {!phone && (
                <View style={styles.invite}>
                  <Text style={serif(22)}>今晚開飯</Text>
                  <Text style={[serif(25, colors.accent), { marginTop: 6 }]}>18:30</Text>
                  <Text style={[sans(11, colors.muted), { marginTop: 10 }]}>留個胃，一起吃。</Text>
                </View>
              )}
            </View>

            {/* Section head */}
            <View style={styles.sectionHead}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', flex: 1 }}>
                <Text style={[serif(25), { marginRight: phone ? 12 : 50 }]}>今日手作</Text>
                <Text style={sans(13, colors.muted)}>{menu.length} 道料理，都是我的拿手好菜</Text>
              </View>
            </View>

            {/* Category jump bar */}
            {groups.length > 1 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }} style={{ marginBottom: 8 }}>
                {groups.map((g) => (
                  <Pressable
                    key={g.category}
                    onPress={() => scroll.current?.scrollTo({ y: 28 + (sectionY[g.category] ?? 0) - 8, animated: true })}
                    style={({ pressed }) => [styles.jump, pressed && { backgroundColor: colors.sage }]}
                    accessibilityRole="button"
                  >
                    <Text style={sans(13, colors.ink, 'medium')}>{g.category}</Text>
                    <Text style={[sans(11, colors.muted), { marginLeft: 6 }]}>{g.recipes.length}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}

            {menu.length === 0 && <Text style={[sans(14, colors.muted), { paddingVertical: 40 }]}>廚房今天休息中，晚點再來看看。</Text>}

            {groups.map((g) => (
              <View key={g.category} onLayout={(e) => {
                const y = e.nativeEvent.layout.y;
                setSectionY((m) => (m[g.category] === y ? m : { ...m, [g.category]: y }));
              }}>
                <View style={styles.catHead}>
                  <Text style={serif(22)}>{g.category}</Text>
                  <Text style={[styles.catEn, { marginLeft: 12 }]}>{CATEGORY_EN[g.category]}</Text>
                  <View style={{ flex: 1 }} />
                  <Text style={sans(12, colors.muted)}>{pad2(g.recipes.length)} 道</Text>
                </View>
                <View style={styles.grid}>
                  {g.recipes.map((r) => (
                    <DishCard
                      key={r.id}
                      recipe={r}
                      compact={phone}
                      width={cols === 2 ? '48.6%' : '100%'}
                      inCart={cart.some((c) => c.recipeId === r.id)}
                      onOpen={() => setOpen(r)}
                      onAdd={() => {
                        setSent(null);
                        addToCart(r.id);
                      }}
                    />
                  ))}
                </View>
              </View>
            ))}
          </View>

          <View style={!wide && { marginTop: 32 }} onLayout={(e) => setTicketY(e.nativeEvent.layout.y)}>
            {ticket}
            {kitchenNote}
          </View>
        </View>
        <Footer />
      </ScrollView>

      {phone && count > 0 && (
        <Pressable
          onPress={() => scroll.current?.scrollTo({ y: ticketY - 12, animated: true })}
          style={[styles.dock, { bottom: insets.bottom + 12 }]}
          accessibilityRole="button"
        >
          <Text style={sans(14, colors.white, 'bold')}>我的餐桌 · 共 {count} 份</Text>
          <Text style={sans(14, colors.white, 'bold')}>去看看 →</Text>
        </Pressable>
      )}

      <RecipeSheet recipe={open} onClose={() => setOpen(null)} />
    </View>
  );
}

function DishCard({ recipe: r, compact, width, inCart, onOpen, onAdd }: { recipe: Recipe; compact: boolean; width: any; inCart: boolean; onOpen: () => void; onAdd: () => void }) {
  const sub = r.highlights || firstLine(r.description);
  const time = minutesLabel(r.minutes);
  const add = (
    <PillButton
      label="＋ 加入"
      height={34}
      bg={inCart ? colors.sage : colors.ink}
      color={inCart ? colors.ink : colors.white}
      textStyle={{ fontSize: 13 }}
      style={{ paddingHorizontal: 14, minWidth: 86 }}
      onPress={onAdd}
    />
  );
  // Phone, or a dish without a photo: a compact row card.
  if (compact || !r.photo) {
    return (
      <View style={[styles.card, styles.rowCard, { width }]}>
        <Pressable onPress={onOpen} accessibilityLabel={`看看${r.name}`} style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <Photo recipe={r} style={styles.rowThumb} />
          <View style={{ flex: 1, marginLeft: 14, marginRight: 10 }}>
            <Text style={serif(18)} numberOfLines={1}>{r.name}</Text>
            {(!!sub || !!time) && (
              <Text style={[sans(12, colors.muted), { marginTop: 6 }]} numberOfLines={1}>
                {[sub, time].filter(Boolean).join('  ·  ')}
              </Text>
            )}
          </View>
        </Pressable>
        {add}
      </View>
    );
  }
  return (
    <View style={[styles.card, { width }]}>
      <Pressable onPress={onOpen} accessibilityLabel={`看看${r.name}`}>
        <Photo recipe={r} style={{ width: '100%', aspectRatio: 428 / 150 }} />
        <Chip label={r.category} bg={colors.bg} style={{ position: 'absolute', left: 12, top: 10 }} />
      </Pressable>
      <View style={styles.cardBody}>
        <Text style={serif(20)} numberOfLines={1}>{r.name}</Text>
        <Text style={[sans(12, colors.muted), { marginTop: 6 }]} numberOfLines={1}>{sub || ' '}</Text>
        <View style={styles.cardFoot}>
          <Text style={sans(11, colors.muted)}>{time}</Text>
          {add}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  jump: { flexDirection: 'row', alignItems: 'baseline', height: 34, paddingHorizontal: 14, paddingTop: 7, borderRadius: 17, borderWidth: 1, borderColor: colors.rule, backgroundColor: colors.white },
  catHead: { flexDirection: 'row', alignItems: 'baseline', marginTop: 24, marginBottom: 14, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: colors.rule },
  catEn: { fontSize: 10, color: colors.muted, fontWeight: '500', letterSpacing: 0.6 },
  rowCard: { flexDirection: 'row', alignItems: 'center', padding: 12, paddingRight: 14 },
  rowThumb: { width: 64, height: 64, borderRadius: 10 },
  workspace: { paddingTop: 28, paddingBottom: 48, maxWidth: 1440, width: '100%', alignSelf: 'center' },
  hero: { backgroundColor: colors.sage, borderRadius: 18, height: 220, paddingHorizontal: 28, paddingTop: 24, flexDirection: 'row', overflow: 'hidden' },
  invite: { width: 168, height: 150, borderRadius: 84, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', marginTop: 12, marginLeft: 16, marginRight: 9 },
  invitePill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: colors.bg, borderRadius: 22, height: 44, paddingHorizontal: 18, marginTop: 18 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', marginTop: 27, marginBottom: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 },
  card: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.rule, borderRadius: 14, overflow: 'hidden' },
  cardBody: { paddingHorizontal: 17, paddingTop: 10, paddingBottom: 15 },
  cardFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  ticket: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.rule, borderRadius: 18, paddingHorizontal: 27, paddingBottom: 32, overflow: 'hidden' },
  ticketAccent: { position: 'absolute', left: 0, right: 0, top: 0, height: 6, backgroundColor: colors.accent },
  ticketTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  lineRow: { flexDirection: 'row', alignItems: 'center' },
  lineThumb: { width: 68, height: 68, borderRadius: 10 },
  minus: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.tableHeader, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  totalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22 },
  dinnerNote: { backgroundColor: colors.paper, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 15, marginTop: 40 },
  kitchenNote: { backgroundColor: colors.sage, borderRadius: 14, paddingHorizontal: 24, paddingVertical: 20, marginTop: 24 },
  dock: { position: 'absolute', left: 20, right: 20, height: 52, borderRadius: 26, backgroundColor: colors.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
});
