# What was fixed

1. **RSVPs, guest messages, and blessings are no longer trapped in each
   guest's browser.** They moved from `localStorage` to real API routes
   (`src/app/api/rsvp`, `.../messages`, `.../blessings`) backed by
   `src/lib/store.js`. Every visitor now reads/writes the same shared data.
   - `store.js` currently persists to a local JSON file (`.data/db.json`).
     That's fine for local dev or an always-on server, but **most
     serverless hosts (e.g. Vercel) have an ephemeral/read-only
     filesystem** - writes can vanish between requests. Before deploying
     serverless, swap the functions in `store.js` for Vercel KV, Supabase,
     or a Google Sheets webhook. Every route calls this module through
     plain async functions, so that's the only file you need to touch.

2. **Admin panel now requires a password.** Set `ADMIN_PASSWORD` (and
   `ADMIN_SESSION_SECRET`) in your environment - see `.env.example`. The
   RSVP list, export, and delete/clear actions are rejected server-side
   without a valid session. See `src/lib/adminAuth.js`.

3. **Watercolor flowers no longer reshape every second.** Their random
   petal/leaf geometry is now memoized (`useMemo`) instead of being
   recalculated on every render - previously the once-per-second countdown
   tick forced a full re-render of the page, which silently redrew every
   flower with new random points. `src/components/watercolor.js`.

4. **Added `tailwind.config.js` and `postcss.config.js`.** All the custom
   design tokens used throughout the components (`wedding-navy`,
   `wedding-blue-light`, `rounded-invitation`, `shadow-invitation`,
   `max-w-invitation`, the `font-serif`/`font-script`/`font-sans` families,
   etc.) are now actually defined, so Tailwind can generate the classes the
   components rely on.

5. **CSV export is now properly escaped** (`src/lib/csv.js`) - a comma,
   quote, or line break in a guest's message can no longer corrupt the
   exported file or shift columns.

6. **Countdown timezone fixed.** The target date now carries an explicit
   `+05:00` (Pakistan Standard Time) offset, so the countdown shows the
   same real time to every guest regardless of their own timezone.

7. **Guest count is validated for real** - both client-side (react-hook-form
   `min`/`max`) and, authoritatively, server-side in the `/api/rsvp` route.
   The old code only had an unenforced HTML `max` attribute.

8. **Removed dead code** - `WatercolorSmallFlower` had a `generatePetal`
   helper that was defined but never called; the actual petals were
   recomputed inline. Consolidated into one path.

9. **`translations` object moved to module scope** (`src/data/weddingData.js`)
   instead of being re-created inside the component on every render.

10. **RTL flash fixed.** `useLanguage` now reads the saved language
    synchronously via a lazy `useState` initializer instead of updating it
    in a `useEffect` after first paint, so Urdu-preferring guests don't see
    a flash of LTR layout.

11. **Accessibility**: icon-only buttons (language toggle, music toggle,
    admin gear) now have `aria-label`s; the scratch-card canvas has a
    `role="img"` + `aria-label` describing its current state.

12. **Scratch-card canvas now handles resize** - it's resized and redrawn
    (debounced) on window resize instead of being sized once on mount and
    left stretched/clipped after a phone rotation or window resize.

13. **Google Maps embed** now uses a query-based embed URL for the actual
    venue address instead of a hand-built place-id hash, so it reliably
    points at Taj Mahal Marquee, Faisalabad. Double-check it in a browser
    before sending invites, and swap in Google's own "Share > Embed a map"
    URL for that exact venue if you have one.

# Running it

```bash
npm install
cp .env.example .env.local   # set ADMIN_PASSWORD and ADMIN_SESSION_SECRET
npm run dev
```

Open the admin panel via the gear icon (top right) or by double-clicking
the "RSVP" heading, and enter the password you set.

# Round 2: new color scheme, spacing fixes, scratch-card bug, cleanup

1. **New color scheme, driven entirely by `tailwind.config.js`.** The old
   blue/navy palette is gone. Colors were sampled from the reference frame
   image (`public/images (8).jpg`) and turned into semantic tokens:
   `wedding-primary` (deep magenta), `wedding-accent` / `wedding-accent-medium`
   (vivid rose pink), `wedding-gold`, `wedding-leaf` (green), and
   `wedding-bg` / `-light` / `-medium` / `-dark` (cream/blush). Every color
   in every component is one of these tokens (used plain or with an opacity
   modifier, e.g. `text-wedding-primary/60`) - **to re-theme the whole site,
   edit only the `colors` block in `tailwind.config.js`.** Old class names
   (`wedding-navy`, `wedding-blue-light`, `wedding-blue-medium`,
   `wedding-green-light`) were renamed throughout to the new names.

2. **Fixed the scratch-card "gets stuck" bug.** Two real causes:
   - Every `resize` event unconditionally cleared and redrew the canvas -
     and mobile browsers fire `resize` constantly (address bar
     showing/hiding while scrolling, keyboard opening), which was wiping
     out in-progress scratching. It now only resizes/redraws when the
     container's width has actually changed.
   - Mouse/touch handling is now done with the Pointer Events API +
     `setPointerCapture`, so a fast drag that leaves the canvas bounds
     mid-stroke keeps registering instead of silently stopping (this could
     happen with the old plain `mousemove`, which doesn't auto-capture).

3. **Fixed inconsistent section spacing.** One section
   (`SCRATCH REVEAL`/date card) was missing its `py-16` class entirely on
   mobile - literally a typo (`className="relative  sm:py-20 px-4"`, note
   the double space where a class used to be). Every section/footer now
   shares one spacing scale (`py-16 sm:py-24 px-4 sm:px-6`), and every
   heading block uses the same `mb-10 sm:mb-12` / divider `mt-4` spacing.

4. **Fixed several dead/broken bits of markup:**
   - `classNam` (missing the final "e") on the "﷽" line meant that text had
     no styling at all - fixed to `className`, now styled in gold.
   - A duplicate, misplaced divider after the hero content (sitting outside
     its centered container) was removed.
   - `text-wedding-watercolor` was used as a class name in three places but
     never defined anywhere (the actual class was `.text-watercolor`) -
     renamed the call sites to match.
   - `font-bolder` and `text-md` aren't real Tailwind utilities and did
     nothing - replaced with `font-bold` / `text-base`.
   - `xs:` (extra-small breakpoint) was used in several places but never
     defined, so it silently never applied - added a real `xs: '380px'`
     breakpoint in `tailwind.config.js`.
   - The footer's small watermark `<img>` pointed at a file
     (`360_F_623721912_....jpg`) that was never part of the project, so it
     always rendered as a broken image icon - replaced with a small inline
     SVG (a two-ring + star flourish), so there's no external file that can
     go missing.
   - The intro "door" was a photo of a blue Mediterranean door, which
     didn't relate to the invitation's theme at all - replaced with a
     gradient + gold arch built from CSS, keeping the exact same
     open/close animation.
   - `layout.js` loaded a Google font (`Allura`) whose CSS variable was
     never referenced anywhere, and applied two CSS classes
     (`watercolor-texture`, `paper-texture`) that were never defined -
     both removed.
   - An unused `WatercolorBranch` import was removed from
     `WeddingInvitation.js` (the component itself is still exported from
     `watercolor.js` in case you want a floral branch flourish somewhere).

5. **Removed unused image files from `public/`** - `dhoki.jpg`,
   `images.jpg`, `images (1).jpg`, `images (7).jpg`, `images (9).jpg`, the
   `d9aae516-...jpg` file, and the old blue door photo were not referenced
   anywhere in the code. Only `images (8).jpg` (the floral frame background)
   is still used.

6. **Responsive pass for smaller/newer phones** (iPhone 17 Pro and similar,
   ~390-430px wide): the missing `xs` breakpoint fix above already covers
   the countdown numbers; section padding now scales consistently at every
   width; nothing in the layout relies on a fixed pixel width that could
   overflow at those sizes.
