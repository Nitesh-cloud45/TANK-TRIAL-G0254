# TANK TRIAL (G0254)

A browser-based 2D HTML5 Canvas tank game in which players navigate a tank through target checkpoints across **5 playable levels** while avoiding battlefield hazards.

## Technology Stack

- HTML5 & HTML5 Canvas (`900 × 600`)
- CSS3
- Vanilla JavaScript

## Launching the Game

From the project root in PowerShell or a VS Code terminal, start Python's built-in server:

```powershell
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000). Keep the server running while playing; press `Ctrl+C` in the terminal to stop it.

The project has no npm install or build step. Serving over HTTP is recommended so browser storage and audio work consistently.

## Project Structure

```text
TANK-TRIAL-G0254/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── main.js
│   ├── config.js
│   ├── game.js
│   ├── input.js
│   ├── tank.js
│   ├── collision.js
│   ├── checkpoints.js
│   ├── hazards.js
│   ├── levels.js
│   ├── hud.js
│   ├── ui.js
│   └── audio.js
├── assets/
│   ├── images/
│   └── sounds/
├── README.md
└── .gitignore
```

## Current Status

- **Phase 1 — Project Initialization:** Complete
  - Configured HTML5 document, `900 × 600` `#gameCanvas`, and responsive military-themed CSS layout.
  - Defined global constants and default settings in `js/config.js`.
  - Connected modular JavaScript foundation files without gameplay mechanics.
