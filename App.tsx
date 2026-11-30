import { NotoSerifTC_600SemiBold, useFonts } from '@expo-google-fonts/noto-serif-tc';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { blankRecipe, Recipe } from './src/data';
import ChefGate from './src/screens/ChefGate';
import ChefKitchen from './src/screens/ChefKitchen';
import GuestMenu from './src/screens/GuestMenu';
import RecipeEditor from './src/screens/RecipeEditor';
import { StoreProvider, useStore } from './src/store';
import { colors } from './src/theme';
import { Header, Role } from './src/ui';

type Editing = { recipe: Recipe; isNew: boolean } | null;

function Root() {
  const { ready, chef } = useStore();
  const [role, setRole] = useState<Role>('guest');
  const [editing, setEditing] = useState<Editing>(null);

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header
        role={role}
        onRole={(r) => {
          setRole(r);
          setEditing(null);
        }}
      />
      {role === 'guest' ? (
        <GuestMenu />
      ) : !chef ? (
        <ChefGate />
      ) : editing ? (
        <RecipeEditor key={editing.recipe.id} initial={editing.recipe} isNew={editing.isNew} onDone={() => setEditing(null)} />
      ) : (
        <ChefKitchen onEdit={(r) => setEditing({ recipe: r, isNew: false })} onCreate={() => setEditing({ recipe: blankRecipe(), isNew: true })} />
      )}
    </View>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({ NotoSerifTC_600SemiBold });
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {fontsLoaded ? (
        <StoreProvider>
          <Root />
        </StoreProvider>
      ) : (
        <View style={{ flex: 1, backgroundColor: colors.bg }} />
      )}
    </SafeAreaProvider>
  );
}
