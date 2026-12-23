# Zone Planner Native Shell

This directory contains the Capacitor wrapper for the web app at the repo root.

## Source of truth

The web app in the repository root remains the source of truth.
Do not edit `native-shell/www/` by hand.

## Common commands

```bash
cd native-shell
npm install
npm run sync:web
npx cap add ios
npx cap add android
npm run sync:cap
npm run open:ios
npm run open:android
```

## Build environment notes

- Android builds on this machine should use Android Studio JBR 21 rather than ambient Java 25.
- iOS builds require Xcode and CocoaPods.
