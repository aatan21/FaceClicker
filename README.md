# FaceClicker

A Phaser 3 face-matching puzzle game. Find the right faces in a 5×5 crowd — but don't misclick!

## How to Play

Each round presents a 5×5 grid of colorful faces and a prompt like **"Click all yellow smiling faces"**. Click every matching face to complete the round. One wrong click and you lose.

Later rounds introduce **sequence challenges** where you must click faces in a specific order (e.g., "1. Smile → 2. Purple → 3. Frown").

## Running

Serve the project root with any static HTTP server (e.g., the VS Code Live Server extension) and open `index.html` in a browser. No build step required.

## Scoring

- **100 points** per round, plus **+50** for each consecutive round in your streak
- Streak resets on a wrong click

## Built With

- [Phaser 3.80](https://phaser.io/)
- Art assets from the [Shape Characters](https://kenney.nl/assets/shape-characters) pack by [Kenney](https://kenney.nl/)