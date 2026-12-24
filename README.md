# KwizMash

Family party games on every phone. This first prototype is **Tap Quiz**: a host opens a room, guests join with a 4-letter code or QR, each phone shows only that player's answer buttons, then answers lock and scores reveal.

Guests do not need an account. Sign-in is for hosts and the super admin.

## Local run

```bash
cp .env.example .env.local
# put a random AUTH_SECRET in .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

1. Tap **Host Tap Quiz**. The host screen shows a 4-letter code and a QR code.
2. On another browser or phone, open **Join with a code**, or scan the QR, and enter a nickname.
3. Start the round. Phones show the four answer buttons. The question and timer also appear on each phone if there is no shared screen.
4. After five questions, scores show. **Rematch in this room** keeps the same code and players.

Prototype admin:

- Open **Sign in**
- Demo account: `admin@kwizmash.local`
- Then open **Admin**

Google sign-in turns on when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set. Phone sign-in is a stub until an SMS provider is connected.

## Host on Vercel

This app is a Next.js project and deploys to Vercel as one unit.

```bash
npx vercel deploy --temporary
```

That command can create a live URL without logging in. Claim the deployment from the printed claim URL to keep it on Andrew's Vercel account.

For rooms that survive across serverless instances, add Upstash Redis from the Vercel Marketplace and set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. Without Redis, Vercel uses Runtime Cache, which is enough for a short prototype round and weaker than Redis.

Set `AUTH_SECRET` on the Vercel project. Add Google OAuth credentials when you want real Google sign-in. Authorized redirect URI: `https://<your-domain>/api/auth/callback/google`.

## License

GPL-3.0. See [LICENSE](LICENSE).
