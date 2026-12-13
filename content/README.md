# Course content

This folder is the source of truth for what's on sale and what's inside it.
Nothing here ships to the browser. `npm run sync-content` pushes it to Supabase,
where paid lessons are only readable by members who own the file.

## Add a product
Add an entry to `catalog.json`. `status`: `draft` (hidden), `soon` (shows in Dropping soon,
set a real `release_at`), `live` (on sale), `retired` (owners keep access, no new sales).

## Add lessons
One markdown file per lesson in `lessons/<product id>/`. File name = `NN-<lesson id>.md`
(`NN` sets the order). Front matter:

| key        | what it does                                                |
|------------|-------------------------------------------------------------|
| title      | Lesson title (public, shown on the locked list too)        |
| summary    | One line under the title (public)                          |
| module     | Module id from catalog.json (optional)                     |
| duration   | Minutes (public)                                           |
| preview    | `true` = free taster anyone signed in can watch            |
| video      | Vimeo, YouTube, Mux, Bunny or an .mp4 URL                  |
| downloads  | `Label | url`, separate several with ` ;; `                 |

Everything below the front matter is the lesson body (private).

## Push it
```
SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run sync-content
```
Safe to run as often as you like. It updates in place and never deletes member progress.
