# The Life I Saved

[Open the map](https://life-i-saved-gpt.godlike-o9999.workers.dev) · [Try the sample](https://life-i-saved-gpt.godlike-o9999.workers.dev) · [Phone screenshots](shots/)

Turn your Instagram saves into an illustrated archipelago. Tap a village to revisit a recipe, give a mystery save a home, or mark something you actually did. Take home one 1200 × 1500 PNG.

<img src="shots/landing.png" width="260" alt="Blue water and five illustrated islands on the import screen"> <img src="shots/poster.png" width="450" alt="Sample print showing a mountain range, village, cottage, beach and windmill, with counts">

## Make a map

Choose **Explore a sample** for a synthetic 168-save export. To use your own, go to Instagram’s Accounts Center, then **Your information and permissions → Export your information → Create export**. Select Instagram, export to device, select only **Saved**, choose all dates and request JSON or HTML. Menu names can vary. Return with the ZIP or select the extracted `saved_posts.json` or `saved_posts.html`. You can select several parts together.

- The browser deduplicates links by post code. **Map details** lets you isolate explicit reel links when a file also includes posts. Some reels may have ordinary post links.
- A small English vocabulary votes on travel, cooking, home, movement and making. The reader uses exported text, tags and, for some older JSON files, names in `saved_collections.json`. Missing or tied matches stay uncharted. New export layouts, languages and ambiguous words can give incomplete or wrong results.
- With no topics, dated saves form chronological groups. Tap one save to correct it or label the uncharted saves from the same account. Only your own choices count as **Still want** or **Did it**. A save alone says nothing certain about intent.
- Island size responds to the count within a layout. The coastlines depend on the import. The route is decorative. The print can include recurring themes from a fixed vocabulary. Check the preview before sharing.
- The reader accepts up to 250 MiB of files, 32 MiB of selected data and 50,000 unique saves. For a large archive, extract the Saved folder first. Unsupported or encrypted ZIPs may need extracting.

## Data and privacy

A web worker reads files in the tab. ZIP processing selects saved-post and collection files by name. HTML is parsed as data. No Instagram login, scraping, remote AI, third-party analytics, external fonts, post previews or media retrieval. A post opens on Instagram only if you follow its link. No export, account, caption, map or edit is sent to the server by the importer.

Reload the page or use **Menu → Delete my data** to discard the map and local edits. The app does not put these in cookies, local storage or a server database. Deleting the map leaves original files, downloaded pictures, copies shared elsewhere, aggregate counts and submitted feedback intact. Browser caching and the device share sheet are controlled by the browser and OS.

The hosted site sends fixed event names to a same-origin Cloudflare Worker. [Public totals](https://life-i-saved-gpt.godlike-o9999.workers.dev/stats) count page loads, sample maps, successful imports, failed imports, download clicks and successful share API handoffs. These include repeats and tests. They cannot identify unique visitors, confirm a file was kept or prove a post was published. Blocked calls and quota exhaustion can cause undercounts. Anyone can generate events.

Feedback is optional. The private database stores the typed message, timestamp and a random per-message ID for retries until the operator removes it. Keep private information out of feedback. Cloudflare processes normal network metadata such as IP addresses. The application does not save IP addresses. There is no public feedback reader.

## Run locally

Use Node.js 22.12+ or a recent LTS release and npm.

```sh
git clone https://github.com/zzzejia/life-i-saved-gpt.git
cd life-i-saved-gpt
npm ci
npm test
npm run dev
```

Open the printed localhost URL. This runs the map and picture generator. The API needs the Worker below. On a static-only copy totals are unavailable and feedback shows a delivery error. Neither blocks the map.

## Host a copy

For a static copy, run `npm run build` and serve `dist/` at the root of an HTTPS site. For the full app use Cloudflare Workers with static assets and D1, Cloudflare’s SQL database.

1. Run `npx wrangler login` with a free Cloudflare account and `npx wrangler d1 create your-map-name`. Use your own unique name here and below.
2. Copy `wrangler.example.jsonc` to `wrangler.jsonc`. Replace both names and the database ID with your values. Keep the binding `DB`. The local config is ignored by Git.
3. For local API testing run the commands below. The local database is separate from production.

```sh
npm run build
npx wrangler d1 execute your-map-name --local --file schema.sql
npx wrangler dev
```

4. Initialize production and publish.

```sh
npx wrangler d1 execute your-map-name --remote --file schema.sql
npm run deploy
```

Open `/stats` on your phone. Read feedback in Cloudflare’s D1 Studio, table `feedback`, or from your authenticated terminal.

```sh
npx wrangler d1 execute your-map-name --remote --command="SELECT sent,message FROM feedback ORDER BY sent DESC LIMIT 50"
```

The free account has [Worker request limits](https://developers.cloudflare.com/workers/platform/limits/) and [D1 quotas](https://developers.cloudflare.com/d1/platform/pricing/). The static files are served independently. This small public endpoint has no spam filter. Check quotas if traffic grows.

## Tests and artwork

`npm test` runs synthetic parser and grouping tests. With Chrome installed, run `npm run preview` after a build, then `node tests/controls.mjs` in another terminal. This checks desktop controls, reduced motion, share API stubs and a 2,000-save drop. For the full phone flow run `node tests/phone.mjs http://localhost:8787` against the local Worker. Set `SEND_TEST=yes` to exercise actual feedback delivery. These browser tests overwrite synthetic images in `shots/` and the phone test adds events on the selected server.

The original artwork is drawn in [atlas.js](src/atlas.js) with Canvas paths, shared by the app and print. [MIT](LICENSE) for project code and illustrations. Fraunces and DM Sans use the SIL Open Font License. [Third-party notices](public/THIRD-PARTY.txt) · [Contributing](CONTRIBUTING.md). Independent project, unaffiliated with Instagram or Meta.
