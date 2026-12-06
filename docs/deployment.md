# Production deployment

Live app: https://little-secret-gifts.netlify.app

Netlify project: https://app.netlify.com/projects/little-secret-gifts

Project ID: `ab692946-239d-4a0f-a2af-c95e356727b1`

Initial production deploy: `6b1550d7324aa23e78ac389c`, published 6 December 2026.

The public build excludes local example gifts and the illustrated/3D comparison control. The original illustrated character remains the automatic loading/WebGL fallback.

The backend is Netlify Server (Node 24), routed to `/api/*`, using Netlify Blobs for immutable gift documents. Production is public, with no site password or team-login requirement. Gift reveals require a correct answer and a per-gift token.

Deploy command:

`npx netlify deploy --prod --context production --site ab692946-239d-4a0f-a2af-c95e356727b1`

The CLI is signed in through Netlify's authorization flow. `.netlify/` remains ignored; never commit CLI credentials or generated local state.

Validation: production build, seven automated tests, and live smoke checks covering gift creation, private greetings, incorrect and normalized correct answers, protected reveals, share URLs, scripts, styles and artwork. Live Meshy model and animation assets were also compared against local files. Browser visual checks were completed locally before deployment; the in-app browser timed out when opening the public deployment.
