# ATSELECT

**ATSELECT** is a free, browser-based ATS resume tester for college students (all colleges, departments, and streams).

## Features
- ATS resume scan & score (keyword match, sections, basics, impact)
- Job-description keyword matching (matched/missing)
- ATS Correct Mode (improved ATS-friendly resume draft)
- Cover letter generator
- HR email draft (mailto-ready)
- Important revision topics based on resume/JD
- Interview prep (common/recent question patterns)
- 5-point student summary + Google Form embed
- Downloads: TXT, MD, HTML, JSON, PDF, DOC, DOCX (no audio/video)

## Run locally
Open `index.html` in a browser.

## Free global hosting (GitHub Pages)
1. Push this repo to GitHub.
2. In GitHub repo: **Settings → Pages**.
3. Source: **Deploy from a branch**.
4. Branch: `main` / `(root)`.
5. Save. Your site will be published at `https://<username>.github.io/<repo>/`.

## Automatic Email (EmailJS)
The site includes an optional **EmailJS** integration for real automatic email sending (free tier available).
1. Create an account at https://www.emailjs.com/
2. Add an Email Service and an Email Template.
3. In your template, use variables: `to_email`, `to_name`, `from_name`, `reply_to`, `subject`, `message`, `applicant_name`, `applicant_email`, `company`, `role`.
4. Paste your **Public Key**, **Service ID**, and **Template ID** in the app's Email section and click **Save EmailJS Settings**.

## Notes
- Analysis runs in the browser (no backend required).
- Google Form responses are collected by your Google Form.
- `mailto:` works without setup; automatic sending works after EmailJS is configured.
- ATS scores are guidance estimates; always review generated drafts before applying.
