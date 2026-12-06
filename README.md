# Gravity Grid

A small, no-build browser puzzle game. Switch gravity to slide your ball around the grid, avoid hazards, and reach the glowing portal.

## Play

Open `index.html` in a modern browser, or publish the repository with GitHub Pages. No installation, build step, or server is required.

- Use the arrow keys or **W A S D** to change gravity.
- You can also use the on-screen direction pad.
- The ball slides in the selected direction and stops at walls or the board edge.
- Avoid the red hazard tiles and guide the ball into the green portal.
- Use **Space** or **Escape** to pause or resume. Restart starts the campaign over.

There are five levels. Each completed level awards points, with a small time bonus. Your best score is saved in this browser when local storage is available.

## Project files

- `index.html` — accessible game layout and controls.
- `style.css` — responsive visual design.
- `game.js` — level data, physics, drawing, and game state.
- `docs/PLAYER_GUIDE.md` — quick player guide.

## Notes

The game uses the Canvas 2D API and vanilla JavaScript. Google Fonts are an optional visual enhancement; the game falls back to system fonts if they are unavailable.
