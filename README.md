# Sentra

A responsive social analytics dashboard built with React, TypeScript, Vite, an Express API proxy, Lucide icons, and the Sentiment lexicon analyzer.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and add your provider API keys there.
3. Start the frontend and local API server together with `npm run dev`.

## Login and accounts

Create a Firebase project and Web App, then copy `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_APP_ID` from its web configuration into `.env`. In Firebase Authentication → Sign-in method, enable **Email/Password**, **Google**, and **Anonymous** providers. Add `localhost` and your deployed hostname to Firebase's authorized domains. Restart the dev server after changing `.env`.

The login screen supports Google popup sign-in, email/password sign-in, account creation with a display username, and guest access. With Firebase configured, guest access creates an anonymous Firebase account. Without Firebase configuration, guest mode is local to the current browser; Google/email buttons stay disabled. Firebase web-app config is designed to be included in client apps; never put service-account keys or private credentials in `VITE_*` variables. Configure Firebase Authentication providers and Firestore/Storage security rules before storing private user data.

Build with `npm run build`, run lint checks with `npm run lint`, and serve a built app with `npm start` after building.

## Live features

- Overview searches a brand/topic against current YouTube videos and GNews articles. It displays real returned video statistics and a sample-based comment sentiment breakdown; submitted searches refresh every five minutes while open.
- YouTube page previews a video URL and fetches its live metadata and public comments/replies.
- News searches current article coverage by name or topic.
- Product searches use live Google Shopping listings via SerpApi, including prices, sellers, and ratings.
- Movies searches use TMDB movie metadata, posters, release years, and ratings; Memes continues to search YouTube by hashtags, creator names, or URLs.
- Product, Movies, and Memes include quick-search suggestions; results come from their configured providers.

## API keys and data limits

Put secrets only in the ignored server-side `.env` file. Do not send API keys in chat or expose provider keys as `VITE_*` variables; Vite client variables are visible to website visitors. YouTube uses `YOUTUBE_API_KEY` (YouTube Data API v3), News uses `GNEWS_API_KEY`, Product uses `SERPAPI_API_KEY` (SerpApi Google Shopping), and Movies uses `TMDB_API_KEY` (TMDB v3 API key). `TRACKED_BRAND_QUERY` can optionally prefill the Overview search. Restart the API server after changing `.env`.

The Overview sentiment calculation samples up to 100 top-level comments from each of the top three YouTube search results; it is not every mention or an exhaustive historical report. Full comment retrieval on a specific YouTube video is paginated and can use substantial quota. Sentiment is an English lexicon estimate and may misread sarcasm, slang, context, or other languages. News search returns matching current coverage; without publisher share metrics it cannot prove that a story is viral.

Only YouTube and GNews are currently connected. X, TikTok, Reddit, and other social networks each require their own official API access, credentials/OAuth flow, and permitted account data. The dashboard identifies them as unconnected rather than inventing metrics. The sign-in screen gates the dashboard UI; for a public multi-user deployment, also verify Firebase ID tokens and authorize/rate-limit API routes on the server before treating API access as user-protected.

## Public deployment with Render

This project can be deployed as one full-stack service because Express serves the Vite production build and all API routes.

1. Push this project to the GitHub repository `sentra-analytics`.
2. In Render, choose **New + → Blueprint** and select the repository.
3. Render will read `render.yaml` and create the `sentra-analytics` web service.
4. Enter the real API keys as Render secret environment variables. Never commit `.env` or private keys to GitHub.
5. Add the final Render hostname to Firebase Authentication → Settings → Authorized domains.

Required or optional environment variables:

- `YOUTUBE_API_KEY` — YouTube Data API
- `GNEWS_API_KEY` — GNews
- `SERPAPI_API_KEY` — Google Shopping
- `TMDB_API_KEY` — TMDB
- `OPENAI_API_KEY` — optional advanced AI responses
- `OPENAI_MODEL` — optional, defaults to `gpt-4o-mini`
- `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` — Firebase web configuration

The Express server keeps provider secrets off the browser and serves the built React app in production.