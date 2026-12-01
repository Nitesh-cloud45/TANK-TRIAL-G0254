/**
 * TANK TRIAL (G0254)
 * Core game coordinator (Phase 1 foundation).
 */

class Game {
    constructor(canvas, config = GAME_CONFIG) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.config = config;
        this.settings = { ...config.DEFAULT_SETTINGS };

        this.input = new InputManager();
        this.tank = new Tank(config);
        this.collision = new CollisionSystem();
        this.checkpoints = new CheckpointManager();
        this.hazards = new HazardManager();
        this.levels = new LevelManager(config.TOTAL_LEVELS);
        this.hud = new HUD(config);
        this.ui = new UIController(config);
    }

    init() {
        if (!this.ctx) {
            throw new Error('Unable to acquire 2D rendering context.');
        }

        this.canvas.width = this.config.CANVAS_WIDTH;
        this.canvas.height = this.config.CANVAS_HEIGHT;

        this.input.init();
        this.collision.init();
        this.checkpoints.init();
        this.hazards.init();
        this.levels.init();
        this.hud.init();
        this.ui.init();

        this.renderStandbyScreen();
    }

    renderStandbyScreen() {
        const { CANVAS_WIDTH, CANVAS_HEIGHT, BACKGROUND_COLORS, GAME_TITLE, GAME_ID, TOTAL_LEVELS } = this.config;
        const ctx = this.ctx;

        ctx.fillStyle = BACKGROUND_COLORS.primary;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        if (this.settings.showGrid) {
            this.drawTacticalGrid(ctx, CANVAS_WIDTH, CANVAS_HEIGHT, BACKGROUND_COLORS.gridLine);
        }

        ctx.strokeStyle = BACKGROUND_COLORS.border;
        ctx.lineWidth = 2;
        ctx.strokeRect(16, 16, CANVAS_WIDTH - 32, CANVAS_HEIGHT - 32);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.fillStyle = BACKGROUND_COLORS.accent;
        ctx.font = 'bold 14px Consolas, monospace';
        ctx.fillText(`SECTOR SYSTEM INITIALIZED // ${GAME_ID}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 44);

        ctx.fillStyle = BACKGROUND_COLORS.textPrimary;
        ctx.font = 'bold 40px "Segoe UI", Arial, sans-serif';
        ctx.fillText(GAME_TITLE, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);

        ctx.fillStyle = BACKGROUND_COLORS.textMuted;
        ctx.font = '15px Consolas, monospace';
        ctx.fillText(
            `CANVAS ${CANVAS_WIDTH}x${CANVAS_HEIGHT} | ${TOTAL_LEVELS} LEVELS CONFIGURED | STANDBY`,
            CANVAS_WIDTH / 2,
            CANVAS_HEIGHT / 2 + 44
        );
    }

    drawTacticalGrid(ctx, width, height, gridColor) {
        const cellSize = 45;
        ctx.save();
        ctx.strokeStyle = gridColor;
        ctx.lineWidth = 1;

        for (let x = cellSize; x < width; x += cellSize) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height);
            ctx.stroke();
        }

        for (let y = cellSize; y < height; y += cellSize) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();
        }

        ctx.restore();
    }
}
