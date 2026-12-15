# Alli on Ice

Three 30-minute practices for iPhone, built with HTML, CSS and native JavaScript modules. No production dependencies, build, accounts, telemetry or server-side data storage.

## Local development and tests

From the repository root, run `bash stage.sh` then `python3 -m http.server 8000 --bind 127.0.0.1 --directory _site`. Visit http://127.0.0.1:8000/ and stage again after edits. Use localhost or HTTPS for service workers. Use a fresh browser profile when developing to avoid cached versions. Never serve a directory containing private files.

Tests require Node 22.12+ or 24, Python 3, Chromium on PATH, FFmpeg and Python Playwright. Install the latter with `python3 -m pip install playwright` in a virtual environment.

```sh
bash stage.sh
node tests/day.mjs
python3 tests/browser.py
# Optional when supported
python3 -m playwright install webkit
WEBKIT=1 python3 tests/browser.py
```

The browser suite uses a disposable copy under /alli-on-ice/, generates synthetic media and stages a mock update. Screenshots go to /tmp. Update test expectations when intentionally changing IDs, versions, program structure or assets.

## Architecture and editing

index.html and styles.css define the screen and native dialog. app.js coordinates rendering, session navigation, daily changes, settings and offline readiness. storage.js handles the day, storage and completion reducer. media.js owns playback, object URL lifetime and illustrations.

Edit training.json as trusted public content. It is rendered as HTML, so never substitute untrusted input. Keep the program id and increment its numeric version for revisions. Each session has a stable id, label, title, goal and ordered activities. Each activity has a unique id, exerciseId, minutes and optional description override. Keep three sessions of 30 minutes each. Preserve IDs on reordering. Never reuse an ID for a different skill.

Add an exercises entry keyed by a permanent slug. Provide name, fi, description, target, cues array, mistake, readiness, illustration key from media.js or null, and media path or null. Reference the key from one or more activities. Practice time belongs to the activity. Both crossover sessions share one instructional clip. Current Finnish wording uses the supplied labels and descriptive translations. Independent checks with the [Finnish Figure Skating Association](https://www.stll.fi/) and [Learn to Skate USA](https://www.learntoskateusa.com/) remain pending due to blocked access. Have a qualified coach review technique and readiness before independent practice.

For public footage verify rights and update [the inventory](media/ATTRIBUTION.md). Prefer short silent H.264 MP4 clips. Explicitly allow only the approved file in .gitignore and stage.sh, create its destination directory and set media to the relative path. Keep optional files outside the required shell. Bump assets.js version on every release. No external runtime URLs.

## Private demonstrations

AirDrop a clip, save it in Files, then open the installed app. Choose Settings → Manage demonstrations → exercise → Choose File. Preview a playable MP4 or GIF up to 25 MB and tap Save preview. Remove to restore the default. Keep originals separately. Use H.264 if decoding fails. GIF playback can be hidden. The app fetches no private URL and never sends clips. Browser storage is origin-scoped, not encrypted by the app. Other scripts on the same Pages origin must be trusted. Safari and installed apps may have separate stores. Clearing site data, uninstalling or iOS eviction can lose progress and clips.

## State and updates

LocalStorage key alli:daily:v1 contains schema 1, session ID, day (local YYYY-MM-DD) and done (activity IDs). Before 02:00 the previous calendar date applies. Startup, focus, visibility, pageshow, interactions and a ten-second foreground check clear only done on day change. Manual reset also leaves preferences and clips intact. No history is kept.

IndexedDB alli-media v1 stores instructional Blobs in instructions by exercise ID. For schema changes copy validated state to a new versioned key and retain the original until verified. Increment the database version and migrate in onupgradeneeded without removing compatible clips.

assets.js lists the shell for the module service worker. Increment its numeric dotted version for any file or data change. Installation fills a new cache with fresh responses before activation. A waiting worker offers Reload or activates after old clients close. Activation removes only prior Alli version caches. Close other open copies before switching. Navigation can fall back to the cached start page. The app verifies the shell and caches optional full clips separately, accepting HTTP 200 only. Playback uses full Blobs and local object URLs, leaving byte seeking to the browser. Raw Range requests bypass the worker. Illustrations are part of media.js and missing clips need no download.

If offline setup fails, reconnect, check free space, use Settings → Retry offline preparation and reopen. Check HTTPS, manifest, scope, public file paths and network responses if installation fails. Wait for readiness inside the installed app. Persistent storage is requested where available but cannot guarantee retention. Test in airplane mode before going to the rink.

## Deployment after approval

1. Run the tests and inspect the staged files in a clean checkout.
2. Run `git push -u origin feature/training-app`. Open a pull request from feature/training-app to main and review the public files.
3. In repository Settings → Pages select GitHub Actions. Merge the approved pull request into main.
4. Watch Actions → Deploy to GitHub Pages. The workflow stages an explicit list into _site and deploys that directory. Check [the existing URL](https://weldontgreen.github.io/alli-on-ice/) and accept the update when convenient.

## Physical iPhone 12 acceptance

- Open the Pages URL in Safari, tap Share → Add to Home Screen, enable Open as Web App if offered and launch the icon. Check the icon, safe areas, portrait and landscape.
- Wait for readiness. Check and uncheck items across all sessions, swipe away from screen edges, scroll vertically, test VoiceOver and larger text. Open and dismiss details without changing progress.
- Import an AirDropped GIF then an H.264 MP4. Check inline playback, seek, mute, half speed and both crossover activities.
- Enable airplane mode, force quit and relaunch. Check diagrams, clips and checkmarks. Test both reset options and cancellation. Verify the clip survives, then restore the default.
- Suspend across 02:00 local time. Verify all sessions clear on return and the selection persists. Reconnect and verify an update preserves today's checks and media.

## Possible future extensions

At change(state,event), a future IndexedDB events store could append completion and reversal records with timestamps, training day, program ID/version, session, activity, exercise and minutes. Archive program versions separately to reconstruct totals and full-session completion. Daily resets would only clear the working checklist. Provide separate authorised export and deletion operations for history.

A separate recordings store could reuse the file picker, camera capture, Blob validation and playback helpers. Give each attempt its own ID, time, program version, exercise, activity and session, indexed by exercise for multiple attempts. Keep instructions independent. Assessments could reference recording IDs and use versioned cues, mistakes and readiness for context. Keep recordings private by default. Any external review would require explicit informed parental authorisation per submission, a secure authenticated backend, server-held credentials, limited retention and deletion controls. Public client code cannot protect secrets. Report uncertainty and defer to a qualified coach. No history, capture or assessment service is implemented.
