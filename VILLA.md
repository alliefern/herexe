# Villa cast studio

The dashboard at `/villa` is a separate entry in the HER.EXE Vite build. It uses the existing backstage admin key. The storefront and member login are independent of the studio.

## Working with characters

- Open a character at `/villa/<id>`. The ID stays the same when a name changes.
- Use **Edit profile** to update the biography, prompts and continuity notes. Press **Save changes** before uploading pictures.
- Upload JPG, PNG or WebP files. Files over 4 MB are converted to smaller JPEG reference copies on the device. Keep full-resolution originals elsewhere. Open a photo to caption it, download it, make it the cover or delete it.
- Use **Private → Export text** for a snapshot of all profile text, photo labels, prompts and story materials. It excludes image bytes. Keep the export private.
- The season map and opening script are read-only drafts. The arrival chips show current profiles for each scheduled day. Editing a profile does not rewrite the dialogue, counts, pairings or exit notes.

## Editing with an AI

**Edit with AI → Copy for AI** gives a text assistant the selected character's text, ID and revision. Add your request, copy the JSON reply into the studio and choose **Review changes**. Compare the old values before saving. A minimal reply looks like this.

```json
{
  "id": "example",
  "revision": 3,
  "changes": { "context": "Keeps a spare pair of sunglasses in the kitchen." }
}
```

For a trusted tool capable of server-side HTTPS requests, generate a one-edit pass on the same screen. It can read all editable text for this person and save without a review. Put the pass in the tool's secret store. Keep all credentials, passes and exports out of Git, URLs and logs.

1. Send `GET /api/villa` with the header `Authorization: Bearer <pass>`.
2. Keep the returned ID and revision. Limit `changes` to requested fields. Keep `age` and `day` as integers.
3. Send `POST /api/villa` with the same header, `Content-Type: application/json` and the edited object.
4. Refresh the studio after the write. The pass expires in 15 minutes or upon the next successful save to that character. A 409 means the saved state changed. Load the current state and reconcile before editing again.

The pass excludes photos, other profiles and the season documents. It cannot create another pass or add a person. An assistant working on application code only needs the GitHub files.

## Deployment and maintenance

- `src/villa/main.jsx` handles navigation and story views. Profile editing, gallery and AI handoff live in `src/villa/profile.jsx`. Shared UI and requests are in `src/villa/ui.jsx`. Styles are scoped to the villa entry.
- `api/villa.js` routes GET and POST to `api/_lib/villa.js`. The API validates the owner session or scoped pass and checks both record revision and storage ETag on writes.
- The production function uses the existing server-only `COLLAB_ADMIN_KEY` and a private Vercel Blob store with `BLOB_READ_WRITE_TOKEN`. The login sets a seven-day, secure, HTTP-only cookie scoped to the API. Unconfigured environments fail closed. Never expose these variables in the public Vite build.
- Application code belongs in Git. The working board and image files live exclusively in private storage at `villa/v1/board.json` and `villa/v1/images/<id>`. Deployments do not initialise or overwrite the board. Use a separate private store and invented data for development.
- A version 1 board has `schema: 1`, a title, a grid prompt, at least one person, and arrays called `opening`, `timeline` and `sources`. Each person has an immutable ID, numeric revision, photos array, and the fields listed in `userFields` on the server. The first photo is the cover. A source is a three-item array of label, summary and URL.
- Run `npm ci` and `npm run build` for the web build. Run `node --experimental-test-module-mocks --test tests/villa.test.mjs` with Node 24.24 or newer for the in-memory API tests. The Vite dev server serves front-end routes. Use a Vercel function environment for authenticated integration tests.
