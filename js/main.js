/**
 * TANK TRIAL (G0254)
 * Application entry point (Phase 1 initialization).
 */

window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas) {
        console.error('Canvas element #gameCanvas not found.');
        return;
    }

    const game = new Game(canvas, GAME_CONFIG);
    game.init();
    window.tankTrialGame = game;
});
