# Build Instructions for Play Store

## Prerequisites

1. **Node.js** installed on your computer
2. **Expo account** - Create one at https://expo.dev
3. **Google Play Developer account** - $25 one-time fee at https://play.google.com/console

## Step 1: Download Project

Download this project from Replit to your local computer.

## Step 2: Install Dependencies

Open terminal in the project folder and run:

```bash
npm install
npm install -g eas-cli
```

## Step 3: Login to Expo

```bash
eas login
```

Enter your Expo account credentials.

## Step 4: Build for Android

### For Testing (APK file)
```bash
eas build -p android --profile preview
```
This creates an APK you can install directly on Android devices for testing.

### For Play Store (AAB file)
```bash
eas build -p android --profile production
```
This creates an AAB (Android App Bundle) required by Google Play Store.

## Step 5: Download Your Build

After the build completes (10-30 minutes), you'll get a download link. Download the APK or AAB file.

## Step 6: Submit to Play Store

### Option A: Manual Upload
1. Go to https://play.google.com/console
2. Create a new app
3. Upload your AAB file
4. Fill in store listing details
5. Submit for review

### Option B: Automatic Submit (requires setup)
```bash
eas submit -p android --profile production
```
This requires a Google Service Account key file. See: https://docs.expo.dev/submit/android/

## App Details

- **Package Name**: com.nimbleattendance.app
- **Version**: 1.0.0
- **Version Code**: 1

## Important Notes

- Increment `versionCode` in app.json for each new Play Store upload
- The first build takes longer as EAS sets up your project
- Free EAS accounts have limited builds per month
- Production builds use app signing managed by Expo

## Updating the App

For future updates:
1. Update version in app.json (e.g., "1.0.1")
2. Increment versionCode (e.g., 2)
3. Run `eas build -p android --profile production`
4. Upload new AAB to Play Store
