# 好好吃飯 · A little kitchen, a lot of love.

一個給「私人廚房」用的小 app：朋友來吃飯時挑菜，掌廚的人管理自己的食譜。
依照 Figma 設計（顧客菜單 / 我的食譜 / 編輯食譜）實作，使用 **Expo (React Native)**，同一份程式碼可跑在 **iOS、Android**，也能輸出成網頁。

## 功能

**來吃飯的（顧客）**
- 今日手作：只顯示「上桌中」的料理，點照片看完整食譜
- ＋ 加入 → 右側（手機在下方）「我的餐桌」，可減少份數
- 送出，等開飯！→ 廚師的「今日點餐」會收到心願菜單

**掌廚的人（廚師）**
- 我的食譜：列表、預覽、打開完整食譜、編輯、刪除
- 今日點餐：看到顧客送出的菜單，標記「上桌了」
- 新增 / 編輯食譜：封面照片（從相簿選）、分類、時間、份量、今日上桌開關、食材與步驟增刪

## 雲端資料庫

食譜和點餐存在雲端（**Netlify Functions + Netlify Blobs**，跟網站同一個 Netlify 專案，不需要另外註冊）：

- 顧客在任何裝置送出的點餐，廚師端每 6 秒自動更新就會看到
- 廚師改的食譜（含照片）所有人同步看到；草稿只有廚師看得到
- 「掌廚的人」需要密碼：第一次進入時設定，之後每台裝置輸入一次就會記住
- 購物車（我的餐桌）只存在各自的裝置

API 在 `netlify/functions/`：`kitchen.ts` 是邏輯，`api.mts` 接上 Netlify Blobs。
忘記掌廚密碼：到 Netlify → 專案 → **Blobs** → `kitchen` store，刪掉 `meta/pin`，再重新設定。

原生 App 預設連到 `https://eric-cook.netlify.app`，可用環境變數 `EXPO_PUBLIC_API_URL` 改。

版面會隨螢幕寬度切換：平板 / 桌面（≥ 1000pt）是 Figma 的雙欄版面，手機是單欄，並在底部顯示「我的餐桌」快捷列。

## 開發

```bash
npm install
npx expo start          # 用 Expo Go 掃 QR code 在手機上跑
npx expo start --web    # 在瀏覽器預覽
npx tsc --noEmit        # 型別檢查
```

> 使用了 `expo-image-picker`、`expo-file-system`，皆包含在 Expo Go 中，不需要自建 dev client 就能測。

## 打包成 App

### 方式一：GitHub Actions（已設定好）
每次 push 到 `main` 會執行 `.github/workflows/build.yml`：
- **Android**：產生可直接安裝的 APK（以 debug 金鑰簽署，適合自己或朋友側載測試）→ 在 Actions 頁面的 Artifacts 下載 `haohao-chifan-android-apk`
- **iOS**：產生 iOS **模擬器** 用的 `.app`（實機安裝需要 Apple 開發者帳號簽署，見方式二）

### 方式二：EAS Build（上架 / 實機用）
```bash
npm i -g eas-cli
eas login
eas build -p android --profile preview      # 安裝用 APK
eas build -p ios --profile preview          # 需 Apple Developer 帳號，可裝到已註冊的 iPhone
eas build -p all --profile production       # 上架 App Store / Google Play
```

## 結構

```
App.tsx                    角色切換與頁面路由
src/theme.ts               Figma 色票與字型
src/data.ts                資料型別、預設 4 道食譜
src/store.tsx              狀態 + 本機儲存
src/ui.tsx                 Header / Footer / 按鈕 / 完整食譜彈窗
src/screens/GuestMenu.tsx  顧客菜單
src/screens/ChefKitchen.tsx 我的食譜 + 今日點餐
src/screens/RecipeEditor.tsx 編輯食譜
assets/dishes/             料理照片（取自 Figma）
```

標題字型：Noto Serif TC SemiBold（隨 app 內建）；內文使用系統中文字型（iOS 蘋方、Android Noto Sans CJK）。
