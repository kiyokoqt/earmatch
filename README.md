# EarMatch

[Open the public site](https://kiyokoqt.github.io/earmatch/) · [Privacy](https://kiyokoqt.github.io/earmatch/#privacy) · [Design decisions](DECISIONS.md)

A static IEM listening lab. No account, backend, trackers, microphone, API keys or runtime package downloads. Use stereo headphones and begin with low device volume. Digital gain does not establish ear-level SPL.

## Run locally

1. Clone this repository and enter its root. In the Second Brain workspace use `projects/earmatch`.
2. With Python 3 installed, run `python3 -m http.server 8741 --bind 127.0.0.1` (or `npm start`).
3. Open http://127.0.0.1:8741/ in a modern browser. Opening index.html directly will not load modules or data. For camera capture on a phone use the HTTPS site. The file picker also accepts existing photos.

## How to use it

1. **Sound test**. Compare A and B at the same device volume. They replay a loop of synthesized pink noise or a local browser-decodable recording up to 40 MB. Listen to both before voting. Ten randomized comparisons narrow down five gains. A tie favors the middle. Use a consistent listening setup. Loudness and recent choices can bias the result.
2. **Ear scan**. Photograph each ear straight on with a coin at the same depth. Enter the actual coin diameter in millimetres separately for each ear. Tap opposite edges of the coin along a diameter, then left/right and top/bottom edges of the lower concha bowl, then the visible canal centre. Undo incorrect points. Perspective and hand placement affect the result. Canal coordinates are for reference only.
3. **Spatial**. With both scans complete, compare the same direction across subjects. Demos convolve mono noise with real stereo impulse responses. Disable virtual surround while comparing. The closest anatomical record may not localize best.
4. **Match**. Select the IEM worn during testing when available. Unknown uses the catalogue median. Enter a USD budget and optionally expand a model to supply a local price and both shell dimensions. The app groups known affordable models first, unknown prices second and over-budget models last. Compare sound error and fit separately. Unknown shells receive no fit penalty. A pre-test ranking is only a preview.
5. **Tune**. Select an owned model and the test reference. Export the text preset to an Equalizer APO-compatible EQ. Check preamp and start low. The app does not change system audio.
6. **Reviews**. Source links and model-name searches open third-party sites. Only linked, fetched articles have summaries.

All personal state stays in tab memory. Per-ear deletion discards the app copy and marks. Privacy → Clear session resets all inputs. Reloading loses the session. Camera originals and downloaded exports remain on your own device. The host can see public asset requests and IP addresses. The app fetches all subject impulse files together on the spatial screen.

## Tests

Use Node 22 or newer. Run `npm test` for numerical, ranking, dataset and export checks. For the end-to-end check, start the local server above and in a second terminal run:

    npm ci
    npx playwright install chromium
    npm run test:browser

Set CHROME to a local Chromium executable if needed. Set URL to a deployed URL ending in a slash to test that site. The test uses a generated page screenshot as the landmark fixture, never a personal photograph. It checks narrow and desktop layouts, audio controls, all comparisons, budget sorting, EQ download, ear marks, all three subjects and directions, deletion, privacy and same-origin GET-only requests. It cannot assess perceived sound or physical fit.

## Data and licences

- [Paul Wasabii measurements](https://github.com/paulwasabii/measurements/tree/81a4e09dc910684d595b9aeffa1f6b2409a4d8d2) · [GPL-3.0](data/GPL.txt). The modified frequency table in [data/iems.json](data/iems.json) retains that licence. 16 models with both L/R files. Each db array contains dB relative to 1 kHz at 80, 300, 2000, 4000 and 8000 Hz. Interpolate on log frequency, normalize each channel, then average dB. Fit and insertion especially affect treble.
- [CIPIC HRTF database release 1.1](https://github.com/amini-allight/cipic-hrtf-database/tree/7664a1a4fa1ab6b3e14502d1c28fa43a653e5a7f) · Copyright (c) 2001 The Regents of the University of California. All Rights Reserved. [Permission and notice](data/CIPIC.txt). Use permitted for any purpose with notice. 35 complete human records. Dimensions are left width/height then right width/height in mm. WAVs contain concatenated stereo HRIRs, not songs. Each segment is 200 frames at 44.1 kHz.
- Headphones.com review prices and original paraphrases refer to [7Hz Timeless](https://headphones.com/blogs/reviews/7hz-timeless-review-uncovering-a-real-hidden-gem), [Moondrop Aria](https://headphones.com/blogs/reviews/moondrop-aria-2021-review-masterclass-in-accessibility) and [Moondrop Chu](https://headphones.com/blogs/reviews/moondrop-chu-review). Historical figures only. No licensed article text, product photos or scraped feeds are bundled.

Edit data/iems.json directly. Preserve file stems for imported names. Use null for unknown usd and shellMm. Shell dimensions require verified [width, height] in mm. Record any new measurement licence, source, changes and attribution here before publishing. Keep review and source together and use trusted HTTPS URLs. Update catalogue tests when intentionally changing counts.

Optional regeneration requires curl, Python, NumPy and SciPy. In a virtual environment install scipy and run `python tools/import.py iem` to create data/import.json. Merge measured values into the curated file manually. `python tools/import.py cipic` regenerates subject data and WAVs from pinned sources. Neither importer runs on the website.

## Publish for free

Use a repository containing only EarMatch. Do not upload the surrounding workspace. Run `sh tools/build.sh` to copy site assets into _site. Keep that directory reserved for build output.

### GitHub Pages

1. Fork the public repository or push this project alone to a public GitHub repository on main.
2. Open Settings → Pages → Build and deployment. Choose GitHub Actions.
3. Enable Actions for the repository. In Actions select EarMatch Pages → Run workflow → main. Later pushes to main run automatically.
4. Wait for the deployment job to succeed. Open the environment URL shown by GitHub. Relative paths support project subdirectories. Update the README links for your fork.

### Netlify or Vercel

1. Sign in to the host and choose Add new project → Import an existing Git repository.
2. Select the EarMatch repository, branch main, root directory at the repository root. Pick the static or Other preset.
3. Confirm the build command is `sh tools/build.sh` and the publish/output directory is `_site`. The provided netlify.toml and vercel.json set these defaults. Leave environment variables empty.
4. Deploy, open the assigned HTTPS address and test the photo picker and audio on a phone. For manual Netlify deployment you can also drop the built _site folder into Netlify Drop.
