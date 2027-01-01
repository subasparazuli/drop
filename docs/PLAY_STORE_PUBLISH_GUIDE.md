# Google Play Store Publishing Guide for Drop

This guide walks you through building the release Android App Bundle (`.aab`) and completing every required section in **Google Play Console** for **Drop** (`online.shopdrop.app`).

---

## 1. Pre-Flight Checklist (Already Configured in Repo)

- **`app.json`**:
  - `android.package`: `online.shopdrop.app`
  - `android.versionCode`: `1`
  - `android.permissions`: `["android.permission.CAMERA"]`
  - `expo-camera` plugin: `recordAudioAndroid: false` and `microphonePermission: false` (prevents Play Console from asking for microphone justification)
  - `splash` configured using `./assets/splash-icon.png`
- **`eas.json`**:
  - `production` profile outputs an **Android App Bundle (`.aab`)** with `autoIncrement: true` (`appVersionSource: "remote"`).
  - `preview` profile outputs an **APK** for quick side-loading tests.
- **`docs/PRIVACY_POLICY.md`**:
  - Ready-to-host privacy policy tailored to Drop's actual network calls and on-device storage.

---

## 2. Build the Production `.aab` with EAS

Run these commands from the project root (`drop/`):

1. **Install/verify EAS CLI & log in to your Expo account:**
   ```bash
   npx eas-cli@latest login
   ```
2. **Initialize EAS project ID (first time only):**
   ```bash
   npx eas-cli@latest init
   ```
   *(This adds `extra.eas.projectId` to `app.json`.)*
3. **Build the production `.aab` for Google Play:**
   ```bash
   npx eas-cli@latest build --platform android --profile production
   ```
   - When prompted to generate a new Android Keystore, choose **Yes** (EAS manages it securely for you).
   - When the build finishes, download the `.aab` file from the link printed in the terminal (or from [expo.dev](https://expo.dev)).

> **Optional local test first:** Run `npx eas-cli@latest build --platform android --profile preview` to get an `.apk` you can install directly on your Android phone before uploading to Play Console.

---

## 3. Host Your Privacy Policy

Google Play requires a **live, publicly accessible HTTPS URL** for your Privacy Policy.
1. Review `docs/PRIVACY_POLICY.md` and replace `support@shopdrop.online` with your actual support email.
2. Publish it on your website, e.g. `https://www.shopdrop.online/privacy`.

---

## 4. Google Play Console Setup

In [Google Play Console](https://play.google.com/console), click **Create app**:
- **App name:** `Drop`
- **Default language:** English (United States) or English (Australia)
- **App or game:** App
- **Free or paid:** Free
- **Declarations:** Confirm Developer Program Policies & US export laws.

### A. Store Listing (Ready-to-Copy Copy)

- **App name (max 30 chars):**
  `Drop — Supplement Prices` *(24 chars)* or `Drop`
- **Short description (max 80 chars):**
  `Compare supplement prices, scan barcodes in-store, and find working promo codes.` *(80 chars)*
- **Full description (max 4000 chars):**
  ```text
  Stop overpaying for protein, creatine, pre-workout, and daily supplements.

  Drop compares prices across major online supplement retailers in Australia (AU) and the United States (US) so you can see the real cost per serve and total price before you buy.

  KEY FEATURES
  • Instant Price Comparison: Search any supplement to compare offers, shipping, and cost per serve side by side.
  • In-Store Barcode Scanner: Point your camera at any tub in-store to look up the product and check if it's cheaper online.
  • Paste or Share Store Links: Copy a product link from your browser and paste it into Drop to see potential savings immediately.
  • Community Discount Codes: Browse verified store promo codes, vote on whether they work, and submit codes to help others save.
  • Personal Watchlist: Save supplements you buy regularly and check back anytime—no account or sign-up required.

  No ads. No account needed. Just lower supplement prices.
  ```
- **App category:** `Shopping` (or `Health & Fitness`)
- **Tags:** `Shopping`, `Price comparison`, `Health & Fitness`
- **Contact details:** Your support email + website (`https://www.shopdrop.online`)

### B. Store Graphics Checklist

You must prepare and upload these assets in Play Console:
| Asset | Required Size & Format | Status / Notes |
|---|---|---|
| **App icon** | `512 × 512 px` PNG (32-bit, max 1024 KB) | Resize `assets/icon.png` (currently `1024 × 1024`) to `512 × 512` |
| **Feature graphic** | `1024 × 500 px` PNG or JPEG (no alpha) | **Needs creation** (e.g. Drop logo + tagline on clean white/blue background) |
| **Phone screenshots** | 2 to 8 images, `16:9` or `9:16`, min `320 px`, max `3840 px` | **Needs capture** (e.g. Home search, Product comparison, Barcode scanner, Watchlist) |

---

## 5. App Content & Policy Declarations

Complete every item under **Policy → App content** in Play Console using these exact answers:

1. **Privacy Policy:**
   - Enter your hosted URL, e.g. `https://www.shopdrop.online/privacy`.
2. **App Access:**
   - Select **"All functionality in my app is available without any access restrictions"** (Drop has no login wall).
3. **Ads:**
   - Select **"No, my app does not contain ads."**
4. **Content Rating (IARC):**
   - Category: **Utility, Productivity, Communication, or Other** (or Shopping).
   - Answer **No** to violence, sexual content, profanity, gambling, controlled substances, and user-to-user chat.
   - Note: Users can submit short promo codes, which are moderated/voted on, not free-form social chat.
5. **Target Audience and Content:**
   - Target age group: **13–15, 16–17, 18 and over** (do **not** select under-13, or Play Console will apply strict Families Policy rules).
6. **News Apps / COVID-19 / Government Apps / Financial Features:**
   - Select **No** for all.
7. **Health Apps:**
   - Drop is a **retail price comparison** tool for consumer products, not a medical, fitness-tracking, or health-diagnosis app. If prompted, indicate it does not provide medical/health functionality.

### Data Safety Form Answers

When filling out **Data safety**:
- **Does your app collect or share any of the required user data types?**
  - **Yes** (because search queries, barcode numbers, and user-submitted promo codes are transmitted off-device to `shopdrop.online`, Open Food Facts, and UPCitemdb over HTTPS).
  - *Note:* Watchlist, scan history, and recent searches stay **on-device only** (`AsyncStorage`) and are not collected.
- **Is all of the user data collected by your app encrypted in transit?**
  - **Yes** (all API calls use HTTPS).
- **Do you provide a way for users to request that their data is deleted?**
  - Drop has no user accounts and does not store personal profiles. Users can clear local data via Android Settings, or email your support address regarding any submitted promo code.
- **Data types to declare (if applicable):**
  - **App activity → In-app search history** *(only if your backend logs search queries; marked as Ephemeral / App functionality, not linked to user identity)*.
  - **Photos and videos / Camera:** Do **not** declare as collected if images/video never leave the device (barcode scanning runs locally; only the decoded barcode string is sent to look up the product name).

---

## 6. Android App Links (`assetlinks.json`)

`app.json` configures `autoVerify: true` for `www.shopdrop.online` and `shopdrop.online`. To make links open directly in Drop on Android:
1. After your first upload to Play Console, go to **Setup → App signing**.
2. Copy the **SHA-256 certificate fingerprint** from **App signing key certificate**.
3. Host the following JSON at `https://www.shopdrop.online/.well-known/assetlinks.json` (and `https://shopdrop.online/.well-known/assetlinks.json`):
   ```json
   [
     {
       "relation": ["delegate_permission/common.handle_all_urls"],
       "target": {
         "namespace": "android_app",
         "package_name": "online.shopdrop.app",
         "sha256_cert_fingerprints": [
           "YOUR_PLAY_APP_SIGNING_SHA256_FINGERPRINT"
         ]
       }
     }
   ]
   ```

---

## 7. Upload & Release

1. Go to **Testing → Internal testing** (recommended first) or **Closed testing**.
   - **Important:** If your Google Play Console account is a **personal account created after November 2023**, Google requires a **Closed testing** run with at least **12 testers opted-in for 14 continuous days** before you can apply for Production access.
2. Upload the `.aab` built by EAS.
3. Add release notes (e.g. `"Initial release of Drop for Android."`).
4. Review and roll out to testers, then promote to **Production** once verified.
