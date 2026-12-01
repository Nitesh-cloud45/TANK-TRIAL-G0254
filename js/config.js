/**
 * TANK TRIAL (G0254)
 * Global game configuration and default settings.
 */

const GAME_CONFIG = Object.freeze({
    GAME_TITLE: 'TANK TRIAL',
    GAME_ID: 'G0254',

    CANVAS_WIDTH: 900,
    CANVAS_HEIGHT: 600,

    TOTAL_LEVELS: 5,

    PLAYER_MOVEMENT_SPEED: 180,
    INITIAL_PLAYER_HEALTH: 100,

    BACKGROUND_COLORS: Object.freeze({
        primary: '#1f291c',
        secondary: '#171f16',
        charcoal: '#141714',
        gridLine: 'rgba(184, 194, 166, 0.08)',
        border: '#4a5c42',
        accent: '#d4a72c',
        textPrimary: '#e6eadf',
        textMuted: '#9aa692'
    }),

    DEFAULT_SETTINGS: Object.freeze({
        soundEnabled: true,
        musicEnabled: true,
        showGrid: true,
        targetFps: 60,
        difficulty: 'standard'
    })
});
