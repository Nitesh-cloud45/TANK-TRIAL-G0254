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

## Controls and Features

- **WASD** or **arrow keys:** Move and turn the tank.
- **Space:** Fire the player weapon. Shots have a reload delay and damage enemy tanks; heavy tanks take reduced damage.
- **Escape:** Pause or resume.
- Enemy tanks navigate around obstacles, pursue visible targets, and attack when they have a clear shot.
- Campaign progress, audio settings, checkpoints, and best times are saved in the browser.
- Original drill-inspired background music is synthesized locally with Web Audio after gameplay starts. Music, effects, and master volume are adjustable in Settings.
- Retry, level transitions, and returning to the main menu reset transient combat state and clean up overlays.

No external music or runtime asset downloads are required.
