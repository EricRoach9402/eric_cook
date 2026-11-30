import * as ImagePicker from 'expo-image-picker';
import { File, Paths } from 'expo-file-system';
import React, { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, TextStyle, View, ViewStyle } from 'react-native';
import { CATEGORIES, newIngredient, newStep, Photo as PhotoT, photoSource, Recipe, uid } from '../data';
import { useStore } from '../store';
import { colors, sans, serif } from '../theme';
import { Footer, Photo, PillButton, Rule, StepNumber, useLayout } from '../ui';

/** Copies a picked image into the app's document folder so it survives cache clears. */
async function persistImage(uri: string): Promise<string> {
  if (Platform.OS === 'web') return uri;
  try {
    const ext = uri.split('.').pop()?.split('?')[0] || 'jpg';
    const dest = new File(Paths.document, `${uid('photo')}.${ext}`);
    await new File(uri).copy(dest);
    return dest.uri;
  } catch {
    return uri;
  }
}

export default function RecipeEditor({ initial, isNew, onDone }: { initial: Recipe; isNew: boolean; onDone: () => void }) {
  const { saveRecipe } = useStore();
  const { wide, pad, phone } = useLayout();
  const [r, setR] = useState<Recipe>(initial);
  const [catOpen, setCatOpen] = useState(false);
  const [error, setError] = useState('');
  const [saveError, setSaveError] = useState('');

  const set = <K extends keyof Recipe>(k: K, v: Recipe[K]) => setR((x) => ({ ...x, [k]: v }));

  const choose = async (): Promise<PhotoT | null> => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [3, 2], quality: 0.6 });
    if (res.canceled || !res.assets?.[0]) return null;
    return { uri: await persistImage(res.assets[0].uri) };
  };
  const pickPhoto = async () => {
    const p = await choose();
    if (p) set('photo', p);
  };
  const setStepPhoto = (i: number, photo: PhotoT) => setR((x) => ({ ...x, steps: x.steps.map((s, j) => (j === i ? { ...s, photo } : s)) }));
  const pickStepPhoto = async (i: number) => {
    const p = await choose();
    if (p) setStepPhoto(i, p);
  };

  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (!r.name.trim()) {
      setError('先幫這道料理取個名字吧。');
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      await saveRecipe({
      ...r,
      name: r.name.trim(),
      minutes: Math.max(0, r.minutes || 0),
      servings: Math.max(0, r.servings || 0),
      link: r.link.trim(),
      ingredients: r.ingredients.filter((i) => i.name.trim() || i.amount.trim()),
      steps: r.steps.filter((s) => s.title.trim() || s.body.trim()),
      });
      onDone();
    } catch (e: any) {
      setSaveError(e?.message || '儲存失敗，請再試一次。');
    } finally {
      setSaving(false);
    }
  };

  const numField = (value: number, suffix: string, onChange: (n: number) => void, label: string) => (
    <View style={[styles.input, { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', flex: 1 }]}>
      <TextInput
        accessibilityLabel={label}
        value={value ? String(value) : ''}
        onChangeText={(t) => onChange(parseInt(t.replace(/\D/g, ''), 10) || 0)}
        keyboardType="number-pad"
        style={[styles.inputText, { width: Math.max(1, String(value || '').length) * 9 + 10, paddingRight: 4 }]}
      />
      <Text style={sans(14)}>{suffix}</Text>
    </View>
  );

  const profile = (
    <View style={wide ? { width: 390 } : undefined}>
      <View style={styles.cover}>
        <Photo recipe={r} tall initialSize={56} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} />
        <PillButton label={r.photo ? '更換照片' : '加一張照片'} bg={colors.bg} color={colors.ink} style={styles.coverBtn} onPress={pickPhoto} />
      </View>

      <Text style={[serif(21), { marginTop: 27 }]}>料理的小檔案</Text>
      <Text style={[styles.label, { marginTop: 18 }]}>分類</Text>
      <Pressable style={styles.input} onPress={() => setCatOpen((o) => !o)} accessibilityRole="button">
        <Text style={styles.inputText}>{r.category}  ⌄</Text>
      </Pressable>
      {catOpen && (
        <View style={styles.dropdown}>
          {CATEGORIES.map((c) => (
            <Pressable
              key={c}
              onPress={() => {
                set('category', c);
                setCatOpen(false);
              }}
              style={[styles.option, c === r.category && { backgroundColor: colors.sageLight }]}
            >
              <Text style={sans(14, colors.ink, c === r.category ? 'bold' : 'regular')}>{c}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <View style={{ flexDirection: 'row', marginTop: 22, gap: 24 }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>料理時間</Text>
          <View style={{ flexDirection: 'row' }}>{numField(r.minutes, ' 分鐘', (n) => set('minutes', n), '料理時間（分鐘）')}</View>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>份量</Text>
          <View style={{ flexDirection: 'row' }}>{numField(r.servings, ' 人份', (n) => set('servings', n), '份量（人份）')}</View>
        </View>
      </View>

      <View style={styles.visibility}>
        <Text style={sans(16, colors.ink, 'bold')}>完整食譜連結</Text>
        <Text style={[sans(12), { marginTop: 8 }]}>例如 Notion 頁面，在食譜裡會多一個「打開完整做法」。</Text>
        <TextInput
          value={r.link}
          onChangeText={(t) => set('link', t)}
          placeholder="https://"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          style={[styles.input, styles.inputText, { marginTop: 12, backgroundColor: colors.white }]}
          accessibilityLabel="完整食譜連結"
        />
      </View>

      <View style={styles.personal}>
        <Text style={serif(19)}>留一點自己的味道。</Text>
        <Text style={[sans(12, colors.muted), { marginTop: 18 }]}>食譜不用完美，喜歡就值得記下來。</Text>
      </View>
    </View>
  );

  const ingredients = (
    <View style={wide ? { width: 315 } : undefined}>
      <Text style={serif(21)}>01  準備食材</Text>
      <Text style={[sans(12, colors.muted), { marginTop: 14 }]}>{r.servings > 0 ? `以 ${r.servings} 人份為準` : '份量照你的習慣'}</Text>
      <View style={{ flexDirection: 'row', marginTop: 20, marginBottom: 12 }}>
        <Text style={[sans(11, colors.muted), { flex: 1 }]}>食材</Text>
        <Text style={[sans(11, colors.muted), { width: 94 + 26 }]}>份量</Text>
      </View>
      <View style={{ gap: 6 }}>
        {r.ingredients.map((it, i) => (
          <View key={it.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <TextInput
              value={it.name}
              placeholder="食材"
              placeholderTextColor={colors.rule}
              onChangeText={(t) => set('ingredients', r.ingredients.map((x, j) => (j === i ? { ...x, name: t } : x)))}
              style={[styles.input, styles.inputText, styles.small, { flex: 1, minWidth: 0, width: 0 }]}
            />
            <TextInput
              value={it.amount}
              placeholder="份量"
              placeholderTextColor={colors.rule}
              onChangeText={(t) => set('ingredients', r.ingredients.map((x, j) => (j === i ? { ...x, amount: t } : x)))}
              style={[styles.input, styles.inputText, styles.small, { width: 94, minWidth: 0 }]}
            />
            <RemoveButton label={`移除${it.name || '食材'}`} onPress={() => set('ingredients', r.ingredients.filter((_, j) => j !== i))} />
          </View>
        ))}
      </View>
      <Pressable onPress={() => set('ingredients', [...r.ingredients, newIngredient()])} style={{ marginTop: 27 }} hitSlop={8}>
        <Text style={sans(13, colors.accent, 'bold')}>＋ 新增食材</Text>
      </Pressable>
    </View>
  );

  const steps = (
    <View style={{ flex: 1 }}>
      <Text style={serif(21)}>02  開始料理</Text>
      <Text style={[sans(12, colors.muted), { marginTop: 14, marginBottom: 20 }]}>按照你的節奏，一步一步來。</Text>
      <View style={{ gap: 12 }}>
        {r.steps.map((s, i) => (
          <View key={s.id} style={styles.stepCard}>
            <StepNumber n={i + 1} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <TextInput
                value={s.title}
                placeholder="這一步叫什麼？"
                placeholderTextColor={colors.muted}
                onChangeText={(t) => set('steps', r.steps.map((x, j) => (j === i ? { ...x, title: t } : x)))}
                style={[sans(14, colors.ink, 'bold'), styles.bare]}
              />
              <TextInput
                value={s.body}
                multiline
                placeholder="怎麼做、要注意什麼……"
                placeholderTextColor={colors.rule}
                onChangeText={(t) => set('steps', r.steps.map((x, j) => (j === i ? { ...x, body: t } : x)))}
                style={[sans(12, colors.muted), styles.bare, { marginTop: 6, lineHeight: 18, minHeight: 36 }]}
              />
              <StepPhotoSlot
                photo={s.photo ?? null}
                n={i + 1}
                onPick={() => pickStepPhoto(i)}
                onRemove={() => setStepPhoto(i, null)}
              />
            </View>
            <RemoveButton label={`移除第 ${i + 1} 步`} onPress={() => set('steps', r.steps.filter((_, j) => j !== i))} />
          </View>
        ))}
      </View>
      <Pressable onPress={() => set('steps', [...r.steps, newStep()])} style={{ marginTop: 27 }} hitSlop={8}>
        <Text style={sans(13, colors.accent, 'bold')}>＋ 新增步驟</Text>
      </Pressable>
    </View>
  );

  const editor = (
    <View style={[styles.editor, wide ? { flex: 1, marginLeft: 32 } : { marginTop: 32 }]}>
      <Text style={sans(13, colors.ink, 'bold')}>料理的名字</Text>
      <TextInput
        value={r.name}
        placeholder="例如：奶油野菇寬麵"
        placeholderTextColor={colors.muted}
        onChangeText={(t) => {
          set('name', t);
          if (error) setError('');
        }}
        style={[styles.input, styles.inputText, { height: 48, marginTop: 12 }, !!error && { borderColor: colors.accent }]}
      />
      {!!error && <Text style={[sans(12, colors.accent), { marginTop: 6 }]}>{error}</Text>}
      <Text style={[sans(13, colors.ink, 'bold'), { marginTop: 22 }]}>一句話介紹</Text>
      <TextInput
        value={r.description}
        multiline
        placeholder="這道菜是什麼味道？"
        placeholderTextColor={colors.muted}
        onChangeText={(t) => set('description', t)}
        style={[styles.input, styles.inputText, { height: 73, marginTop: 12, paddingTop: 10, lineHeight: 20, textAlignVertical: 'top' }]}
      />
      <Rule style={{ marginTop: 27, marginBottom: 24 }} />
      <View style={wide ? { flexDirection: 'row' } : undefined}>
        {ingredients}
        {wide ? <View style={styles.colDivider} /> : <Rule style={{ marginVertical: 28 }} />}
        {steps}
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled">
        <View style={[styles.workspace, { paddingHorizontal: pad }]}>
          <Pressable onPress={onDone} hitSlop={8} style={{ alignSelf: 'flex-start' }}>
            <Text style={sans(13, colors.muted)}>← 返回我的食譜</Text>
          </Pressable>
          <View style={[styles.titleRow, phone && { flexDirection: 'column', alignItems: 'flex-start' }]}>
            <View style={{ flexShrink: 1 }}>
              <Text style={serif(phone ? 26 : 34)}>{isNew ? '寫下一份新味道' : '編輯一份好味道'}</Text>
              <Text style={[sans(14, colors.muted), { marginTop: 14 }]}>把食材、步驟，還有你的獨家小秘訣記下來。</Text>
            </View>
            <View style={[{ flexDirection: 'row', gap: 18 }, phone && { marginTop: 18 }]}>
              <PillButton label="取消" bg={colors.cancel} color={colors.ink} style={{ width: 92 }} onPress={onDone} textStyle={{ paddingLeft: 2 }} />
              <PillButton label={saving ? '儲存中…' : '儲存食譜  ✓'} bg={colors.accent} style={{ width: 192 }} onPress={save} disabled={saving} />
            </View>
          </View>

          {!!saveError && <Text style={[sans(13, colors.accent), { marginTop: 12 }]}>{saveError}</Text>}
          <View style={[{ marginTop: phone ? 28 : 46 }, wide && { flexDirection: 'row', alignItems: 'flex-start' }]}>
            {profile}
            {editor}
          </View>
        </View>
        <Footer />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Reserved photo area under each step: dashed placeholder, or the photo with change/remove. */
function StepPhotoSlot({ photo, n, onPick, onRemove }: { photo: PhotoT; n: number; onPick: () => void; onRemove: () => void }) {
  const src = photoSource(photo);
  if (!src) {
    return (
      <Pressable onPress={onPick} style={({ pressed }) => [styles.stepSlot, pressed && { backgroundColor: colors.sageLight }]} accessibilityRole="button" accessibilityLabel={`為第 ${n} 步加照片`}>
        <Text style={sans(12, colors.muted, 'medium')}>＋ 步驟照片</Text>
      </Pressable>
    );
  }
  return (
    <View style={{ marginTop: 10 }}>
      <Image source={src} resizeMode="cover" style={styles.stepImg} accessibilityLabel={`第 ${n} 步照片`} />
      <View style={{ flexDirection: 'row', gap: 18, marginTop: 8 }}>
        <Pressable onPress={onPick} hitSlop={6} accessibilityRole="button">
          <Text style={sans(12, colors.ink, 'bold')}>更換</Text>
        </Pressable>
        <Pressable onPress={onRemove} hitSlop={6} accessibilityRole="button">
          <Text style={sans(12, colors.accent)}>移除照片</Text>
        </Pressable>
      </View>
    </View>
  );
}

function RemoveButton({ onPress, label }: { onPress: () => void; label: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" accessibilityLabel={label} style={{ width: 16, alignItems: 'center' }}>
      <Text style={sans(14, colors.muted)}>×</Text>
    </Pressable>
  );
}

const input: ViewStyle & TextStyle = { backgroundColor: colors.input, borderWidth: 1, borderColor: colors.rule, borderRadius: 8, height: 44, paddingHorizontal: 13, justifyContent: 'center' };

const styles = StyleSheet.create({
  workspace: { paddingTop: 27, paddingBottom: 32, maxWidth: 1440, width: '100%', alignSelf: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18 },
  cover: { width: '100%', aspectRatio: 390 / 258, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.sage },
  coverBtn: { position: 'absolute', right: 20, bottom: 18, paddingHorizontal: 20 },
  label: { ...sans(12, colors.muted), marginBottom: 12 },
  input,
  inputText: { ...sans(14), outlineStyle: 'none' } as unknown as TextStyle,
  small: { height: 34, paddingVertical: 0 },
  bare: { padding: 0, outlineStyle: 'none' } as unknown as TextStyle,
  dropdown: { marginTop: 6, borderWidth: 1, borderColor: colors.rule, borderRadius: 8, backgroundColor: colors.white, overflow: 'hidden' },
  option: { paddingHorizontal: 13, paddingVertical: 11 },
  visibility: { backgroundColor: colors.sage, borderRadius: 12, marginTop: 27, paddingHorizontal: 18, paddingVertical: 16 },
  personal: { backgroundColor: colors.beige, borderRadius: 12, marginTop: 28, paddingHorizontal: 18, paddingTop: 16, paddingBottom: 26 },
  editor: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.rule, borderRadius: 16, padding: 27, paddingTop: 22 },
  colDivider: { width: 1, backgroundColor: colors.rule, marginHorizontal: 28, alignSelf: 'stretch' },
  stepSlot: { marginTop: 10, height: 64, borderRadius: 8, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.rule, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  stepImg: { width: '100%', maxWidth: 280, aspectRatio: 3 / 2, borderRadius: 8 },
  stepCard: { flexDirection: 'row', backgroundColor: colors.step, borderRadius: 10, padding: 14, paddingTop: 11 },
});
