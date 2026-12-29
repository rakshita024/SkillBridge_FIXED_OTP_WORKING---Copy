# SkillBridge — "Bridge your skills to opportunities"

**Hubli-Dharwad Pilot City, Karnataka**

SkillBridge is a full-stack, mobile-first web platform that unites two categories of job seekers into one trust-driven hyperlocal ecosystem:
1. **Informal & Skilled Trade Workers** (Electricians, Plumbers, Cooks, Tailors, Mechanics) who demonstrate proof with photo/video work samples, field verifier co-signs, and daily wage listings.
2. **Educated & Professional Job Seekers** (Software Engineers, Senior Accountants, Teachers) who demonstrate proof with resumes, degree certificates, CTC ranges, and multi-stage recruitment pipelines.

---

## 🚀 Quick Start Guide

### 1. Start Backend Server
```bash
cd backend
npm install
npm start
```
*Backend runs on `http://localhost:5001` with API health at `http://localhost:5001/api/health`.*

### 2. Start Frontend Web App
```bash
cd frontend
npm install
npm run dev
```
*Frontend runs on `http://localhost:5173`.*

---

## 🔑 Pre-Seeded Demo Login Credentials

You can log in with any phone number or email using the **fixed demo OTP `123456`**, or click the **"Demo User"** dropdown in the top navigation bar to switch personas instantly:

| Persona | Role | Mode | Phone / Email | Features Highlights |
| :--- | :--- | :--- | :--- | :--- |
| **Suresh Kumar** | Informal Seeker | Trade Skills | `9876543210` / `suresh@skillbridge.in` | Electrician, Trust Score 85, Field Verified skill card, "Available Now" toggle |
| **Sunita Tailor** | Informal Seeker | Trade Skills | `9876543212` / `sunita@skillbridge.in` | Tailor, Trust Score 88, Field Verified, Women-only job applicant |
| **Rahul Deshmukh** | Professional Seeker | Professional | `9876543215` / `rahul@skillbridge.in` | Full Stack Developer, B.E. CS degree cert, Interview Scheduled pipeline stage |
| **Priya Kulkarni** | Professional Seeker | Professional | `9876543216` / `priya@skillbridge.in` | Senior Accountant, Tally & GST cert, Shortlisted candidate |
| **Hubli Homecare** | Employer | Trade Skills | `9876543217` / `employer.homecare@skillbridge.in` | Verified GST Company Doc, Urgent daily wage job poster (Vidyanagar) |
| **TechCorp Hubli** | Employer | Professional | `9876543218` / `hr@techcorphubli.com` | Verified Shop License, Mini Company Page with Follow system, CTC jobs |
| **SkillBridge Admin** | System Admin | Both | `9999999999` / `admin@skillbridge.in` | Verification queues (Skill cards, Certs, Employer docs), Recharts Analytics |

---

## 🎨 Design System Palette & Tokens

- Primary Background: `#FFFFFF`
- Surface Card: `#F5F8FC`
- Primary Blue: `#1D4ED8`
- Dark Corporate Blue: `#1E3A8A`
- Sky Accent Blue: `#0EA5E9`
- Success / Verified Green: `#16A34A`
- Warning / Below Wage Flag: `#F59E0B`
- Emergency SOS Red: `#DC2626`
- Primary Text: `#0F172A`
- Hairline Border: `#E2E8F0`

**Signature Element: The Verified Ribbon**
Unified blue ribbon checkmark glyph used consistently across trade skill cards, field verifiers, employer legal verifications, and professional degree certificates.

---

## 🛠️ Key Architectural Features

- **Mode Concept**: Toggle seamlessly between Trade Skills and Professional Mode without data loss.
- **Smart Candidate Matching Algorithm**: `GET /api/jobs/:id/matches` computes candidates based on skill overlap, distance (Haversine formula), and Trust Score.
- **Real-Time Socket.io Chat**: Text, image, and voice notes with direct Call (`tel:`) and WhatsApp (`wa.me`) integration.
- **Skill & Professional Passport PDF**: Export downloadable PDF resume cards complete with QR codes using `jsPDF` + `qrcode`.
- **Women's Safety SOS**: Pulsing SOS button broadcasting live GPS coordinates to emergency contact.
- **Employer Company Verification**: Mandatory legal document upload (GST / License) before posting job listings.
- **AI Skill Quiz & Micro-Learning**: 5 MCQ trade quizzes + rejection gap nudges.
- **BridgeBot Assistant**: A free, built-in chat assistant for this project — no external API, no API key, no cost. It understands a wide range of SkillBridge topics (Trust Score, mode switching, resume parsing, SOS safety, referrals, jobs & matching, skill cards, wages, ratings, disputes, and more), supports natural follow-ups like "tell me more", and remembers a signed-in user's conversation between visits (`GET/DELETE /api/chatbot/history`). A "Clear chat" button resets the thread anytime.
- **Analytics Dashboard**: Recharts visualization of users, jobs split by mode, hired counts, skill distribution pie charts, and area bar charts.


## OTP / Gmail setup (fixed)

The registration OTP is now sent through Gmail SMTP before registration succeeds. The backend no longer contains a hard-coded Gmail password and no longer reports an OTP as delivered when SMTP sending fails.

1. Open `backend/.env`.
2. Set `EMAIL_USER` to the Gmail address that should send OTP emails.
3. Set `EMAIL_APP_PASSWORD` to a Google **App Password** for that Gmail account. Do not use the normal Gmail password.
4. Restart the backend after changing `.env`.
5. Start the backend with `npm start` from `backend/`.
6. Register with an email address and check that inbox/spam folder for the 6-digit OTP.

If Gmail SMTP is not configured, the registration request now fails with a clear configuration error instead of creating an account that cannot be verified.

Phone-only registration is supported without email OTP and proceeds directly to profile setup.

**Security:** never commit or share the real Gmail App Password. The distributed `.env` contains blank SMTP credentials intentionally.
