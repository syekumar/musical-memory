# MoodMusic AI Authentication Setup Guide

This document provides complete instructions for configuring, developing, and deploying the authentication systems of the **MoodMusic AI** application.

---

## 1. Authentication Architecture

MoodMusic AI uses a unified authentication strategy managed via a **custom Node.js/Express backend API** and **MongoDB database** instead of client-side-only Firebase.

* **Frontend**: React (Vite-based) with a dark Spotify-style card theme. Leverages Google Identity Services (GIS) for Google OAuth tokens.
* **Backend**: Node.js, Express, and Mongoose. Features secure JWT session validation, bcrypt password hashing, and custom OTP validation.
* **Database**: MongoDB (holds credentials, user profiles, playlist references, and hashed OTPs with TTL indices).
* **Session Mechanism**: JWT-based session token signed by the server, stored in the browser's LocalStorage, and passed in HTTP authorization headers.

---

## 2. Environment Variables

### Frontend [`.env`](file:///c:/Users/Sye%20Kumar/OneDrive/Desktop/MoodMusicAI_Project%20%281%29/MoodMusicAI_Project/.env)
Create a `.env` file at the project root:
```env
VITE_API_URL=http://localhost:5001/api
VITE_APP_NAME=MoodMusic AI
VITE_OPENWEATHER_API_KEY=mock_key
VITE_GOOGLE_CLIENT_ID=YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com
```

### Backend [`backend/.env`](file:///c:/Users/Sye%20Kumar/OneDrive/Desktop/MoodMusicAI_Project%20%281%29/MoodMusicAI_Project/backend/.env)
Create a `.env` file in the `backend` folder:
```env
PORT=5001
MONGODB_URI=mongodb://127.0.0.1:27017/moodmusic_db
JWT_SECRET=your_jwt_secret_key_change_me
NODE_ENV=development
APP_URL=http://localhost:3001
VITE_GOOGLE_CLIENT_ID=YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com

# SMTP Email configurations (Nodemailer)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_email_app_password

# Twilio SMS configurations
SMS_PROVIDER=twilio
SMS_API_KEY=your_twilio_account_sid
SMS_API_SECRET=your_twilio_auth_token
SMS_FROM_NUMBER=your_twilio_purchased_number
```

---

## 3. Google OAuth Setup (Google Cloud Console)

1. Open the [Google Cloud Console Credentials Screen](https://console.cloud.google.com/apis/credentials).
2. Click **Create Credentials** -> **OAuth client ID**.
3. Select **Web application** as the type.
4. Set the name to `MoodMusic AI`.
5. Under **Authorized JavaScript origins**, configure:
   * **Development**: `http://localhost:3001`
   * **Production**: `https://your-production-domain.com`
6. Under **Authorized redirect URIs**, configure:
   * Leave blank (the popup flow initiates token callbacks directly in the current client browser context, removing the need for server callback redirects).
7. Save the Client ID and paste it as `VITE_GOOGLE_CLIENT_ID` in both the root `.env` and `backend/.env`.

---

## 4. Email & Password Reset Provider Setup (SMTP)

The password-reset flow utilizes an SMTP host. If using **Gmail**:

1. Log into your Google Account Security Settings.
2. Enable **2-Step Verification** if not already active.
3. Search for and click **App Passwords**.
4. Generate a new password, name it `MoodMusic AI`, and copy the 16-character code.
5. In [`backend/.env`](file:///c:/Users/Sye%20Kumar/OneDrive/Desktop/MoodMusicAI_Project%20%281%29/MoodMusicAI_Project/backend/.env), set:
   * `SMTP_HOST=smtp.gmail.com`
   * `SMTP_PORT=587`
   * `SMTP_USER=your_gmail@gmail.com`
   * `SMTP_PASSWORD=your_16_character_app_password`

---

## 5. Phone OTP Provider Setup (Twilio)

1. Log in to your [Twilio Console](https://www.twilio.com/console).
2. Retrieve your **Account SID** and **Auth Token** from the dashboard homepage.
3. Purchase a valid SMS-capable phone number (in E.164 format).
4. Update the variables in [`backend/.env`](file:///c:/Users/Sye%20Kumar/OneDrive/Desktop/MoodMusicAI_Project%20%281%29/MoodMusicAI_Project/backend/.env):
   * `SMS_PROVIDER=twilio`
   * `SMS_API_KEY=your_twilio_account_sid`
   * `SMS_API_SECRET=your_twilio_auth_token`
   * `SMS_FROM_NUMBER=your_twilio_purchased_phone_number`

---

## 6. Security Features & Rules

1. **Password Hashing**: Uses `bcryptjs` to encrypt passwords before persisting them to MongoDB. Plaintext passwords are never stored.
2. **Brute Force OTP Protection**: Wrong verification attempts are capped at 5. Exceeding 5 failures deletes the verification record.
3. **OTP Lifetime**: Generated OTPs automatically expire and get removed after 5 minutes using MongoDB TTL indexing.
4. **Resend Delay**: Enforces a 60-second cooldown interval between resend requests.
5. **No Secret Leakage**: OTP parameters, passwords, or authentication keys are kept backend-only and never sent in API payloads or printed to browser consoles.

---

## 7. Troubleshooting

* **Google Login error 401 (invalid_client)**: Make sure the Client ID value in root `.env` matches the Google Cloud Console Client ID exactly, and that the server has been restarted to reload the environment.
* **Email Reset link loads blank**: Ensure `APP_URL` in `backend/.env` is set to the correct frontend port (`http://localhost:3001`).
* **SMS not delivered**: Verify your destination phone numbers are registered under your Twilio Trial account's verified caller list if using a sandbox account.

---

## 8. Testing & Verification

MoodMusic AI includes a built-in integration testing suite that validates the functionality, security, and rate-limiting rules of all authentication methods.

### Running the Test Suite
To run the automated tests locally:
```powershell
cd backend
node scripts/run-tests.js
```

### Test Coverage Scenarios
The testing framework verifies **21 separate scenarios** across the following categories:
1. **Password Authentication**:
   * Valid logins and incorrect password error handling
   * Password strength validations (rejecting simple/weak passwords)
   * User registration and duplicate email/phone prevention
2. **Google OAuth**:
   * Token checking mock calls to Google UserInfo APIs
   * Automatically registering new OAuth users / logging in existing OAuth users
3. **Forgot & Reset Password**:
   * Token-based secure reset request handling
   * One-time-use token consumption and short-term expiration
4. **Phone OTP Verification**:
   * E.164 phone normalization (handling direct country prefixes without duplication)
   * OTP delivery mocks, sandbox testing, and valid/invalid code matching
5. **Email OTP Verification**:
   * Code generation, 5-minute expiration, and attempts limiting (5 wrong trials block)
6. **Authorization & RBAC**:
   * Validating protected client routes for unauthenticated users
   * Locking the `/admin` portal APIs and paths (returning 403 Forbidden to normal users)

