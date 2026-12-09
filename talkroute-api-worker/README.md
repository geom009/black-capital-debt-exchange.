# Black Capital Talkroute API Worker

This is a separate, read-only Cloudflare Worker for Black Capital Debt Exchange. It does not modify the existing static website and does not send texts, place calls, or change Talkroute routing.

## Required Cloudflare secrets

Set these as Worker secrets (never commit credentials):

- `TALKROUTE_API_KEY`: the Talkroute API key.
- `BCDE_API_ACCESS_TOKEN`: a new, strong random token used by your own app/server to authenticate to this Worker.
- `BCDE_TALKROUTE_NUMBER`: the exact Black Capital Debt Exchange Talkroute number in E.164 format (for example, `+1XXXXXXXXXX`). Do not enter the Mckinney Properties Group number.

## Deploy

From this folder, run:

```sh
npm install --save-dev wrangler
npx wrangler login
npx wrangler secret put TALKROUTE_API_KEY
npx wrangler secret put BCDE_API_ACCESS_TOKEN
npx wrangler secret put BCDE_TALKROUTE_NUMBER
npx wrangler deploy
```

When prompted, enter each value directly in the terminal. Do not put secrets in source files, GitHub, chat, or the website's static assets.

## Read-only endpoints

- `GET /health` — service health only.
- `GET /api/account-check` — authenticated Talkroute connectivity check; returns no account details.
- `GET /api/verify-number` — authenticated lookup of only the exact number configured in `BCDE_TALKROUTE_NUMBER`. It does not return other numbers.

For the two authenticated endpoints, send:
`Authorization: Bearer <BCDE_API_ACCESS_TOKEN>`

## Safety boundary

This first version is deliberately read-only. No SMS sending, call initiation, call routing changes, voicemail changes, or webhook registration is implemented. Confirm the Black Capital number before adding any write capability.
