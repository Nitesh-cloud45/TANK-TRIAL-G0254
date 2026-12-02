/**
 * TANK TRIAL (G0254)
 * Phase 10 & 11: Tactical Heads-Up Display (HUD) with player health bar, level, timer, and status.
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
     * Renders compact tactical HUD status badges and health bar without cluttering the battlefield.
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
         * Draws top-left mission telemetry and top-right player health bar + status/FPS telemetry.
         * @param {CanvasRenderingContext2D} ctx
         * @param {object} telemetry
         */
        render(ctx, telemetry) {
            if (!ctx || !telemetry) {
                return;
            }

            const width = this.config.CANVAS_WIDTH || 900;
            const colors = this.config.BACKGROUND_COLORS || {};
            const levelText = `LVL ${telemetry.level}/${telemetry.totalLevels}${telemetry.levelName ? ' ' + telemetry.levelName.toUpperCase() : ''}`;
            const timeText = `TIME ${formatTimer(telemetry.levelTimer)}`;
            const enemyText = `ENEMIES ${telemetry.enemyCount}`;
            const hasCheckpoints = (telemetry.totalCheckpoints || 0) > 0;
            const cpText = hasCheckpoints
                ? ` | CP ${telemetry.checkpointsCompleted || 0}/${telemetry.totalCheckpoints}`
                : '';
            const leftBoxW = hasCheckpoints ? 364 : 304;
            const statusText = telemetry.state === 'LEVEL_FAILED'
                ? 'FAILED'
                : telemetry.state === 'LEVEL_COMPLETED'
                    ? 'CLEARED'
                    : 'ACTIVE';
            const fpsValue = telemetry.fps || this.config.LOOP.TARGET_FPS || 60;

            const maxHealth = Math.max(1, telemetry.maxHealth || 100);
            const health = Math.max(0, Math.min(maxHealth, telemetry.health ?? maxHealth));
            const healthPct = health / maxHealth;
            const healthColor = healthPct > 0.55
                ? '#3ecf5e'
                : healthPct > 0.28
                    ? '#f0b429'
                    : '#e84848';

            ctx.save();
            ctx.font = 'bold 11px Consolas, monospace';
            ctx.textBaseline = 'middle';

            // Top-left mission HUD badge
            ctx.fillStyle = 'rgba(20, 23, 20, 0.80)';
            ctx.fillRect(14, 14, leftBoxW, 24);
            ctx.strokeStyle = 'rgba(74, 92, 66, 0.82)';
            ctx.lineWidth = 1;
            ctx.strokeRect(14, 14, leftBoxW, 24);

            ctx.fillStyle = colors.accent || '#d4a72c';
            ctx.textAlign = 'left';
            ctx.fillText(`${this.config.GAME_ID} | ${levelText} | ${timeText} | ${enemyText}${cpText}`, 22, 26);

            // Top-right Player Health Bar + Status + FPS panel
            const rightBoxW = 380;
            const rightBoxX = width - rightBoxW - 14;
            ctx.fillStyle = 'rgba(20, 23, 20, 0.80)';
            ctx.fillRect(rightBoxX, 14, rightBoxW, 24);
            ctx.strokeStyle = telemetry.state === 'LEVEL_FAILED'
                ? '#e24a3b'
                : telemetry.state === 'LEVEL_COMPLETED'
                    ? '#3ecf5e'
                    : 'rgba(74, 92, 66, 0.82)';
            ctx.strokeRect(rightBoxX, 14, rightBoxW, 24);

            // Health label & bar inside right HUD panel
            ctx.fillStyle = colors.textPrimary || '#e6eadf';
            ctx.textAlign = 'left';
            ctx.fillText(`HP ${Math.ceil(health)}`, rightBoxX + 9, 26);

            const barX = rightBoxX + 58;
            const barY = 20;
            const barW = 86;
            const barH = 11;
            ctx.fillStyle = '#121512';
            ctx.fillRect(barX, barY, barW, barH);
            if (healthPct > 0) {
                ctx.fillStyle = healthColor;
                ctx.fillRect(barX + 1, barY + 1, Math.max(2, (barW - 2) * healthPct), barH - 2);
            }
            ctx.strokeStyle = 'rgba(184, 194, 166, 0.35)';
            ctx.strokeRect(barX, barY, barW, barH);

            const weaponReady = !(telemetry.weaponCooldown > 0);
            ctx.fillStyle = weaponReady ? '#7ce8ff' : '#f0b429';
            ctx.textAlign = 'left';
            ctx.fillText(
                weaponReady ? 'GUN READY' : `RELOAD ${telemetry.weaponCooldown.toFixed(1)}S`,
                rightBoxX + 153,
                26
            );

            // Status & FPS telemetry
            ctx.fillStyle = telemetry.state === 'LEVEL_FAILED'
                ? '#e24a3b'
                : telemetry.state === 'LEVEL_COMPLETED'
                    ? '#3ecf5e'
                    : (colors.textMuted || '#9aa692');
            ctx.textAlign = 'right';
            ctx.fillText(`${statusText} | FPS ${fpsValue} | F:${telemetry.frameCount}`, width - 22, 26);

            // Checkpoint activation / respawn banner placed cleanly below top-left HUD bar
            if (telemetry.statusMessage) {
                const text = telemetry.statusMessage;
                const bannerW = Math.max(210, Math.round(ctx.measureText(text).width) + 22);
                const bannerX = 14;
                const bannerY = 44;
                const accent = telemetry.statusTone === 'respawn'
                    ? '#69f0ae'
                    : telemetry.statusTone === 'unlock'
                        ? '#82f09b'
                        : '#f2d06b';

                ctx.fillStyle = 'rgba(18, 22, 18, 0.88)';
                ctx.fillRect(bannerX, bannerY, bannerW, 22);
                ctx.strokeStyle = accent;
                ctx.lineWidth = 1.2;
                ctx.strokeRect(bannerX, bannerY, bannerW, 22);

                ctx.fillStyle = accent;
                ctx.textAlign = 'left';
                ctx.fillText(text, bannerX + 10, bannerY + 11);
            }

            ctx.restore();
        }
    }

    globalScope.HUD = HUD;
})(window);
