## Expo & EAS Android Build Setup (Current Working Configuration)

This document describes the **known-working configuration** for this project so you can keep future changes compatible with Android and EAS builds.

### Core versions (keep these in sync)

- **Expo SDK**: `expo@~51.0.0`
- **React Native**: `react-native@0.74.5`
- **React**: `react@18.2.0`, `react-dom@18.2.0`
- **Expo Router**: `expo-router@~3.5.0`
- **Navigation deps**
  - `react-native-gesture-handler@~2.16.1`
  - `react-native-reanimated@~3.10.1`
  - `react-native-safe-area-context@4.10.5`
  - `react-native-screens@3.31.1`
- **Styling**
  - `nativewind@^4.2.2`
  - `tailwindcss@^3.4.19`

To keep builds compatible, **avoid upgrading these packages independently**. When you update, do it via the official Expo SDK upgrade guide so all versions stay aligned.

### Entry point & routing

- **`package.json`**
  - `"main": "expo-router/entry"` → keep this as-is for Expo Router.
- **App structure**
  - Uses `expo-router` with the `app/` directory and tabs (`app/(tabs)/...`). Do not change the folder layout unless you follow Expo Router docs carefully.

### Babel configuration

The current Babel setup is:

```javascript
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
    ],
    plugins: [
      "react-native-reanimated/plugin"
    ],
  };
};
```

**Important points to keep:**

- **Preset**: `babel-preset-expo` with `{ jsxImportSource: "nativewind" }` is required for NativeWind.
- **Plugin order**: `"react-native-reanimated/plugin"` must stay **last** in the plugins array for Reanimated to work correctly in production/EAS builds.

### Expo config (app.json + app.config.ts)

- **Base app config** lives in `app.json` under `"expo"`.
- **Runtime extras** and environment-based values are extended in `app.config.ts`:
  - `supabaseUrl` and `supabaseAnonKey` pulled from `process.env.EXPO_PUBLIC_*` with fallbacks.

To keep builds reproducible:

- Do not remove `app.config.ts`; it is used by EAS and the Expo CLI at build time.
- If you change `extra` values or Supabase keys, keep the **shape** (field names) the same so existing code continues to work.

### Android-specific configuration (critical for builds)

In `app.json`:

- **Package name**
  - `"android": { "package": "com.spendsense.app", ... }`
  - Keep this stable once you’ve released; changing it creates a different app in the Play Store.

- **Permissions**
  - Currently enabled:
    - `android.permission.CAMERA`
    - `android.permission.READ_EXTERNAL_STORAGE`
    - `android.permission.WRITE_EXTERNAL_STORAGE`
    - `android.permission.READ_SMS`
    - `android.permission.RECEIVE_SMS`
  - Only remove permissions if you also remove any related native functionality; otherwise builds may still succeed but runtime behavior can break.

- **Icons & splash**
  - Adaptive icons point to files in `assets/`:
    - `android-icon-foreground.png`
    - `android-icon-background.png`
    - `android-icon-monochrome.png`
  - Keep the file paths the same or update both the assets and `app.json` together.

- **Build properties plugin**
  - Plugin: `expo-build-properties` with:
    - `minSdkVersion`: `23`
    - `compileSdkVersion`: `34`
    - `targetSdkVersion`: `34`
    - `buildToolsVersion`: `"34.0.0"`
  - These are tuned to work with Expo SDK 51 and your dependencies; only change them if following a newer Expo guide.

### Plugins (must keep aligned with Expo version)

Configured plugins in `app.json`:

- `"expo-router"`
- `"expo-secure-store"`
- `"expo-font"`
- `"expo-image-picker"` with custom permission strings
- `"expo-build-properties"` (Android build settings as above)

Whenever you add/remove native modules:

- Prefer using official Expo plugins.
- Ensure the plugin list stays compatible with your Expo SDK version.

### EAS build configuration

From `eas.json`:

```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "android": {
        "buildType": "apk"
      }
    },
    "production": {}
  }
}
```

- **Development profile**
  - Uses a **development client** and internal distribution. Keep this profile for device testing.
- **Preview profile**
  - Android `buildType: "apk"` makes it easy to install on devices without the Play Store.
- **Production profile**
  - Uses EAS defaults; customize only if you know what you’re changing.

When running builds:

- Use `eas build --profile development --platform android` for dev client builds.
- Use `eas build --profile preview --platform android` for test APKs.
- Use `eas build --profile production --platform android` for store-ready artifacts.

### How to safely keep this setup stable

- **Lock dependency versions**
  - Before upgrading anything, commit `package.json` and `package-lock.json`.
  - If an upgrade breaks builds, you can easily revert.

- **Follow Expo SDK upgrade guides**
  - Only upgrade Expo and React Native together based on the official Expo release notes.
  - After each upgrade, re-check:
    - `app.json` plugins
    - `expo-build-properties` config
    - `react-native-reanimated` and `react-native-gesture-handler` versions

- **Keep build files under version control**
  - Always commit:
    - `package.json`
    - `package-lock.json`
    - `app.json`
    - `app.config.ts`
    - `babel.config.js`
    - `eas.json`

If you later want, we can add a short checklist script or CI step that asserts these versions and configs haven’t drifted from this known-good state.


