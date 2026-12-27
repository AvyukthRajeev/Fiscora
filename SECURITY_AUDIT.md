# Fiscora Security Audit & Hardening Report

**Date:** 2026-12-27  
**Scope:** Main Web App (`src/`), Landing Page (`landing/`), Firebase Hosting (`firebase.json`, `landing/firebase.json`), and Cloud Firestore Security Rules (`firestore.rules`).

---

## Executive Summary

A full-stack defensive security audit was performed across all client trust boundaries, URL/deep-link handlers, state persistence layers (`localStorage`, `BroadcastChannel`, Firestore sync), authentication flows, external API integrations, and Firebase infrastructure rules. All identified loopholes were remediated and verified with `tsc --noEmit`, Vite production builds, and live Firebase deployments.

---

## Vulnerabilities Tested & Remediated

### 1. Open Redirect & URL Scheme Injection (Landing Page)
- **Attack Vector:** `?to=https://evil.com` or `?app=javascript:alert(1)` on `fiscora-landing.web.app` could hijack the "Launch Fiscora Web App" portal and persist a malicious redirect target in `localStorage`.
- **Fix:** Added `resolveSafeTargetUrl()` in `landing/src/App.tsx` with a strict origin allowlist (`https://fiscora-students.web.app`, `https://fiscora-b40f8.web.app`, and `http://localhost` / `127.0.0.1` only when running locally). Any untrusted or malformed URL is discarded and cleared from `localStorage`.

### 2. State Poisoning, Prototype Pollution & Mass Assignment (`localStorage` / `BroadcastChannel` / Firestore)
- **Attack Vector:** Tampering with `localStorage`, cross-tab `BroadcastChannel` messages, or Firestore payloads to inject `__proto__`, `role: "admin"`, `isAdmin: true`, negative/NaN amounts, invalid dates (crashing `date-fns` `format()`), or invalid CSS colors (`url(...)` tracking).
- **Fix:** Implemented `sanitizeAppData()` and `pickAllowedAppData()` in `src/utils/security.ts` and enforced them in `applyRemoteData()` and `migrate()` inside `src/store/useStore.ts`:
  - Strips unknown keys and `__proto__` properties.
  - Clamps all monetary amounts (`sanitizePositiveAmount`, `sanitizeNonNegativeAmount`) to finite values capped at `1_000_000_000`.
  - Validates ISO dates (`sanitizeDateISO`) to prevent `RangeError: Invalid time value` crashes.
  - Validates hex colors (`sanitizeHexColor`) to neutralize CSS style injection in categories and goals.
  - Validates `preferences.currency` and `preferences.accentId` against strict allowlists.

### 3. Exchange-Rate API Poisoning (`NaN` / `0` Wipeout)
- **Attack Vector:** A corrupted or tampered response from `open.er-api.com` returning `rate: 0`, `rate: NaN`, or `Infinity` would corrupt every transaction, goal, budget, and debt during currency conversion.
- **Fix:** Hardened `fetchExchangeRate()` in `src/utils/currency.ts` with `Number.isFinite(rate) && rate > 0 && rate <= 100000` and an `8000ms` `AbortSignal.timeout`.

### 4. Client-Side Amount & Replay Tampering
- **Attack Vector:** Submitting negative numbers (`-500`), `NaN`, or re-triggering `settleDebt()` / `addGoalContribution()` repeatedly.
- **Fix:** Enforced input sanitization on every store mutation in `src/store/useStore.ts`, made `settleDebt()` idempotent (`d.status !== 'settled'`), and guarded `addGoalContribution()` so orphaned expense transactions cannot be created for non-existent goals.

### 5. XSS, UPI Link Spoofing & WhatsApp Deep-Link Validation
- **Attack Vector:** Script tags or control characters in usernames, campus names, notes, or malformed UPI VPAs / short phone numbers in `Debts.tsx`.
- **Fix:**
  - `sanitizeText()` strips `<`, `>`, and ASCII control characters across all user inputs.
  - `sanitizeUpiId()` enforces `^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,32}$` before rendering `upi://pay` links.
  - `sanitizePhone()` and `cleanPhone.length >= 7 && cleanPhone.length <= 15` guard WhatsApp `wa.me` links, opened with `noopener,noreferrer`.
  - Sandboxed the third-party Spline `<iframe>` in `src/pages/Login.tsx` (`sandbox="allow-scripts allow-same-origin"`).

### 6. Auth Brute-Force & Weak Passwords
- **Attack Vector:** Unlimited rapid password guessing on the login form and weak short passwords at signup.
- **Fix:** Enforced `password.length >= 8` on signup and added exponential backoff cooldown (up to 30s) after 3+ consecutive failed login attempts in `src/pages/Login.tsx`.

### 7. PWA Auto-Update Query Parameter Injection
- **Attack Vector:** Tampered `version.json` `buildTime` injecting extra query parameters during `window.location.replace()`.
- **Fix:** Validated `remoteBuild` against `^[a-zA-Z0-9._:-]{1,64}$` and encoded it with `encodeURIComponent()` in `src/utils/versionCheck.ts`.

### 8. Unhandled UI Crash Resilience
- **Attack Vector:** Any unexpected runtime exception turning the app into a blank white screen.
- **Fix:** Wrapped the root application in `ErrorBoundary` (`src/components/ui/ErrorBoundary.tsx`, `src/main.tsx`) to provide safe recovery.

### 9. Firestore Security Rules & HTTP Security Headers
- **Attack Vector:** Arbitrary fields (`role`, `isAdmin`), oversized arrays, invalid payload types, missing default-deny rule, clickjacking, and inline script execution.
- **Fix:**
  - Hardened `firestore.rules` with `isOwner(userId)`, `hasOnlyAllowedUserFields()`, `version` range checks (`1..10`), list size limits, type checks, and a global `allow read, write: if false;` catch-all.
  - Added `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy` to `firebase.json` and `landing/firebase.json`.

### 10. Secrets & Git Hygiene
- Verified via `git log --all --stat -- .env` that `.env` has never been committed to Git history and remains excluded in `.gitignore`.
