import React, { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TextStyle, View } from 'react-native';
import { ApiError } from '../api';
import { useStore } from '../store';
import { colors, sans, serif } from '../theme';
import { Footer, PillButton, useLayout } from '../ui';

/** Asks for the chef password (or sets it up the very first time). */
export default function ChefGate() {
  const { checkAuth, unlock, setupPin } = useStore();
  const { pad } = useLayout();
  const [pinSet, setPinSet] = useState<boolean | null>(null);
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    checkAuth()
      .then((r) => setPinSet(r.pinSet))
      .catch((e) => setError(e instanceof ApiError ? e.message : '連不上廚房'));
  }, [checkAuth]);

  const submit = async () => {
    setError('');
    if (pinSet === false) {
      if (pin.length < 6) return setError('密碼至少 6 個字。');
      if (pin !== confirm) return setError('兩次輸入的密碼不一樣。');
    }
    setBusy(true);
    try {
      if (pinSet) {
        const ok = await unlock(pin);
        if (!ok) setError('密碼不對，再試一次。');
      } else {
        await setupPin(pin);
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '出了點狀況，請再試一次。');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
        <View style={[styles.wrap, { paddingHorizontal: pad }]}>
          <View style={styles.card}>
            <View style={styles.accent} />
            <Text style={[sans(11, colors.accent, 'bold'), { marginTop: 24 }]}>MY KITCHEN / 掌廚的人</Text>
            {pinSet === null && !error ? (
              <ActivityIndicator color={colors.ink} style={{ marginVertical: 40 }} />
            ) : (
              <>
                <Text style={[serif(28), { marginTop: 12 }]}>{pinSet === false ? '先設一組掌廚密碼' : '廚房重地，請出示密碼'}</Text>
                <Text style={[sans(13, colors.muted), { marginTop: 12, lineHeight: 20 }]}>
                  {pinSet === false
                    ? '第一次進廚房。設好之後，只有知道密碼的人能改食譜、看點餐。'
                    : '輸入一次就好，這台裝置會記住你。'}
                </Text>
                <TextInput
                  value={pin}
                  onChangeText={setPin}
                  secureTextEntry
                  autoFocus
                  placeholder="掌廚密碼"
                  placeholderTextColor={colors.muted}
                  onSubmitEditing={pinSet === false ? undefined : submit}
                  style={[styles.input, { marginTop: 24 }]}
                  accessibilityLabel="掌廚密碼"
                />
                {pinSet === false && (
                  <TextInput
                    value={confirm}
                    onChangeText={setConfirm}
                    secureTextEntry
                    placeholder="再輸入一次"
                    placeholderTextColor={colors.muted}
                    onSubmitEditing={submit}
                    style={[styles.input, { marginTop: 10 }]}
                    accessibilityLabel="確認掌廚密碼"
                  />
                )}
                {!!error && <Text style={[sans(12, colors.accent), { marginTop: 10 }]}>{error}</Text>}
                <PillButton
                  label={busy ? '稍等一下…' : pinSet === false ? '設定並進入廚房  →' : '進入廚房  →'}
                  bg={colors.accent}
                  height={50}
                  align="center"
                  style={{ marginTop: 22 }}
                  disabled={busy || !pin}
                  onPress={submit}
                />
                <Text style={[sans(12, colors.muted), { marginTop: 18, textAlign: 'center' }]}>只是來吃飯的？切回上方的「來吃飯的」就好。</Text>
              </>
            )}
          </View>
        </View>
        <Footer />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 48 },
  card: { width: '100%', maxWidth: 440, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.rule, borderRadius: 18, paddingHorizontal: 27, paddingBottom: 28, overflow: 'hidden' },
  accent: { position: 'absolute', left: 0, right: 0, top: 0, height: 6, backgroundColor: colors.accent },
  input: { ...sans(15), backgroundColor: colors.input, borderWidth: 1, borderColor: colors.rule, borderRadius: 8, height: 48, paddingHorizontal: 14, outlineStyle: 'none' } as unknown as TextStyle,
});
