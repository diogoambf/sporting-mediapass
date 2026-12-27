# Sporting Media Pass

Media accreditation for Sporting home games. Media members register once, then request a day, which covers every game played on it. Sporting staff review the requests in a backoffice. Portuguese and English.

**This is a demo.** All data lives in the visitor's own browser. There is no server, no sign in and no email, so do not put real people's details in it.

## Run it

```
npm install
npm run dev     # local site
npm test        # builds, checks the request rules, then runs the whole flow in Chrome
```

`npm run build` writes one self-contained file, `dist/index.html`, that opens without a server.
If Chrome is not installed in its usual place, set `CHROME=/path/to/chrome` for the tests.

## Where things are

- `src/Public.tsx`: match days and the request form
- `src/Register.tsx`: the four registration steps and the profile page
- `src/Me.tsx`: the member's requests and passes
- `src/Staff.tsx`: backoffice, requests and match days
- `src/Pass.tsx`: the media pass
- `src/store.ts`: all data access. Moving to a server means replacing this file
- `src/seed.ts`: sample days and invented applicants

## Before real use

- Sign in for staff and for media members. Registration has no password yet and works in one browser only
- Safe storage for photos and press documents. The demo keeps a small photo and only the document's file name
- A database, with places and deadlines enforced on the server
- Email when a request is decided or a question is asked
- Terms and conditions approved by the club. The current text is a draft
- A privacy notice and a retention period for personal data
- Confirm the placeholder rules: deadlines, places per area, accepted press cards and UEFA games
