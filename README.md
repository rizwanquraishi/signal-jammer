# Signal Jammer

Signal Jammer is a single-page browser game built with HTML5 Canvas, CSS3, and Vanilla JavaScript. Tune a live radar and oscilloscope display to lock onto a hidden carrier signal amidst moving interference waves and noise rings.

## How to Play

1. **Scan the Frequency Spectrum:** Watch the spectrum bar below the scope for the pulsing target peak and adjust the **Frequency** slider (`20.0–120.0 MHz`) until your cyan trace matches the green target wavelength.
2. **Align Phase & Gain:** Use **Fine Phase** (`-180°` to `+180°`) and **Gain** (`40%` to `160%`) until all three concentric radar lock rings turn green.
3. **Engage Signal Lock:** When within the tolerance zone, press and hold `Space` or click **Lock Signal** to drive Lock % to `100%` before the round timer expires.
4. **Progress Through Levels:** Each level increases carrier drift, interference amplitude, and ghost spectrum peaks while tightening lock tolerances. Your best score is saved in `localStorage`.

## Controls

- **Frequency:** `←` / `→` or `A` / `D` (or slider)
- **Fine Phase:** `↑` / `↓` or `W` / `S` (or slider)
- **Gain:** `Q` / `E` (or slider)
- **Fine Precision Modifier:** Hold `Shift` with tuning keys
- **Lock Signal:** `Space` or **Lock Signal** button
- **Mute / Unmute:** `M` or **Sound On / Off** button

## Setup & GitHub Pages

No build tools, frameworks, or backend dependencies are required.

- **Local preview:** Serve the repository root with any static server (for example, `python3 -m http.server 8080`) and open `http://localhost:8080`.
- **GitHub Pages:** Push `index.html`, `style.css`, `script.js`, and `README.md` to your repository and enable **Settings → Pages → Deploy from a branch**.
