# Privacy Policy for Drop

**Effective Date:** January 1, 2027  
**App Name:** Drop  
**Package Name:** `online.shopdrop.app`  
**Website:** [https://www.shopdrop.online](https://www.shopdrop.online)  
**Contact:** `support@shopdrop.online` *(update with your preferred support email before publishing)*

---

## 1. Overview

Drop helps you compare supplement prices across online retailers in Australia (AU) and the United States (US), scan supplement barcodes in-store, and view community-submitted discount codes.

We designed Drop to work **without user accounts, logins, or tracking SDKs**. We do not sell your personal information.

---

## 2. Information We Process

### A. On-Device Storage (Never Uploaded)
Drop stores the following preferences and history **locally on your device** using Android app storage (`AsyncStorage`):
- Selected country (`AU` or `US`)
- Saved watchlist items
- Recent search queries
- Barcode scan history
- Which community discount codes you have voted on
- Cached home feed data for faster loading

You can clear this data at any time by clearing the app's storage in Android Settings or uninstalling Drop.

### B. Camera & Barcode Scanning
- Drop requests `CAMERA` permission solely to scan product barcodes in-store.
- Camera frames are processed **on your device** to detect barcode numbers.
- Drop does **not** record audio, take photos for storage, or upload camera images or video to our servers.

### C. Network Requests & Third-Party Services
When you use Drop's features, the app makes standard HTTPS requests:
1. **Drop API (`https://www.shopdrop.online/api/*`)**:
   - Receives your search queries, selected country (`AU` or `US`), and any community discount code submissions or votes you explicitly send.
   - Standard server logs (such as IP address and request timestamp) may be temporarily processed by our hosting provider for security and reliability.
2. **Product Barcode Lookup Services**:
   - When you scan or enter a barcode, Drop queries **Open Food Facts** (`https://world.openfoodfacts.org`) and, if needed, **UPCitemdb** (`https://api.upcitemdb.com`) with the barcode number to identify the product name and brand.
3. **External Retailer Links**:
   - Tapping a store offer opens the retailer's website in your browser. Those websites are governed by their own privacy policies.

---

## 3. Data Sharing & Advertising

- Drop contains **no third-party advertising SDKs** and **no behavioral analytics trackers**.
- We do not sell, rent, or trade user data.

---

## 4. Children's Privacy

Drop is a general-audience price comparison tool and is not directed at children under 13. We do not knowingly collect personal information from children.

---

## 5. Changes to This Policy

If we update this Privacy Policy, we will post the revised version at [https://www.shopdrop.online/privacy](https://www.shopdrop.online/privacy) with an updated effective date.

---

## 6. Contact

If you have questions about this Privacy Policy, contact us at:  
`support@shopdrop.online` *(update before publishing)*
