# SkillBridge — Fixed OTP Project

## What was fixed
- Real 6-digit OTP generation is used.
- Registration waits for Gmail SMTP delivery before reporting success.
- SMTP failures now return a clear error instead of saying the OTP was delivered.
- OTPs expire after 10 minutes and allow 5 attempts.
- Existing unverified email accounts can receive a fresh OTP.
- Existing verified accounts cannot be silently logged in through registration.
- Removed the hard-coded Gmail App Password from source code and `.env`.
- Removed the old demo `123456` wording from the login UI.
- Phone-only registration no longer gets stuck on an email OTP screen.
- Existing UI/design was not intentionally redesigned.

## 1. Backend setup

Open Command Prompt in:

`skill/backend`

Run:

```bat
npm install
```

Open `backend/.env` and set:

```env
PORT=5001
NODE_ENV=development
JWT_SECRET=replace_with_a_long_random_secret

EMAIL_USER=your_sender_gmail@gmail.com
EMAIL_APP_PASSWORD=your_16_character_google_app_password
```

### Important Gmail setup
`EMAIL_APP_PASSWORD` must be a Google **App Password**, not your normal Gmail password.

Create one from the Google Account security settings after enabling 2-Step Verification.

Do not put spaces in the App Password. The backend also removes accidental spaces automatically.

Then start:

```bat
npm start
```

You should see:

`SkillBridge 2.0 Backend running on http://localhost:5001`

Test:

`http://localhost:5001/api/health`

## 2. Frontend setup

Open another Command Prompt in:

`skill/frontend`

Run:

```bat
npm install
npm run dev
```

Open the Vite URL shown in the terminal.

## 3. OTP test

Register using an email address.

The backend will:
1. Generate a new 6-digit OTP.
2. Send it through the Gmail account in `EMAIL_USER`.
3. Only after Gmail accepts the message, return a successful registration response.
4. Let the user enter the OTP on the verification screen.

If Gmail credentials are missing or rejected, registration stops with:

`OTP could not be sent. Check EMAIL_USER and EMAIL_APP_PASSWORD in backend/.env, then restart the backend.`

This is intentional: it prevents accounts from being created while the verification email was never delivered.

## Security
The ZIP does **not** contain a real Gmail App Password. Add your own App Password locally before testing email delivery. Never commit or share it.
