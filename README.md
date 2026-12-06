# Little Secret

A Christmas gift experience with a plush bunny, one personal question, and a tactile animated reveal. Built with Vite, vanilla JavaScript, Web Audio, Netlify Server, and private Netlify Blobs gift documents.

[Open Little Secret](https://little-secret-gifts.netlify.app)

![Little Secret](docs/screenshots/01-home.png)

## Netlify Unwrapped

Theme: **Gifting**. Featured primitive: **Netlify Server**.

Netlify Server handles gift creation, checks the recipient's answer, and releases the gift contents only after a correct answer. Netlify Blobs persists the gift documents so shared links keep working across visits and server restarts. The entry point is `netlify/server/index.mjs`; the API implementation is `server/api.mjs`.

## Run

Requires Node.js 24 or newer.

```sh
npm install
npm run dev
```

Open http://127.0.0.1:5173. This runs the same gift API handler locally and persists gifts in the gitignored `.data/gifts` folder. Local links work only while that server is running on your computer; deploy to Netlify before sharing with other people.

For the actual Netlify Server and Blobs environment, run `npm run build`, then `npm run netlify:dev`. Netlify Dev serves the built project on http://localhost:8888 and keeps Blobs in its local sandbox. Rebuild after frontend changes. Serving the built assets avoids the early-access Server development router intercepting Vite's module URLs.

## Experience

### Temporary local examples

Run `npm run build:demo`, then `npm run netlify:dev` to preview three samples: a dinner invitation, a fictional bookshop gift card, and a physical present under the tree. Choose **Try three example gifts**. Each has its own question and displayed answer, plus a shortcut to watch the unwrapping. These fixtures make no API requests and create no stored gifts.

The ordinary `npm run build` excludes the example selector and sample gift data. Netlify's configured deployment build uses that ordinary command, so examples are automatically removed before deployment. Never deploy the output of `build:demo` directly.

- Create a personal treat, purchased gift card/code, digital surprise link, or physical gift reveal with collection/delivery instructions.
- Set the sender, recipient, question, answer, and an optional hint.
- Copy/share the unique gift link, then preview the recipient journey.
- Incorrect answers trigger a gentle bunny headshake. Correct answers unlock the surprise.
- Tap the bow or the open button: ribbon releases, lid lifts, the bunny hops, warm light and stars appear, and the invitation is revealed.
- Save a personal invitation as a PNG, copy a gift code, or follow the sender’s HTTPS gift link. Share/copy a thank-you with the system share sheet; the app never sends messages on its own.
- Sound is generated locally with Web Audio after interaction. Mute preference persists. Reduced-motion preferences are respected.

Gift cards must already have been purchased by the sender; the app reveals existing codes/links and does not buy, transfer, or financially redeem gifts. Personal treats and physical presents are fulfilled by the sender. Digital gifts are links, not uploads. There is no account requirement.

## Privacy and persistence

The API exposes only the greeting, question, and optional hint before a correct answer. Answers are salted and hashed with scrypt. The gift payload requires a separate random unlock token tied to that gift. Tokens stay in session storage so a solved gift can be revisited in that browser tab. Gifts are immutable documents, not financial balances or single-use redemption transactions.

Production uses a context-specific Netlify Blobs store through Netlify Server. Previews have separate store names. Gift documents survive server restarts and deploys. API responses use `no-store`; gift routes request no indexing and no referrers. Validation limits payloads and rejects non-HTTPS redemption links. The in-memory attempt limiter is a per-instance abuse guard, not a global security boundary; choose a personal answer and keep the link private.

## Check and deploy

```sh
npm test
npm run build
npx netlify login
npx netlify link
npx netlify deploy --build
```

The Netlify entry is `netlify/server/index.mjs`. Gift links use `/?gift=<random-id>`, so they work directly through the static entry without an SPA catch-all swallowing `/api/*`. `.netlify/` is gitignored. Deployment requires Netlify CLI authentication separately from the connected chat plugin.

## Artwork

Production artwork: `public/art/*.webp`. Original generated PNGs: `art/source/`. The exact prompts and reference description are recorded in `docs/art-direction.md`. Artwork was generated with the built-in image generation tool, then lossily encoded to WebP with alpha preserved; no character redraws or placeholder geometry are used. Regenerate optimized files with `node scripts/prepare-art.mjs`.

The bunny is a textured, skinned Meshy model rendered with Three.js, with idle, sad and joyful animations plus expression work. The illustrated bunny is the automatic fallback when the model or WebGL cannot load. The room and parcel use layered illustrated animation; text, forms, gift contents, buttons and the invitation are interactive HTML. Fonts are self-hosted in the build. See `docs/meshy-bunny.md` for model and animation details.

The optimized model and animation clips needed to run the app are included in `public/models/`. Large original Meshy exports, generation responses and the local video-editing workspace are excluded from the repository. Asset-rebuild scripts require those original source exports; running and building the app does not.
