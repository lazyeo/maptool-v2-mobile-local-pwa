# Zone Planner Shell App Implementation Plan

> **For Hermes:** Use subagent-driven-development only if the work is split later; for now keep the existing web/PWA as the source of truth and package it with the thinnest native shell that adds only required platform bridges.

**Goal:** Turn the existing `zone-planner-web-pwa` into installable iOS and Android shell apps, with native handling for the parts that are fragile in a WebView/PWA alone: camera/gallery, import/export/share, status-bar/safe-area polish, back-button behavior, icons/splash, and repeatable sync/build scripts.

**Architecture:** Keep the current web app at repo root as the product baseline. Add a Capacitor wrapper under a dedicated `native-shell/` workspace so the web deploy path (Cloudflare Pages / GitHub Actions) stays clean. Introduce one small native-bridge layer in the web app that detects Capacitor at runtime and routes camera/files/share/back-button behavior through native plugins when available, while preserving browser/PWA fallbacks.

**Tech Stack:** Capacitor 7, iOS (Xcode), Android (Gradle), optional Capawesome file picker plugin, Capacitor Camera / Filesystem / Share / StatusBar / SplashScreen / Keyboard / App plugins, existing static HTML/CSS/JS app.

---

## Current context / grounded findings

- Active repo: `/Users/lab/Flash-Claude/projects/zone-planner-web-pwa`
- Git status: clean tracking branch (`main...origin/main`)
- Existing web app is static: `index.html`, `app.js`, `style.css`, `manifest.json`, `sw.js`
- No existing native packaging files were found: no `package.json`, no `capacitor.config.*`, no `ios/`, no `android/`
- Existing camera flow already uses browser APIs in `app.js`:
  - `navigator.mediaDevices.getUserMedia(...)`
  - gallery fallback via `<input type="file" accept="image/*" capture="environment">`
- Existing import/export is browser-only in `app.js`:
  - export uses `Blob` + temporary `<a download>`
  - import uses dynamic `<input type="file">` + `FileReader`
- Existing icon set already exists and is usable as the native seed:
  - `assets/icon-192.png`
  - `assets/icon-512.png`
  - `assets/icon-1024.png`
  - `assets/apple-touch-icon.png`
  - `assets/favicon-32.png`
- Tooling state:
  - `npm 11.5.1`, `npx`, `node v24.6.0` are installed
  - `Xcode 26.4.1` is installed
  - `adb` exists
  - current shell Java is `Temurin 25.0.2`, which is a known Gradle risk on macOS; Android builds should prefer Android Studio JBR 21 or Homebrew OpenJDK 17/21 per repo wrapper scripts
  - `pod` is not currently installed on PATH, so iOS native dependency install may require `sudo gem install cocoapods` or a user-local CocoaPods install if missing during execution

---

## Product/implementation decisions

1. **Web stays source of truth**
   - No native-only redesign.
   - App shell should look and behave like the current PWA.
   - Native additions are only for capability and platform fit.

2. **Use Capacitor, not a custom native rewrite**
   - Lowest-friction path to iOS + Android shell apps.
   - Keeps future thin-shell strategy viable.
   - Lets us bridge camera/files/share/back-button cleanly.

3. **Keep native wrapper isolated in `native-shell/`**
   - Avoid contaminating Cloudflare static deploy root.
   - Avoid making `ios/` and `android/` part of the web asset tree.
   - Make sync/build scripts explicit and repeatable.

4. **Bridge only the native-sensitive flows**
   - Camera / gallery OCR source selection
   - Import / export / share
   - Android back button and overlay dismissal
   - Status bar / splash / keyboard behavior
   - Optional haptics only if it improves a specific action without adding noise

5. **Graceful fallback is mandatory**
   - Browser/PWA path must keep working after native work lands.
   - Every bridge function must no-op or fall back to current web behavior when Capacitor is unavailable.

---

## Proposed target structure

```text
/Users/lab/Flash-Claude/projects/zone-planner-web-pwa/
├── .hermes/plans/
├── assets/
├── native-shell/
│   ├── package.json
│   ├── package-lock.json
│   ├── capacitor.config.ts
│   ├── ios/
│   ├── android/
│   ├── resources/
│   │   └── app-icon.png
│   ├── www/
│   └── scripts/
│       ├── sync-web-assets.mjs
│       ├── verify-android-env.sh
│       └── verify-ios-env.sh
├── index.html
├── app.js
├── native-bridge.js
├── style.css
├── manifest.json
├── sw.js
└── README.md
```

Notes:
- `native-shell/www/` is generated, not hand-edited.
- `index.html`, `app.js`, `style.css`, JSON data files, icons, and service worker remain the web truth layer.
- `native-bridge.js` lives at repo root so both PWA and native shell load the same runtime capability abstraction.

---

## Native capability scope

### Must bridge in first pass

1. **Camera capture + gallery selection for OCR**
   - Use Capacitor Camera plugin when native shell is present.
   - Return either a file URI or webPath that can be drawn into the existing OCR canvas flow.
   - Preserve current browser `getUserMedia` + file input fallback.

2. **Export zones**
   - On native: write JSON to app storage with Filesystem, then open native share sheet.
   - On browser: keep existing Blob download path.

3. **Import zones**
   - On native: use a file picker plugin to choose JSON and feed it into the same import parser.
   - On browser: keep existing dynamic file input.

4. **Android hardware back behavior**
   - If camera overlay / confirm dialog / edit sheet / drawer is open, back should close the topmost UI first.
   - Only fall through to app minimize/exit when nothing transient is open.

5. **Status bar / splash / safe area / keyboard polish**
   - Use Capacitor config + plugins so the shell feels like an app instead of a webpage in a box.

### Nice-to-have in same execution slice if low-risk

6. **Native share for exported screenshots or JSON**
7. **Haptic tap on key actions like successful capture or reset**
8. **Open external links in system browser if any are introduced later**

### Explicitly not in first pass

- Full native map rewrite
- Store signing/release publishing
- Push notifications
- Background sync
- Offline map tile packaging
- Re-architecting the current single-file `app.js`

---

## Files likely to change

### Create
- `/Users/lab/Flash-Claude/projects/zone-planner-web-pwa/native-bridge.js`
- `/Users/lab/Flash-Claude/projects/zone-planner-web-pwa/native-shell/package.json`
- `/Users/lab/Flash-Claude/projects/zone-planner-web-pwa/native-shell/capacitor.config.ts`
- `/Users/lab/Flash-Claude/projects/zone-planner-web-pwa/native-shell/scripts/sync-web-assets.mjs`
- `/Users/lab/Flash-Claude/projects/zone-planner-web-pwa/native-shell/scripts/verify-android-env.sh`
- `/Users/lab/Flash-Claude/projects/zone-planner-web-pwa/native-shell/scripts/verify-ios-env.sh`
- `/Users/lab/Flash-Claude/projects/zone-planner-web-pwa/native-shell/resources/app-icon.png`
- `/Users/lab/Flash-Claude/projects/zone-planner-web-pwa/native-shell/README.md`
- `/Users/lab/Flash-Claude/projects/zone-planner-web-pwa/docs/native-shell-plan.md` or equivalent execution notes if needed

### Modify
- `/Users/lab/Flash-Claude/projects/zone-planner-web-pwa/index.html`
- `/Users/lab/Flash-Claude/projects/zone-planner-web-pwa/app.js`
- `/Users/lab/Flash-Claude/projects/zone-planner-web-pwa/README.md`
- Possibly `/Users/lab/Flash-Claude/projects/zone-planner-web-pwa/style.css` for shell/safe-area polish if real devices show issues
- Generated during execution: `/Users/lab/Flash-Claude/projects/zone-planner-web-pwa/native-shell/ios/**`
- Generated during execution: `/Users/lab/Flash-Claude/projects/zone-planner-web-pwa/native-shell/android/**`

---

## Step-by-step execution plan

## Phase 1 — Stabilize packaging baseline

### Task 1: Create native shell workspace skeleton

**Objective:** Add an isolated wrapper workspace for Capacitor without changing web deployment behavior.

**Steps:**
1. Create `native-shell/` and a minimal Node package there.
2. Add scripts for:
   - installing deps
   - syncing web assets into `native-shell/www`
   - opening iOS project
   - opening Android project
3. Copy `assets/icon-1024.png` to `native-shell/resources/app-icon.png` as the canonical native asset seed.

**Expected result:** repo has a clean place for native tooling without changing the web root runtime.

---

### Task 2: Add Capacitor config and native dependencies

**Objective:** Declare the shell app identity and required plugins.

**Dependencies to install (likely):**
- `@capacitor/core`
- `@capacitor/cli`
- `@capacitor/ios`
- `@capacitor/android`
- `@capacitor/app`
- `@capacitor/camera`
- `@capacitor/filesystem`
- `@capacitor/share`
- `@capacitor/status-bar`
- `@capacitor/splash-screen`
- `@capacitor/keyboard`
- `@capawesome/capacitor-file-picker`
- optional: `@capacitor/haptics`
- optional: `@capacitor/assets`

**Config decisions:**
- App name: `Zone Planner`
- Bundle/App ID: choose a stable reverse-domain ID, e.g. `nz.openclaw.zoneplanner` unless a better org namespace already exists
- Web dir: `www`
- iOS overscroll off unless a specific behavior needs it
- Android background/splash colors aligned to current app theme `#f3efe8`

**Expected result:** native wrapper is installable and knows how to consume generated web assets.

---

### Task 3: Add deterministic web asset sync script

**Objective:** Ensure native shell always packages the current checked-in web app, not a hand-copied snapshot.

**Script responsibilities:**
- wipe and recreate `native-shell/www/`
- copy required files from repo root:
  - `index.html`
  - `app.js`
  - `native-bridge.js`
  - `style.css`
  - `manifest.json`
  - `sw.js`
  - `default-zones.json`
  - `rolleston-addresses.json`
  - `assets/`
  - `_headers` only if harmless inside shell (likely skip)
- exclude:
  - `.git/`
  - `.hermes/`
  - `native-shell/`
  - docs and unrelated scripts
- optionally patch nothing; keep URLs relative so the app behaves identically

**Expected result:** one command refreshes native assets from current web truth.

---

## Phase 2 — Add runtime bridge layer to the web app

### Task 4: Create `native-bridge.js`

**Objective:** Centralize capability detection so `app.js` does not directly know plugin details everywhere.

**Bridge surface should expose methods like:**
- `isNativeApp()`
- `pickImageForOCR()`
- `captureImageForOCR()`
- `pickImportJson()`
- `exportJsonFile({ filename, content, mimeType })`
- `shareFile({ path, title })`
- `setStatusBarStyle()`
- `registerBackHandler(handler)`
- `triggerHaptic(type)` (optional)

**Rules:**
- if Capacitor is absent, return `null` / `false` / browser fallback paths
- no business logic in bridge; only capability wiring

**Expected result:** app gets one stable interface for native-sensitive behavior.

---

### Task 5: Load bridge before `app.js`

**Objective:** Make the bridge available without bundling.

**Files:**
- Modify `index.html`

**Change:**
- include `native-bridge.js` before `app.js`
- preserve current CDN script loading order for Leaflet/Tesseract/Sortable unless a native issue proves otherwise

**Expected result:** `app.js` can call `window.ZonePlannerNative` safely.

---

### Task 6: Refactor OCR image sourcing behind the bridge

**Objective:** Make camera/gallery more reliable inside iOS/Android shells.

**Implementation approach:**
- keep existing OCR pipeline after an image is obtained
- change the “Scan address” flow so native shell prefers:
  1. native camera capture
  2. native gallery pick
- browser path keeps:
  1. `getUserMedia`
  2. `<input type="file">`

**Important detail:**
- the OCR flow should end up with an `ImageBitmap`, `HTMLImageElement`, or data URL that the existing canvas/Tesseract path already understands
- do not fork OCR logic by platform more than necessary

**Expected result:** same OCR UX, better shell reliability.

---

### Task 7: Refactor import/export behind the bridge

**Objective:** Make zone JSON travel like a real app file on mobile.

**Implementation approach:**
- Export:
  - native: write JSON file and open share sheet
  - browser: keep Blob download
- Import:
  - native: use file picker, read JSON text, pass into existing validation/import code
  - browser: keep input + FileReader

**Important detail:**
- pull parsing/validation into a reusable helper so import source (browser or native) is irrelevant
- export should keep the existing date-based filename pattern

**Expected result:** import/export works in both PWA and shell apps without duplicated business logic.

---

### Task 8: Add Android back-button semantics

**Objective:** Prevent the app from feeling broken inside Android shell.

**Back priority order should be:**
1. close camera overlay
2. close OCR result panel if modalized
3. close confirm dialog
4. close edit sheet
5. collapse/close drawer/sidebar transient state
6. cancel draw/edit transient mode if appropriate
7. only then allow default app back behavior

**Expected result:** hardware back acts like a real mobile app.

---

## Phase 3 — Generate native projects and polish shell behavior

### Task 9: Initialize Capacitor iOS and Android projects

**Objective:** Materialize shell projects after config and sync script are ready.

**Execution notes:**
- Run sync first so `www/` exists.
- Then add platforms.
- Keep generated projects under `native-shell/ios` and `native-shell/android`.

**Expected result:** Xcode and Android Studio projects open successfully.

---

### Task 10: Wire status bar, splash, keyboard, and app theme polish

**Objective:** Remove obvious “web page in container” rough edges.

**Areas to handle:**
- status bar style / background
- splash screen background color and launch icon consistency
- keyboard resize behavior on forms/search
- safe-area handling if shell reveals gaps not visible in Safari/Chrome PWA
- iOS WebView scrolling/bounce config if it fights the map UI

**Expected result:** shell feels closer to a first-class app.

---

### Task 11: Generate native icons / launch assets from existing art

**Objective:** Ensure both stores/devices see proper app branding.

**Approach:**
- use `assets/icon-1024.png` as source of truth
- generate iOS app icons, Android launcher icons, adaptive icon foreground/background as needed
- align splash icon/background with current theme and keep it simple

**Expected result:** native projects have non-placeholder app icons and launch assets.

---

## Phase 4 — Verify and document

### Task 12: Add environment verification scripts

**Objective:** Avoid wasting time on host-environment traps during Android/iOS builds.

**Scripts should check:**
- iOS:
  - `xcodebuild` available
  - `pod` availability or actionable missing message
- Android:
  - current Java version
  - prefer Android Studio JBR 21 or a supported Homebrew JDK
  - Android SDK path availability
  - `adb` availability

**Expected result:** operators can tell quickly whether build prerequisites are real.

---

### Task 13: Run baseline build validations

**Objective:** Prove the shell is build-ready before any store/signing work.

**Target validations:**
- sync web assets succeeds
- Capacitor sync succeeds
- iOS project opens / pods resolve / simulator build passes
- Android debug build passes using forced supported JDK env
- app launches on simulator/emulator without white screen

**Expected result:** repo is not just scaffolded; it is runnable.

---

### Task 14: Update repo docs

**Objective:** Make future shell maintenance obvious.

**README additions should cover:**
- why native shell exists
- source of truth = web root
- how to sync assets
- how to run/open iOS and Android projects
- which features use native bridge vs browser fallback
- known limitations (offline map tiles still not fully native/offline)

**Expected result:** future work doesn’t depend on chat memory.

---

## Proposed command sequence for execution phase

These are the likely commands once execution starts; exact versions may shift after install-time resolution.

### Workspace bootstrap
```bash
cd /Users/lab/Flash-Claude/projects/zone-planner-web-pwa
mkdir -p native-shell/scripts native-shell/resources
cd native-shell
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android \
  @capacitor/app @capacitor/camera @capacitor/filesystem @capacitor/share \
  @capacitor/status-bar @capacitor/splash-screen @capacitor/keyboard \
  @capawesome/capacitor-file-picker
npm install -D @capacitor/assets typescript
```

### Sync + platform creation
```bash
cd /Users/lab/Flash-Claude/projects/zone-planner-web-pwa/native-shell
node scripts/sync-web-assets.mjs
npx cap add ios
npx cap add android
npx cap sync
```

### iOS open/build
```bash
cd /Users/lab/Flash-Claude/projects/zone-planner-web-pwa/native-shell
npx cap open ios
```

### Android build with safer JDK
```bash
export JAVA_HOME='/Applications/Android Studio.app/Contents/jbr/Contents/Home'
export PATH="$JAVA_HOME/bin:$PATH"
export ANDROID_HOME="$HOME/Library/Android/sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
cd /Users/lab/Flash-Claude/projects/zone-planner-web-pwa/native-shell/android
./gradlew assembleDebug
```

---

## Validation checklist

### Functional validation
- web/PWA still loads normally from repo root
- native shell loads same UI hierarchy as web baseline
- camera OCR works on at least one iOS simulator/device path and one Android emulator/device path
- gallery fallback works
- export produces a JSON file that can be shared/saved from native shell
- import successfully reads a previously exported JSON file
- Reset / Clear All / confirm dialogs still work
- Android hardware back closes transient UI correctly

### Visual/platform validation
- icons appear correctly on iOS and Android
- splash does not show Capacitor default branding
- status bar color/style feels intentional
- safe-area padding is correct on notched devices
- keyboard does not cover critical controls in search/edit flows

### Regression validation
- `node --check app.js` passes after bridge refactor
- `manifest.json` still parses
- `default-zones.json` still parses
- browser-based local preview still works

---

## Risks / traps

1. **Java 25 on this host is risky for Android Gradle**
   - Use a wrapper script that forces Android Studio JBR 21 or a supported JDK.

2. **CocoaPods may block iOS sync/build**
   - `pod` is not on PATH right now.
   - We may need to install CocoaPods during execution.

3. **Single-file `app.js` raises refactor risk**
   - Keep changes surgical.
   - Extract only capability seams, not an architectural rewrite.

4. **Import/export behavior differs across WebView platforms**
   - Must test with real native bridge, not assume browser file input is enough.

5. **Camera permission UX differs by platform**
   - Need robust denial/error messaging and fallback to gallery.

6. **Offline map limitation remains**
   - Packaging as native shell does not magically create offline map tiles.

---

## Recommended execution order after this plan

1. scaffold `native-shell/`
2. add sync script
3. add bridge shim
4. refactor camera/import/export paths onto bridge
5. add platforms
6. generate icons/splash
7. verify iOS open/build
8. verify Android build with forced JDK
9. run targeted device/simulator smoke tests
10. update docs

---

## Definition of done for this slice

This slice is done when all of the following are true:

- repo contains a reproducible Capacitor shell workspace
- current web app remains deployable as-is to Cloudflare Pages
- iOS and Android native projects can be generated/synced from checked-in scripts
- shell app can launch the current Zone Planner UI
- camera/gallery, import/export, and Android back behavior are natively handled or gracefully fall back
- app icons / launch assets are real, not placeholders
- build/readme instructions are documented and repeatable

---

## Open questions to resolve during execution (default assumptions already chosen)

If not overridden, proceed with these defaults:
- shell tech: **Capacitor**
- repo layout: **`native-shell/` wrapper workspace**
- app name: **Zone Planner**
- bundle ID tentative default: **`nz.openclaw.zoneplanner`**
- icon source of truth: **existing `assets/icon-1024.png`**
- first-pass native bridges: **camera, gallery, import, export/share, Android back, status bar/splash/keyboard**

If Shaun wants a different app/bundle naming convention, that should be the only pre-execution override worth asking before implementation.
