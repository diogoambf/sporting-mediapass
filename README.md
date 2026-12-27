# Sporting Media Pass

Media accreditation for Sporting home games. Journalists request a pass for each game, and Sporting staff review the requests in a backoffice. Portuguese and English.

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

- `src/Public.tsx`: games, request form, my requests
- `src/Staff.tsx`: backoffice, requests and games
- `src/Pass.tsx`: the media pass
- `src/store.ts`: all data access. Moving to a server means replacing this file
- `src/seed.ts`: sample games and invented applicants

## Before real use

- Sign in for staff, and a way for journalists to get back to their requests from another device
- A database, with places and deadlines enforced on the server
- Email when a request is decided or a question is asked
- A privacy notice and a retention period for personal data
- Confirm the placeholder rules: deadlines, places per area, accepted press cards and UEFA games
