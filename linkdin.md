# SpendSense (ExpenseTracker) — Project Overview

## What it is
SpendSense is a **dark-mode-first expense tracker** focused on **frictionless tracking**:
- **Auto-detect** spends from **Android transaction SMS**
- **Categorize** transactions (keyword + optional AI batch categorization)
- Show **dashboard insights** + a fast **History** view with filtering and drill-down details

## Key features (current)
- **Dashboard (Home)**
  - Monthly spending hero
  - Category summary cards (tap a category → opens filtered History)
  - Recent activity list (tap an item → opens detailed transaction view)
  - Manual expense entry flow
  - “Smart Sync” trigger to pull and process SMS

- **History**
  - **Paginated loading** (small batches / infinite scroll)
  - Search + sort + month navigation
  - Transaction detail modal (amount, category, date, original SMS text when available)

- **Profile**
  - Local identity (name/profession/avatar)
  - Currency selection + manual FX rate (amounts stored in INR, display can convert)

## Tech stack
- **Mobile**: React Native + **Expo SDK 51**
- **Routing**: **Expo Router** (`app/` directory with `(tabs)` layout)
- **Backend / DB**: **Supabase** (PostgreSQL) via `@supabase/supabase-js`
  - Core tables: `profiles`, `categories`, `expenses`
- **Styling**: **NativeWind** (Tailwind CSS for React Native)
- **Icons**: `lucide-react-native`
- **Local storage**
  - `expo-secure-store` (device identity / secure persistence)
  - `@react-native-async-storage/async-storage` (FX rates, sync metadata)
- **Android SMS ingestion**: `react-native-get-sms-android` (+ `READ_SMS` / `RECEIVE_SMS`)
- **UI extras**: `expo-linear-gradient`
- **Build**: **EAS Build** for Android artifacts (preview APK / dev client)

## AI / automation (optional)
- Batch categorization of SMS using a Hugging Face chat-completions endpoint.
  - Controlled prompt → returns a strict JSON array with `amount`, `merchant`, `category`, `originalText`.
  - Retries + timeout handling built-in.

## Data flow (high-level)
1. App creates/ensures a local `profile` (device-linked) in Supabase.
2. SMS sync reads inbox (Android), extracts debit transactions, dedupes by raw text.
3. Categories resolved (keyword + optional AI), then expenses inserted into Supabase.
4. Dashboard + History fetch from Supabase and render progressively (better UX on slow networks).

## Notable UX decisions
- **Dynamic loading** (no “blank screen” while everything loads)
- **History loads in small pages** for visibility + performance
- **Deep linking between Home → History** (category filter + expense detail)

## Environment / config
- Supabase config is read from Expo `extra` or environment variables:
  - `EXPO_PUBLIC_SUPABASE_URL`
  - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- Optional AI key:
  - `EXPO_PUBLIC_HUG_API_KEY`

## What I’d highlight next (roadmap ideas)
- Server-side filtering for History search/category/month (faster at scale)
- Better analytics (trend lines, budgets, category drilldowns)
- Background sync / scheduled sync (where platform allows)
- Supabase RLS + auth-based profiles (currently device-linked)

