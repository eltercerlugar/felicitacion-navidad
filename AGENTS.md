# AGENTS.md

Interactive Christmas greeting. Spanish project: README, idea.md and UI copy are in Spanish.

## What it is
Mobile web card opened from a shared URL on a smartphone:
- Same URL for everyone; the recipient name comes from a URL query parameter.
- Reacts to phone sensors: microphone (blowing) and motion/orientation (movement).
- One full-screen scene, no scrolling: a giant CSS-drawn tree fills the card,
  with snow and a starry night. Tilting the phone reveals two surprises from the
  edges: Papá Noel on the left and the Catedral de León (inline SVG) on the right.
  No personal photos or names baked into the site.
`idea.md` is the spec; `README.md` documents the URL format and publishing.

## Stack
- Vanilla HTML/CSS/JS in `index.html`, `styles.css`, `script.js`:
  no build step, no package manager, no frameworks.
- Do not add npm, bundlers, or frameworks unless the user asks.
- Artwork is CSS shapes and gradients plus inline SVG (the cathedral); no image
  files, CDNs, or external fonts.
- Hosted with GitHub Pages via `.github/workflows/pages.yml` (build type `workflow`)
  over HTTPS; the repo is public. Do not switch back to the legacy branch builder:
  it got stuck ("Deployment failed, try again later").
- Preview with `python -m http.server`. Microphone and motion APIs need a secure
  context: `localhost` or HTTPS. A phone hitting a LAN `http://IP` URL is not a
  secure context, so test sensors on the Pages URL or via an HTTPS tunnel.

## Constraints that are easy to break
- Fit the whole card in the phone viewport (`100dvh`, `overflow: hidden`); the
  design is portrait-first with a best-effort landscape layout.
- Sensor APIs are permission-gated and not universal: iOS needs a user-gesture
  request for motion, mic needs `getUserMedia`. Degrade gracefully when denied
  or unsupported (pointer drag is the fallback for looking around).
- Blow detection must stay strict (current low-band level `> 0.5`): ambient room
  noise used to trigger the snow gust all the time. The `#hint` pill invites the
  user to blow and hides after the first gust; do not silence it permanently.
- Parallax uses `data-depth` plus generous screen margins. Do not raise the tree's
  depth (currently `0.4`) or the `34`/`23` px factors without checking the giant
  tree does not clip at maximum tilt.
- The edge reveals are driven by smoothed `tilt.x`: deadzone `0.12`, fully out at
  `0.62`, mapped with smoothstep. Papá Noel opens on the left, the cathedral on the
  right. Keep them above the tree and below the snow/greeting; pointer drag is the
  desktop/no-motion fallback.
- Personalization is `?nombre=`, defaulting to `familia` when absent/empty;
  render it with `textContent`, never HTML. Keep the URL decode and the 32-char cap.
- Privacy: never commit family photos or real names; everything is client-side,
  no tracking, no server.
- Do not break the "one screen, no scroll" rule or the shared-URL important name.

## Testing
No automated tests, lint, or typecheck exist. Verify layout in mobile DevTools
emulation (portrait and landscape); verify sensors on a real phone. GitHub Pages
may serve cached files after deploy: hard-refresh when testing.
