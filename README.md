# Hifz Reader

A quiet Quran reader for memorisation (hifz). You read or recite from it and tap the words you
got wrong. Those marks stay with you: every later read shows your weak spots, words you keep
getting wrong show more strongly, and the history screens help you review.

Everything runs in the browser. There are no accounts and no server: your marks live in this
browser's storage (IndexedDB) on this device. The app is a static site and can be installed as a
PWA on a phone or laptop.

## Features

- **Mushaf layout**: the 604-page Madani mushaf with the exact line breaks, drawn with the King
  Fahd Complex QPC page fonts (the same fonts Quran.com uses). The page fits the screen height on
  a laptop.
- **Verse-by-verse layout** with the Saheeh International English translation and optional
  word-by-word meanings.
- **Three scripts**: Uthmani (QPC V2), Uthmani with tajweed colours (QPC V4), and IndoPak
  Nastaleeq. Arabic text never falls back to a system font.
- **Recitation sessions**: tap "Start recitation", optionally for a surah, juz or page range.
  During a session every tap on a word adds a mark (tap twice for a word you missed twice), with
  an Undo toast. Long-press or shift-click a word, then tap another word, to mark a run of
  words. Open the session bar to see this session's marks and remove one at a time. Ending a
  session shows a summary; a session with nothing recorded can be discarded.
- **Outside a session**, tapping a word shows its meaning and a "Mark mistake" button; tapping
  a verse number opens the verse with its translation.
- **Past mistakes on the page**: words are tinted by how often and how recently you missed
  them. Choose Full, Subtle or Off (Off is for testing yourself on a clean page).
- **Mistakes**: every word you have missed, grouped by surah, sortable and filterable
  (recurring, last 7 days, by surah or juz). Each row jumps to the word.
- **Sessions**: history of recitations with their marks. A live session can be continued from
  any screen; a finished one can be recited again with the same range.
- **Progress**: a calendar of the days you recited, streaks and totals, and a map of the whole
  Quran (pages, juz or surahs) coloured by mistakes.
- **Jump palette** (Ctrl/Cmd+K or the search button): go to a page, surah, juz or verse
  (`2:255`, `p50`, `yaseen`, `amma`).
- **Backup**: export all sessions and marks as a JSON file and import it on another device
  (imports merge; nothing is overwritten).
- Light and dark themes, keyboard use on desktop (Tab to a word, Enter to tap it), offline use
  after the first visit.

## Run it

Needs Node 22 and npm 10.

```bash
npm install
npm run dev          # development server on http://localhost:3000
npm run build        # static export into out/
npm run preview      # serve out/ on http://localhost:4173
```

Checks:

```bash
npm run typecheck
npm run lint
npm test             # unit tests (Vitest) for src/lib
npm run smoke -- --base http://localhost:4173 --matrix --seed   # browser smoke run (needs Playwright)
```

### Quran data and fonts

The Quran text, page layout and translation are committed under `public/data/`, and the fonts
under `public/fonts/`, so a normal build needs no network. To regenerate them:

```bash
npm run data:fetch      # downloads from the Quran.com API v4 into public/data (cached in .cache/api)
npm run data:validate   # checks pages, verses, word counts and layout against expectations
npm run fonts:fetch     # downloads the fonts from the Quran Foundation font CDN into public/fonts
```

## Deploy to Vercel

The app is a Next.js static export (`output: 'export'`), so any static host works.

1. Import the repository in Vercel. The Next.js preset is detected; the build command is
   `npm run build` and the output is `out/`.
2. Deploy. No environment variables are needed.

The full export is about 163 MB, almost all of it the 1,208 per-page mushaf fonts
(QPC V2 about 95 MB, tajweed V4 about 50 MB). If Vercel or another host rejects that size, load
the page fonts from the Quran Foundation CDN instead by setting this environment variable for
the build:

```
NEXT_PUBLIC_FONT_BASE=https://verses.quran.foundation/fonts/quran/hafs
```

With it set, `npm run build` leaves the page fonts out of `out/` (about 20 MB remains) and the
browser fetches each page's font from the CDN the first time that page is opened; the service
worker then keeps it for offline use. The small text fonts (Uthmanic Hafs, IndoPak, surah
names) stay self-hosted either way.

## Keep your data safe

Your sessions and marks exist only in this browser on this device. Clearing site data, using a
private window, or the browser freeing space can remove them.

- **Export a backup regularly**: Settings (the "Aa" button) → Backup → Export backup. Keep the
  JSON file somewhere safe (cloud drive, email to yourself). Import it on the same or another
  device to restore; imports merge with what is there.
- **Install the app** (Add to Home Screen on a phone, Install in the browser menu on a laptop).
  Installed apps are much less likely to have their storage cleared. On iPhone and iPad this
  matters most: Safari can clear storage for sites that have not been opened for a while unless
  they are added to the Home Screen.
- The app asks the browser to keep its storage permanently. Settings → Backup shows whether the
  browser agreed.
- Use one browser for your recitations. Marks do not sync between browsers or devices; move
  them with export and import.

## Credits and sources

- **Quran text, page layout and word data**: the [Quran.com](https://quran.com) API v4,
  provided by the [Quran Foundation](https://quran.foundation). The Uthmani text and the Madani
  page layout are those of the King Fahd Glorious Quran Printing Complex (Madinah).
- **Translation**: Saheeh International, English, via the Quran.com API.
- **Word-by-word meanings**: the Quran.com API word translations.
- **Fonts**: the King Fahd Glorious Quran Printing Complex (KFGQPC) QPC fonts: the per-page
  QPC V2 Uthmani fonts, the QPC V4 tajweed colour fonts, and the Uthmanic Hafs text font, along
  with the IndoPak Nastaleeq and surah-name fonts, all as distributed by Quran.com / the Quran
  Foundation (`verses.quran.foundation`).

The Quran text is shown exactly as provided by these sources. If you notice an error, please
report it to the source as well as here.
