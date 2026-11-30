import React from 'react';
import {
  Alert,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { minutesLabel, Photo as PhotoT, photoSource, Recipe, servingsLabel } from './data';
import { colors, sans, serif, WIDE } from './theme';

export type Role = 'guest' | 'chef';

export function useLayout() {
  const { width } = useWindowDimensions();
  const wide = width >= WIDE;
  const pad = wide ? 48 : width >= 600 ? 32 : 20;
  return { width, wide, pad, phone: width < 600 };
}

/* ---------- Header / footer ---------- */

export function Header({ role, onRole }: { role: Role; onRole: (r: Role) => void }) {
  const { pad, phone } = useLayout();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top, paddingHorizontal: pad, backgroundColor: colors.bg }}>
      <View style={[styles.header, phone && { height: 72 }]}>
        <View style={styles.brandRow}>
          <Text style={serif(phone ? 22 : 27)}>好好吃飯</Text>
          {!phone && <Text style={[styles.tagline, { marginLeft: 49 }]}>A LITTLE KITCHEN, A LOT OF LOVE.</Text>}
        </View>
        <RoleSwitch role={role} onRole={onRole} compact={phone} />
      </View>
      <View style={styles.rule} />
    </View>
  );
}

function RoleSwitch({ role, onRole, compact }: { role: Role; onRole: (r: Role) => void; compact: boolean }) {
  const w = compact ? 92 : 169;
  const h = compact ? 34 : 40;
  const item = (r: Role, label: string) => {
    const active = role === r;
    return (
      <Pressable
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        onPress={() => onRole(r)}
        style={[
          { width: w, height: h, borderRadius: h / 2, alignItems: 'center', justifyContent: 'center' },
          active && { backgroundColor: colors.ink },
        ]}
      >
        <Text style={sans(compact ? 13 : 14, active ? colors.white : colors.mutedAlt, 'medium')}>{label}</Text>
      </Pressable>
    );
  };
  return (
    <View style={[styles.switch, { borderRadius: (h + 10) / 2 }]}>
      {item('guest', '來吃飯的')}
      {item('chef', '掌廚的人')}
    </View>
  );
}

export function Footer() {
  const { pad, phone } = useLayout();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingHorizontal: pad, paddingBottom: insets.bottom }}>
      <View style={styles.rule} />
      <View style={[styles.footer, phone && { flexDirection: 'column', alignItems: 'flex-start', gap: 6, height: 'auto', paddingVertical: 18 }]}>
        <Text style={sans(12, colors.mutedAlt)}>好好吃飯，也好好生活。</Text>
        <Text style={styles.tagline}>MADE WITH LOVE, NOT FOR BUSINESS.</Text>
      </View>
    </View>
  );
}

/* ---------- Primitives ---------- */

type BtnProps = {
  label: string;
  onPress?: () => void;
  bg?: string;
  color?: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  disabled?: boolean;
  align?: 'left' | 'center';
};

export function PillButton({ label, onPress, bg = colors.ink, color = colors.white, height = 44, style, textStyle, disabled, align = 'left' }: BtnProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          backgroundColor: bg,
          height,
          borderRadius: height / 2,
          paddingHorizontal: 18,
          justifyContent: 'center',
          alignItems: align === 'center' ? 'center' : 'flex-start',
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      <Text style={[sans(14, color, 'bold'), textStyle]}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, bg = colors.sage, color = colors.ink, size = 12, height = 30, style }: { label: string; bg?: string; color?: string; size?: number; height?: number; style?: ViewStyle }) {
  return (
    <View style={[{ backgroundColor: bg, height, borderRadius: height / 2, paddingHorizontal: 12, justifyContent: 'center', alignSelf: 'flex-start' }, style]}>
      <Text style={sans(size, color)}>{label}</Text>
    </View>
  );
}

export function Photo({ recipe, style, tall, initialSize = 18 }: { recipe: Recipe; style: any; tall?: boolean; initialSize?: number }) {
  const src = photoSource(recipe.photo, tall);
  if (!src) {
    return (
      <View style={[style, { backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={serif(initialSize, colors.muted)}>{recipe.name.slice(0, 1) || '飯'}</Text>
      </View>
    );
  }
  return <Image source={src} style={style} resizeMode="cover" accessibilityLabel={`${recipe.name}照片`} />;
}

export function Rule({ style }: { style?: ViewStyle }) {
  return <View style={[styles.rule, style]} />;
}

/** Cross-platform confirm dialog (Alert buttons are not supported on web). */
export function confirm(title: string, message: string, okLabel: string): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(typeof window !== 'undefined' ? window.confirm(`${title}\n${message}`) : true);
  }
  return new Promise((resolve) =>
    Alert.alert(title, message, [
      { text: '再想想', style: 'cancel', onPress: () => resolve(false) },
      { text: okLabel, style: 'destructive', onPress: () => resolve(true) },
    ]),
  );
}

export function notify(message: string) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.alert(message);
  } else Alert.alert(message);
}

/* ---------- Full recipe sheet ---------- */

export function RecipeSheet({ recipe, onClose, index, showLink = false }: { recipe: Recipe | null; onClose: () => void; index?: number; showLink?: boolean }) {
  const { wide } = useLayout();
  const insets = useSafeAreaInsets();
  if (!recipe) return null;
  const ingredients = recipe.ingredients.filter((i) => i.name);
  const steps = recipe.steps.filter((s) => s.title || s.body);
  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.sheetBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="關閉" />
        <View style={[styles.sheet, wide ? styles.sheetWide : { paddingBottom: insets.bottom + 16, marginTop: insets.top + 40 }]}>
          <ScrollView style={wide ? { flexGrow: 0 } : undefined} contentContainerStyle={{ padding: 24 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={sans(12, colors.accent, 'bold')}>完整食譜</Text>
              <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button">
                <Text style={sans(14, colors.muted, 'bold')}>關閉 ✕</Text>
              </Pressable>
            </View>
            <Photo recipe={recipe} tall initialSize={56} style={{ width: '100%', aspectRatio: 368 / 214, borderRadius: 10 }} />
            {index !== undefined && <Text style={[sans(10, colors.muted), { marginTop: 22 }]}>RECIPE NO. {String(index + 1).padStart(2, '0')}</Text>}
            <Text style={[serif(28), { marginTop: 8 }]}>{recipe.name}</Text>
            {!!recipe.description && <Text style={[sans(14, colors.muted), { marginTop: 12, lineHeight: 21 }]}>{recipe.description}</Text>}
            <Rule style={{ marginVertical: 18 }} />
            <Stats recipe={recipe} />
            <Rule style={{ marginVertical: 18 }} />
            {showLink && !!recipe.link && (
              <PillButton label="打開完整做法  ↗" onPress={() => Linking.openURL(recipe.link)} style={{ marginBottom: 22 }} />
            )}
            {ingredients.length === 0 && steps.length === 0 && !(showLink && recipe.link) && (
              <Text style={sans(13, colors.muted)}>做法還在廚師的腦袋裡，來吃就知道了。</Text>
            )}
            {ingredients.length > 0 && (
              <>
                <Text style={serif(21)}>01  準備食材</Text>
                <Text style={[sans(12, colors.muted), { marginTop: 6, marginBottom: 12 }]}>{recipe.servings > 0 ? `以 ${recipe.servings} 人份為準` : '份量照你的習慣'}</Text>
                {ingredients.map((i) => (
                  <View key={i.id} style={styles.ingRow}>
                    <Text style={i.name.startsWith('【') ? sans(13, colors.accent, 'bold') : sans(14)}>{i.name}</Text>
                    <Text style={sans(14, colors.muted)}>{i.amount}</Text>
                  </View>
                ))}
              </>
            )}
            {steps.length > 0 && (
              <>
                <Text style={[serif(21), { marginTop: ingredients.length ? 26 : 0 }]}>{ingredients.length ? '02' : '01'}  開始料理</Text>
                <Text style={[sans(12, colors.muted), { marginTop: 6, marginBottom: 12 }]}>按照你的節奏，一步一步來。</Text>
                {steps.map((s, i) => (
                  <StepCard key={s.id} n={i + 1} title={s.title} body={s.body} photo={s.photo} />
                ))}
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function Stats({ recipe }: { recipe: Recipe }) {
  const cell = (v: string, l: string) => (
    <View style={{ flex: 1 }}>
      <Text style={serif(21)}>{v}</Text>
      <Text style={[sans(11, colors.muted), { marginTop: 8 }]}>{l}</Text>
    </View>
  );
  return (
    <View style={{ flexDirection: 'row' }}>
      {cell(minutesLabel(recipe.minutes) || '—', '料理時間')}
      {cell(servingsLabel(recipe.servings) || '—', '剛剛好的份量')}
      {cell(recipe.difficulty, '料理難度')}
    </View>
  );
}

export function StepNumber({ n }: { n: number }) {
  return (
    <View style={styles.stepNum}>
      <Text style={sans(13, colors.ink, 'bold')}>{n}</Text>
    </View>
  );
}

function StepCard({ n, title, body, photo }: { n: number; title: string; body: string; photo?: PhotoT }) {
  const src = photoSource(photo ?? null);
  return (
    <View style={styles.stepCard}>
      <StepNumber n={n} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        {!!title && <Text style={[sans(14, colors.ink, 'bold'), { marginBottom: 8 }]}>{title}</Text>}
        {!!body && <Text style={[sans(title ? 12 : 13, title ? colors.muted : colors.ink), { lineHeight: 19, marginTop: title ? 0 : 3 }]}>{body}</Text>}
        {src && <Image source={src} resizeMode="cover" style={styles.stepPhoto} accessibilityLabel={`第 ${n} 步照片`} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { height: 95, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandRow: { flexDirection: 'row', alignItems: 'center' },
  tagline: { fontSize: 10, color: colors.mutedAlt, fontWeight: '500', letterSpacing: 0.2 },
  rule: { height: 1, backgroundColor: colors.rule },
  switch: { flexDirection: 'row', backgroundColor: colors.switchBg, padding: 5 },
  footer: { height: 63, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(38,61,50,0.35)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: 18, borderTopRightRadius: 18, flex: 1 },
  sheetWide: { alignSelf: 'center', width: 560, flexGrow: 0, flexShrink: 1, flexBasis: 'auto', maxHeight: '88%', borderRadius: 18, marginBottom: 'auto', marginTop: 'auto', overflow: 'hidden' },
  ingRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.rule },
  stepNum: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  stepPhoto: { width: '100%', maxWidth: 360, aspectRatio: 3 / 2, borderRadius: 8, marginTop: 10 },
  stepCard: { flexDirection: 'row', backgroundColor: colors.step, borderRadius: 10, padding: 14, marginBottom: 12 },
});
