# LinkedIn Playwright Project

This project is scaffolded for Playwright automation and can be used with Claude Code or any editor AI.

## Setup

1. Install Node.js and npm.
2. Open the project folder in your editor.
3. Run:

```bash
npm install
```

4. Install Playwright browsers:

```bash
npx playwright install chromium
```

## Launch LinkedIn in Chrome/Chromium

Use the CLI script:

```bash
npm run launch-linkedin
```

Or use the Playwright CLI directly:

```bash
npx playwright open https://www.linkedin.com --browser=chromium
```

## Login and create a LinkedIn post

This project can log in to LinkedIn and create a post using environment variables.

Set your credentials securely and run the script:

```powershell
$env:LINKEDIN_EMAIL = 'your-email@example.com'
$env:LINKEDIN_PASSWORD = 'your-password'
$env:LINKEDIN_POST_TEXT = 'As a QE enthusiast and leader, I built this automated LinkedIn post using Node.js, Playwright and AI-prompting guidance. I started with installation, setup, and prompt engineering, then automated login and publish in a single coding exercise.'
npm run post-linkedin
```

The script uses `LINKEDIN_EMAIL` and `LINKEDIN_PASSWORD` from the shell, so credentials are not stored in the repository.

## Notes

- If you want to launch an installed Chrome executable, set `CHROME_EXECUTABLE` before running the script.
- Example on Windows PowerShell:

```powershell
$env:CHROME_EXECUTABLE = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
npm run launch-linkedin
```
