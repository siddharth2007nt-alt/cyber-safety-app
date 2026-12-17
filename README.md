# CyberSafe – Digital Awareness App

**Stay Alert. Stay Secure. Stay Cyber Smart.**

A responsive, bilingual (English and Kannada), offline-capable Progressive Web App (PWA) designed to educate the general public on cyber safety, digital fraud prevention, suspicious link inspection, and cybercrime reporting.

---

## 1. Project Introduction

Digital payments (UPI), online banking, e-commerce, and smartphone communication are part of everyday life. However, everyday internet and smartphone users—including students, working professionals, families, senior citizens, and small business owners—frequently encounter social engineering scams and online fraud.

**CyberSafe – Digital Awareness App** is an accessible, zero-cost, client-side educational web application designed for the general public to recognize common digital frauds, adopt safe online practices, inspect suspicious links safely, test their knowledge with an interactive quiz, and quickly access official Indian cybercrime reporting channels (`1930` and `https://cybercrime.gov.in/`).

---

## 2. Problem Statement

Everyday smartphone and internet users regularly face UPI collect-request traps, QR code scams, fake utility/KYC disconnection messages, fraudulent customer care numbers, and work-from-home task scams. Many users:
- Do not know how common scams operate until after financial loss occurs.
- Struggle with technical security terminology or single-language websites.
- Are unaware that reporting within the first 1–2 hours ("Golden Hour") via **1930** improves the chance of freezing fraudulent transfers.
- Need a simple, accessible tool that works smoothly across desktop browsers and Android mobile devices without paid subscriptions, sign-ups, or constant internet access.

---

## 3. Objectives

1. Educate the general public (students, working professionals, families, senior citizens, and small business owners) in plain, understandable English and Kannada.
2. Explain 10 widespread cyber fraud categories with warning signs, realistic examples, prevention tips, and response steps.
3. Provide 10 practical digital safety guidelines covering passwords, 2FA, UPI, public Wi-Fi, and mobile security.
4. Offer a strictly offline, educational URL inspection tool to highlight visible warning signs in suspicious links without opening them or sending data externally.
5. Highlight India's **1930** Cyber Crime Helpline and official **https://cybercrime.gov.in/** portal alongside an evidence preservation checklist.
6. Reinforce learning with an interactive 16-question quiz and instant explanations.
7. Support accessibility (larger text options, high-contrast mode, keyboard navigation, and complete Kannada translation) and Android installation as an offline-ready Progressive Web App (PWA).

---

## 4. Target Audience

- **General Public:** Designed for everyday internet and smartphone users across all age groups and digital literacy levels, including:
  - Students and job seekers
  - Working professionals
  - Families and senior citizens
  - Small shopkeepers and online sellers

---

## 5. Technologies Used

- **HTML5:** Semantic structure, accessible landmarks, forms, and ARIA live regions.
- **CSS3:** Responsive mobile-first Grid/Flexbox layouts, navy/blue/white palette, root-relative text scaling, high-contrast mode, and reduced-motion support.
- **Vanilla JavaScript (ES6+):** Navigation, live search & filtering, URL heuristic inspection, quiz engine, bilingual English/Kannada rendering, form validation, and `LocalStorage` persistence (no frameworks or external libraries).
- **Progressive Web App (PWA):** `manifest.json` and `service-worker.js` for installability and offline caching of core assets.
- **Browser LocalStorage:** Stores language choice, text size, contrast preference, reviewed guidelines, evidence checklist state, latest quiz score, and device-local user feedback.

---

## 6. Features and Modules

1. **Module 1 – Home Dashboard:** **CyberSafe – Digital Awareness App** branding and tagline (*Stay Alert. Stay Secure. Stay Cyber Smart.*), overview, interactive Quick Cyber Safety Tip carousel, prominent `1930` emergency helpline card, module navigation cards, and everyday fraud scenario highlights.
2. **Module 2 – Types of Cyber Fraud:** Searchable, category-filterable guides for 10 fraud types (*UPI Fraud, OTP Scams, Phishing Attacks, Fake Customer Care Scams, QR Code Scams, Fake Job Scams, Online Shopping Scams, Social Media Scams, Fake Websites, SIM-related Fraud*), each detailing what it is, how it happens, warning signs, a realistic example, prevention, and response steps.
3. **Module 3 – Cyber Safety Guidelines:** 10 practical daily safety cards with examples and a personal learning progress tracker.
4. **Module 4 – Suspicious Link Awareness Checker:** Client-side educational URL analyzer validating URL syntax and flagging visible indicators (`http://`, IP hosts, `@` tricks, Punycode `xn--`, URL shorteners, suspicious TLDs, misleading subdomains/brand mismatches, `.apk` links, and urgent keywords). Includes explicit disclaimers that it is not a professional security scanner and that HTTPS alone does not prove safety.
5. **Module 5 – Report Cyber Fraud:** Prominent `1930` helpline (`tel:1930`), explicit link to `https://cybercrime.gov.in/` (opens only on user click), 4-step Golden Hour action plan, interactive evidence checklist, and critical warnings against sharing OTPs/PINs.
6. **Module 6 – Cyber Safety Quiz:** 16 multiple-choice questions with 4 options each, instant feedback and explanations, missed-question review, restart button, and `LocalStorage` score persistence.
7. **Module 7 – Language & Accessibility:** Complete English and Kannada (`ಕನ್ನಡ`) translation across UI and educational content, 3 text size levels (`A`, `A+`, `A++`), High Contrast mode, keyboard navigation, and accessible focus rings.
8. **Module 8 – User Feedback:** Privacy-safe feedback form (no personal/financial fields; rejects 6+ digit sequences) saving entries strictly to the user's current browser `LocalStorage` with a transparent local-only notice.

---

## 7. Folder Structure

```text
CMP/
├── index.html          # Main semantic HTML5 single-page application
├── style.css           # Responsive navy/blue/white CSS3 stylesheet & accessibility modes
├── data.js             # Complete bilingual (English & Kannada) educational content & quiz bank
├── script.js           # Vanilla JavaScript logic, URL checker, quiz, search, LocalStorage & PWA
├── manifest.json       # PWA Web App Manifest for Android/Desktop installation
├── service-worker.js   # Offline caching service worker for core static assets
├── images/
│   ├── favicon.svg           # Vector shield icon
│   ├── icon-192.png          # 192x192 PNG app icon
│   ├── icon-512.png          # 512x512 PNG app icon
│   └── icon-maskable-512.png # 512x512 maskable PNG icon for Android adaptive icons
└── README.md           # Project documentation
```

---

## 8. Installation & Running the Project (VS Code)

Because Progressive Web App features (`service-worker.js` and `manifest.json`) require serving over `http://localhost` or `https://` rather than `file://`, run the folder via a local web server:

### Option A: Using VS Code Live Server (Recommended)
1. Open VS Code and click **File → Open Folder...**, then select the project folder (`CMP`).
2. Install the **Live Server** extension (by Ritwick Dey) if not already installed.
3. Open `index.html` and click **Go Live** in the bottom-right status bar (or right-click `index.html` → **Open with Live Server**).
4. Your browser will open `http://127.0.0.1:5500/index.html` (or similar local port).

### Option B: Using Python or Node.js CLI (if installed)
- Python 3: `python -m http.server 8080` → open `http://localhost:8080/`
- Node.js: `npx serve .` → open the printed localhost URL

---

## 9. How to Install and Test the PWA on Android

> **Important Distinction:** This application is a **Progressive Web App (PWA)**, not an Android `.apk` installer package. Installing a PWA adds an app icon to your Android home screen and launches in standalone full-screen mode powered by Chrome.

### Testing on an Android Phone
1. Host the project files on any free HTTPS static host (such as GitHub Pages, Netlify, or Cloudflare Pages) **or** use Chrome remote port forwarding / USB debugging from VS Code Live Server to `localhost` on your Android device.
2. Open the HTTPS URL (or forwarded `localhost` URL) in **Google Chrome** on Android.
3. Wait a few seconds for the page and service worker to finish loading.
4. Tap the **3-dot menu (`⋮`)** in the top-right corner of Chrome (or tap the **Install App** button in the app header when prompted).
5. Select **Install app** (or **Add to Home screen**) and tap **Install**.
6. Launch the app from your Android Home Screen—it opens in standalone mode without the browser address bar.
7. To test offline mode: turn on **Airplane Mode** / turn off Wi-Fi and mobile data, then reopen the installed app. All educational content, search, quiz, link checker, and local feedback continue to work.

*(If native `.apk` packaging is required later for Google Play Store distribution, the hosted HTTPS PWA can be wrapped using **Trusted Web Activity (TWA)** via tools such as Google's Bubblewrap CLI or PWABuilder.)*

---

## 10. Testing Procedure

Perform the following verification checks after serving the app over HTTP/HTTPS:
1. **Home & Navigation:** Confirm homepage loads cleanly with the **CyberSafe – Digital Awareness App** identity and tagline, and all 7 module links switch views without console errors.
2. **Fraud Guides & Search:** Open multiple fraud categories, verify all 6 subsections display, test keyword search (e.g. `UPI`, `QR`, `OTP`) and category filters, and test the empty-search reset state.
3. **Safety Guidelines:** Verify all 10 guidelines render and toggling "Mark as Reviewed" updates the progress bar and persists across reload.
4. **Link Checker:** Test empty input, invalid text (e.g. `not a link`), suspicious URLs (`http://sbi-kyc-update.verify-login.xyz/otp`, `https://bit.ly/urgent-bill-refund`), and `https://cybercrime.gov.in/`. Confirm external links are never opened automatically.
5. **Report Fraud (1930):** Verify `1930` (`tel:1930`) and `https://cybercrime.gov.in/` links, evidence checklist persistence, and safety warnings.
6. **Quiz:** Complete all 16 questions, confirm instant feedback and explanations, verify score calculation and `LocalStorage` persistence on reload, and test `Restart Quiz`.
7. **Language & Accessibility:** Switch between `English` and `ಕನ್ನಡ` on every module, toggle text sizes (`A`, `A+`, `A++`) and `High Contrast`, and confirm keyboard `Tab` / `Escape` navigation.
8. **Feedback:** Test validation errors for empty fields, privacy guard for 6+ digit numbers, saving valid feedback to `LocalStorage`, and clearing saved entries.
9. **Responsive & Offline PWA:** Test mobile viewport (`375px` width) for zero horizontal overflow, validate `manifest.json` and `service-worker.js` registration in Chrome DevTools → Application, and test offline page reload.

---

## 11. Known Limitations

- **Client-Side Only (No Backend Server):** User feedback and quiz scores are stored locally in the user's browser `LocalStorage` on that specific device. Feedback is not sent to a central database or administrator dashboard.
- **Educational URL Checker:** The Suspicious Link Awareness Checker uses pattern and structural rules offline inside the browser. It cannot perform live DNS lookups, malware scanning, SSL certificate verification, or real-time threat-intelligence checks, and must not be treated as a guarantee of website safety.
- **Browser Storage Scope:** Clearing browser site data or using strict private/incognito browsing clears saved quiz scores, reviewed guidelines, and local feedback.
- **PWA Requirements:** Android home-screen installation and Service Worker offline caching require serving the application over HTTPS (or `localhost` during local testing), not via `file://`.
