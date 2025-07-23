# Giggle React Native App

## Overview
Giggle is a cross-platform chat application built with React Native. This README provides setup instructions, integration guides, and important commands for development, build, and release processes for both iOS and Android platforms.

---

## Table of Contents
- [Prerequisites](#prerequisites)
- [Project Setup](#project-setup)
- [iOS Setup](#ios-setup)
- [Android Setup](#android-setup)
- [Firebase Messaging Integration](#firebase-messaging-integration)
- [Read File Feature](#read-file-feature)
- [Build & Release Commands](#build--release-commands)
- [Other Useful Commands](#other-useful-commands)
- [Troubleshooting](#troubleshooting)

---

## Prerequisites
- Node.js >= 14.x
- npm >= 6.x or yarn
- React Native CLI
- Xcode (for iOS)
- Android Studio (for Android)
- Java JDK 11+
- CocoaPods (for iOS)

---

## Project Setup
1. **Clone the repository:**
   ```sh
   git clone <repo-url>
   cd Giggle
   ```
2. **Install dependencies:**
   ```sh
   npm install
   # or
   yarn install
   ```

---

## iOS Setup
1. **Install CocoaPods dependencies:**
   ```sh
   cd ios
   pod install
   cd ..
   ```
2. **Run the app on iOS simulator:**
   ```sh
   npx react-native run-ios
   ```
3. **For release build:**
   - Open `ios/Giggle.xcworkspace` in Xcode.
   - Select a device or 'Generic iOS Device'.
   - Product > Archive > Distribute via App Store Connect.

---

## Android Setup
1. **Run the app on Android device/emulator:**
   ```sh
   npx react-native run-android
   ```
2. **Clean build (if needed):**
   ```sh
   cd android
   ./gradlew clean
   cd ..
   ```
3. **For release build:**
   - **APK:**
     ```sh
     cd android
     ./gradlew assembleRelease
     ```
     APK will be at `android/app/build/outputs/apk/release/app-release.apk`.
   - **AAB (for Play Store):**
     ```sh
     ./gradlew bundleRelease
     ```
     AAB will be at `android/app/build/outputs/bundle/release/app-release.aab`.

---

## Firebase Messaging Integration
1. **Install dependencies:**
   ```sh
   npm install @react-native-firebase/app @react-native-firebase/messaging
   cd ios && pod install && cd ..
   ```
2. **Android Configuration:**
   - Place `google-services.json` in `android/app/`.
   - In `android/build.gradle`, add:
     ```gradle
     classpath 'com.google.gms:google-services:4.3.10'
     ```
   - In `android/app/build.gradle`, add at the bottom:
     ```gradle
     apply plugin: 'com.google.gms.google-services'
     ```
3. **iOS Configuration:**
   - Place `GoogleService-Info.plist` in `ios/Giggle/` and add it to Xcode.
   - Enable Push Notifications and Background Modes (Remote notifications) in Xcode > Capabilities.
4. **Usage Example:**
   ```js
   import messaging from '@react-native-firebase/messaging';
   useEffect(() => {
     messaging().onMessage(async remoteMessage => {
       Alert.alert('A new FCM message arrived!', JSON.stringify(remoteMessage));
     });
   }, []);
   ```

---

## Read File Feature
- The app includes a component to pick and read files using `react-native-document-picker` and `react-native-fs`.
- To use:
  1. Tap the "Read File" button in the app.
  2. Select a file to view its contents.

---

## Build & Release Commands

### Android
- **Build Release APK:**
  ```sh
  cd android
  ./gradlew assembleRelease
  ```
- **Build Release AAB (Play Store):**
  ```sh
  ./gradlew bundleRelease
  ```
- **Install APK on Device:**
  ```sh
  adb install android/app/build/outputs/apk/release/app-release.apk
  ```

### iOS
- **Build for Release:**
  ```sh
  npx react-native run-ios --configuration Release
  ```
- **Archive and Upload:**
  - Open in Xcode, Product > Archive, then upload via Organizer.

---

## Other Useful Commands
- **Reset Metro Bundler Cache:**
  ```sh
  npx react-native start --reset-cache
  ```
- **Link Native Dependencies:**
  ```sh
  npx react-native link
  ```

---

## Troubleshooting
- If you encounter build issues, try cleaning the build folders and reinstalling dependencies.
- For iOS, always run `pod install` after adding native dependencies.
- Ensure your Firebase configuration files are correctly placed and added to your project.

---

## Notes
- Keep your dependencies up to date.
- Always test release builds on real devices before publishing.
- For Play Store/App Store publishing, follow the respective guidelines for app signing, privacy, and content policies. 