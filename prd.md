Product Requirements Document (PRD): Automated SMS Expense Tracker
1. Product Overview
App Name: (TBD - e.g., SpendSense, AutoLedger)
Platform: Android (Primary), built via React Native (Expo).
Core Purpose: A frictionless expense tracking application that automatically parses financial transaction SMS messages, categorizes them, and visualizes spending habits.
Target Audience: Users who want to track daily/monthly expenses without the tediousness of manual data entry.

2. Technical Stack
Frontend: React Native (Expo) using EAS for native module support.

Backend / Database: Supabase (PostgreSQL).

State Management: Zustand or React Context (keep it lightweight).

Styling: NativeWind (Tailwind for React Native) or Restyle for a modern, scalable design system.

IDE/Workflow: Cursor + Supabase MCP Server.

3. UI/UX Design System (The "Creative & Modern" Aesthetic)
Theme: "Dark Mode First" with a modern, glowing minimalist aesthetic (think deep obsidian backgrounds with neon accent colors for categories).

Typography: Clean, geometric sans-serif (e.g., Plus Jakarta Sans or Inter).

Cards & Components: Subtle glassmorphism (translucent backgrounds with slight blur) to make data cards pop against the dark background.

Data Visualization: Smooth, animated donut charts and sparklines (using react-native-svg and react-native-reanimated).

Interactions: Haptic feedback on manual entries and smooth bottom-sheet modals for adding expenses.

4. Core Features & User Stories
Epic 1: Local Onboarding & Profile Setup
Context: No authentication yet, but we need a local identity to tie to Supabase records for future-proofing.

Feature: One-time welcome screen.

User Story: As a new user, I want to set my name, preferred currency, and a profile photo locally so the app feels personalized.

Implementation Note: Store a persistent device_id or generated uuid in Expo SecureStore. Pass this ID to Supabase as a placeholder for a future user_id.

Epic 2: The SMS Parsing Engine (Core Functionality)
Feature: Native SMS reading and regex-based extraction.

User Story: As a user, I want the app to automatically detect when my bank texts me about a debit, extract the amount, and save it.

Implementation Note: * Requires android.permission.READ_SMS.

Create a background task or a foreground sync button to read recent messages.

Parsing Logic: Build a robust Regex dictionary to identify amounts (e.g., "Rs. 500", "INR 1000", "debited") and merchants from common bank SMS templates.

Epic 3: Expense Management & Categorization
Feature: Auto-categorization and manual fallback.

User Story: As a user, I want my expenses to automatically fall into categories (Food, Transport, Bills) based on the SMS text, and I want a manual entry button for cash transactions.

Implementation Note: Use simple keyword matching for initial categorization (e.g., "Zomato" -> Food, "Uber" -> Transport). Create a clean FAB (Floating Action Button) for manual entry opening a bottom sheet.

Epic 4: Dashboard & Analytics
Feature: Visual representation of spending.

User Story: As a user, I want to see my total monthly spend at a glance, broken down by daily averages and category pies.

Implementation Note: * Top level: Large, clear "Total Spent this Month".

Mid level: A horizontal scroll of category cards showing budget vs. actual.

Bottom level: A reverse-chronological list of recent transactions.

5. Supabase Database Schema (Initial Draft)
Instruct Cursor to create these via the MCP server.

SQL
-- Profiles Table (Future-proofed for Auth)
CREATE TABLE profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), -- Will map to auth.uid() later
  device_id TEXT UNIQUE NOT NULL, -- Used for current local-only tracking
  full_name TEXT,
  avatar_url TEXT,
  currency TEXT DEFAULT 'INR',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Categories Table
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  icon TEXT, -- Lucide icon name or emoji
  color_hex TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Expenses Table
CREATE TABLE expenses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID REFERENCES profiles(id),
  amount DECIMAL(10, 2) NOT NULL,
  merchant TEXT,
  category_id UUID REFERENCES categories(id),
  date TIMESTAMPTZ DEFAULT NOW(),
  is_manual BOOLEAN DEFAULT FALSE,
  raw_sms_text TEXT, -- Stored temporarily for debugging parsing logic
  created_at TIMESTAMPTZ DEFAULT NOW()
);
6. Development Phases for Cursor
When feeding this into Cursor, break your prompts down into these phases to avoid overwhelming the AI:

Phase 1: Project Skeleton & UI Shell: "Cursor, set up an Expo React Native project with NativeWind. Create the dark-mode dashboard shell and bottom navigation."

Phase 2: Database Connection: "Connect to Supabase using the MCP server. Create the schema defined in the PRD and set up the local device_id persistence."

Phase 3: The Manual CRUD: "Build the manual expense entry bottom-sheet and wire it to Supabase. Display this data on the dashboard."

Phase 4: The SMS Engine (The Boss Level): "Implement the Android native code to request SMS permissions and read the inbox. Create the Regex parser function to extract amounts."