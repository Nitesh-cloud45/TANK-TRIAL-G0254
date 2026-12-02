/**
 * TANK TRIAL (G0254)
 * Phase 10: Tactical Heads-Up Display (HUD) inside the battlefield canvas.
 */

(function (globalScope) {
    'use strict';

    /**
     * Formats elapsed seconds as MM:SS.
     * @param {number} seconds
     * @returns {string}
     */
    function formatTimer(seconds) {
        const total = Math.max(0, Math.floor(seconds || 0));
        const mins = Math.floor(total / 60);
        const secs = total % 60;
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    /**
     * Renders compact tactical HUD status badges without cluttering the battlefield.
     */
    class HUD {
        /**
         * @param {object} [config]
         */
        constructor(config = GAME_CONFIG) {
            this.config = config;
            this.initialized = false;
        }

        /**
         * Initializes the HUD.
         */
        init() {
            this.initialized = true;
        }

        /**
         * Draws top-left level/timer telemetry and top-right status/FPS telemetry.
         * @param {CanvasRenderingContext2D} ctx
         * @param {object} telemetry
         */
        render(ctx, telemetry) {
            if (!ctx || !telemetry) {
                return;
            }

            const width = this.config.CANVAS_WIDTH || 900;
            const colors = this.config.BACKGROUND_COLORS || {};
            const levelText = `LVL ${telemetry.level}/${telemetry.totalLevels}`;
            const timeText = `TIME ${formatTimer(telemetry.levelTimer)}`;
            const enemyText = `ENEMIES ${telemetry.enemyCount}`;
            const statusText = telemetry.state === 'LEVEL_FAILED' ? 'FAILED' : 'ACTIVE';
            const fpsValue = telemetry.fps || this.config.LOOP.TARGET_FPS || 60;

            ctx.save();
            ctx.font = 'bold 11px Consolas, monospace';
            ctx.textBaseline = 'middle';

            // Top-left mission HUD badge
            ctx.fillStyle = 'rgba(20, 23, 20, 0.78)';
            ctx.fillRect(14, 14, 316, 24);
            ctx.strokeStyle = 'rgba(74, 92, 66, 0.8)';
            ctx.lineWidth = 1;
            ctx.strokeRect(14, 14, 316, 24);

            ctx.fillStyle = colors.accent || '#d4a72c';
            ctx.textAlign = 'left';
            ctx.fillText(`${this.config.GAME_ID} | ${levelText} | ${timeText} | ${enemyText}`, 23, 26);

            // Top-right status + FPS badge
            ctx.fillStyle = 'rgba(20, 23, 20, 0.78)';
            ctx.fillRect(width - 216, 14, 202, 24);
            ctx.strokeStyle = telemetry.state === 'LEVEL_FAILED' ? '#e24a3b' : 'rgba(74, 92, 66, 0.8)';
            ctx.strokeRect(width - 216, 14, 202, 24);

            ctx.fillStyle = telemetry.state === 'LEVEL_FAILED' ? '#e24a3b' : (colors.textMuted || '#9aa692');
            ctx.textAlign = 'right';
            ctx.fillText(`${statusText} | FPS ${fpsValue} | F:${telemetry.frameCount}`, width - 22, 26);

            ctx.restore();
        }
    }

    globalScope.HUD = HUD;
})(window);
