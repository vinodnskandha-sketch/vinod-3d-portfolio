# Vinod N Nagabhushana — Interactive 3D Design Studio Portfolio

Interactive WebGL / Three.js portfolio showcasing 8+ years of Enterprise UX Design, ADA/WCAG AA Accessibility Leadership, 100+ Knowledge Enablement Systems, Agentic AI-Assisted Experience Design, and 3D Industrial CAD Craft.

## Key Features
- **Interactive 3D Creative Studio Home Page (`js/scene3d.js`)**: Switch live between **UX Systems**, **Agentic AI**, **3D CAD Lab**, and **Spatial Field** modes with OrbitControls, real-time layer/CAD Explode slider, 4 studio shader finishes, wireframe overlay, and cursor-reactive lighting.
- **Latest Accomplishments First (`#impact`, `#timeline`)**: Highlights current STGI Technologies leadership (AI Design Ops, 100+ Enablement Assets, WCAG AA compliance across LOS/SBA/LC/DLAP), followed by ADP, Temenos, Acharya School of Design, and IIITDM Jabalpur / Mechanical Engineering foundations.
- **Interactive 3D CAD & Product Lab (`js/cadViewer.js`)**: Rotatable procedural 3D models paired with KeyShot industrial renders and GrabCAD portfolio links.
- **Live WCAG AA Contrast & Token Inspector (`#accessibility-lab`)**: Real-time WCAG 2.1 contrast ratio calculator and enterprise UI preview.
- **Visitor Journey & Post-Analysis Telemetry (`js/analytics.js`, unlisted `analytics.html`)**: Silently logs session journey paths, section scroll funnel, 3D mode usage, and case study opens for post-analysis on the dedicated unlisted self-access page (`/analytics.html`, `noindex`), with JSON/CSV export plus 1-line pluggable **Google Analytics 4** and **GoatCounter** support in `data/portfolio.js` (`ANALYTICS_CONFIG`) for global cross-visitor tracking on GitHub Pages.

## Enabling Global Cloud Analytics (GA4 / GoatCounter)
Open `data/portfolio.js` and add either ID inside `ANALYTICS_CONFIG`:
```js
export const ANALYTICS_CONFIG = {
  ga4MeasurementId: "G-XXXXXXXXXX", // Google Analytics 4
  goatcounterCode: "vinodnskandha"  // Free cookie-less analytics at goatcounter.com
};
```

## Local Preview
No Node build step required — pure ES Modules + self-contained Three.js vendor files:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.
