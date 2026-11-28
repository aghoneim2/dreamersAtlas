# The Dreamer’s Atlas — Volume I

**The Year We Found Each Other** · November 29, 2025–November 29, 2026

This is a **static GitHub Pages website**. There is no password screen, encryption, JavaScript framework, backend, CDN, analytics, API, or third-party runtime service.

## Contents
- `index.html` — entry page and chapter navigation.
- `content/story.json` — working, editable manuscript in plain text.
- `assets/scenes/` — illustrated chapter environments.
- `assets/memories/` — the Chapter II aquarium photograph, three Chapter III engagement photographs, and the original multilingual love-message screenshot. Images are optimized as WebP and stripped of original EXIF metadata.
- `css/main.css`, `js/main.js` — design and interaction.
- `.nojekyll` — disables unneeded Jekyll processing.

**The approved final handwritten letter is intentionally NOT included.** It will be given to her separately at the final page.

## Local testing
From this folder: `python3 -m http.server 8000` and open `http://localhost:8000`. A simple local server is required because browsers block JSON fetches from `file://` URLs.

## GitHub Pages deployment
1. Upload the *contents of this folder* to the root of a GitHub repository.
2. In repository Settings → Pages, choose Deploy from branch, `main`, and `/ (root)`.
3. Visit the published project URL. The website uses relative paths, so it works under a repository path.
4. Test on the intended phone, including the chapter map, enlarged photos, and the physical letter handoff.

## Important privacy note
GitHub Pages is publicly accessible. Anyone who obtains the URL may view or download the manuscript and personal images; an unshared link is not an access control. This matches the owner's chosen deployment model. Do not upload images or information that should never be public.

## Editing media and chapters
In `content/story.json`, chapter objects optionally include a `media` array. Each `after` index specifies the zero-based paragraph index after which the memory should appear. `src`, `alt`, `caption`, and `kind` describe the image. `kind` can be `photo` or `message`. Photos are clickable and open full-size without a separate service.

Current integrated media:
- Chapter II: one aquarium portrait (after the aquarium discovery).
- Chapter III: bouquet after the flower paragraph; rings after the ring passage; cake after the celebration; original multilingual love-message screenshot near the chapter's conclusion.
- Chapter IV: five approved candid photographs, each paired with its own observation.
- Prologue: the approved custom illustration is integrated at the top of the chapter, beneath its title. It is displayed at its full 4:3 aspect ratio without cropping, and can be enlarged by tapping. Asset: `assets/scenes/prologue-texting.webp`.

The current chapters remain editorial working drafts; the physical letter is the approved version and intentionally excluded from the published files.


## Approved Chapter IV media (2026-11-28)
Chapter IV, “All the Things I Notice,” has been approved by the author and is rendered
as five individual photo-and-prose observations rather than a gallery. The photo order is
orange-lit portrait, waterfront, art table, wooden stairs, and craft table. The five
photos are bundled locally under `assets/memories/notice-*.webp`. Tap to enlarge any
photo. No encryption, logins, third-party dependencies, videos, or voice notes.

The separate handwritten promise letter is **not** in the website files.

## Approved Prologue illustration (2026-11-28)
The Prologue now includes the original approved painterly illustration of the two protagonists texting in different rooms, connected by the golden thread. Placement: directly below the Prologue chapter heading and before the opening paragraph. It is contained rather than cropped on mobile and desktop, with optional tap-to-enlarge. The other chapter illustrations and all personal media are unchanged.
