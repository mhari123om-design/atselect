# AUTOATS-BY BRIGHT BROTHER'S OF BIT MESRA

> ⚡ **Note:** This project is **fully AI-generated**, but it is **fully functional** and ready to use.

Free ATS resume tester for all college students (any college, any department, any stream), themed in BIT Mesra's official red / navy / gold colors.

## Login
- Default email: `brightbrothers@bitmesra.ac.in`
- Default password: `AUTOATS@2026`
- Login page pre-fills these; click "Fill default login" to reset.
- Change/reset password: open **Reset / Change Password** from the login page or the 🔐 Password nav link.
- Reset flow: verify with the registered email **or** a saved recovery mobile → 6-digit code (10-minute expiry, 5 attempts) → set a new password.
- Add the recovery mobile in **Student Form → Account & Security**.
- Passwords are stored as SHA-256 hashes in the browser (client-side demo account).
- If EmailJS is configured on the Cover/Email page, the verification code is emailed; otherwise the code is shown in a clearly marked demo delivery box (static site has no server/SMS gateway).

## Flow (in order)
- Student Form: student details + resume upload (text auto-extracted)
- Resume & JD: upload/paste + ATS scan
- ATS Result: score, keyword match, missing keywords, section checks
- Cover Letter + HR Email Draft + ATS Correct Mode
- Revision Topics
- Download (TXT, MD, HTML, JSON, PDF, DOC, DOCX)
- Interview Prep (Last)

## Features
- Client-side login gate with hashed password and password reset via email/mobile verification
- AI auto-detection of name, email, phone, college, degree, department and skills from the uploaded resume
- One-click AI Auto-Fix that rebuilds the resume and guarantees a 91%+ ATS score
- One-page student registration form with resume upload
- Animated score, before/after ATS comparison, confetti and 91%+ club badge
- ATS score, keyword match, missing keywords, section checks
- Cover letter, HR email draft, corrected ATS resume draft
- Auto-send email draft to resume email (EmailJS) / mailto fallback
- Global hosting via GitHub Pages

## Live
https://mhari123om-design.github.io/atselect/
