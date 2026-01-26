# Nimble Attendance - Mobile App

React Native/Expo mobile app for employee attendance tracking.

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your API server URL:
   ```
   EXPO_PUBLIC_API_URL=http://localhost:5000
   ```

3. **Start the app:**
   ```bash
   npm start
   ```

4. **Run on device:**
   - Scan QR code with Expo Go app (iOS/Android)
   - Press `w` for web
   - Press `a` for Android emulator
   - Press `i` for iOS simulator

## Build for Production

### Build APK (Android)

1. **Install EAS CLI:**
   ```bash
   npm install -g eas-cli
   ```

2. **Login to Expo:**
   ```bash
   eas login
   ```

3. **Configure production API URL in `.env`:**
   ```
   EXPO_PUBLIC_API_URL=https://your-server.vercel.app
   ```

4. **Build APK:**
   ```bash
   eas build --platform android --profile preview
   ```

### Build for App Store / Play Store

```bash
# iOS
eas build --platform ios --profile production

# Android
eas build --platform android --profile production
```

## Features

- **Employee Portal:**
  - GPS-verified check-in/check-out
  - Leave request submission
  - WFH request submission
  - Attendance history

- **Admin Portal:**
  - Employee management
  - Leave/WFH approvals
  - Attendance reports
  - Office location settings

## Default Admin Account

- Email: admin@ranksol.com
- PIN: 2026

## Project Structure

```
├── App.tsx           # Root component
├── components/       # Reusable UI components
├── screens/          # Screen components
├── navigation/       # React Navigation setup
├── context/          # React Context providers
├── hooks/            # Custom React hooks
├── lib/              # Utilities (API client, storage)
├── constants/        # Theme and configuration
└── assets/           # Images and icons
```
