# Classmate (core MVP)

## Run locally
1. Create a MongoDB Atlas cluster (transactions need a replica set, which Atlas provides).
2. `cp .env.example .env.local` and fill it in.
3. `npm install && npm run dev`

## Deploy
1. Push this folder to a GitHub repository (commit the generated package-lock.json).
2. Import it in Vercel and add the four environment variables. Set APP_URL to the live URL.
3. In Atlas, allow Vercel to connect (Network Access).
4. In Paystack, set the webhook to `APP_URL/api/paystack/webhook`. Use test keys first.

## Make yourself admin
Register normally, then in Atlas open `classmate.users`, find your record and add the field `role` with the value `"admin"`. Open `/admin/revenue`. For a promotion, lower a plan price and restore it later.

## Test by hand
Register two accounts; post, like, comment; create and join a community; pay with a Paystack test card and check that Plus shows once.

## Included
Register, log in, log out, feed, likes, comments, communities, Plus one-time payments, verification, webhook, history. Prices are editable in the `subscription_plans` collection.

## Not built yet
Premium benefits, messaging, study rooms, resources, events and tickets, planner, notifications, search, AI, profiles, other admin pages, scheduled promotions, sponsored content, password reset, rate limiting, automated tests.
Do not take live payments until premium benefits exist and rate limiting is added.
