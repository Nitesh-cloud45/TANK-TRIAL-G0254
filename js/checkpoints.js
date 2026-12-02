/**
 * TANK TRIAL (G0254)
 * Phase 11: Checkpoints and visible checkered military finish line management.
 */

(function (globalScope) {
    'use strict';

    /**
     * Manages level checkpoints, the visible finish line zone, and finish-crossing feedback.
     */
    class CheckpointManager {
        /**
         * @param {object} [config]
         */
        constructor(config = GAME_CONFIG) {
            this.config = config;
            this.checkpoints = [];
            this.finishZone = null;
            this.finishCrossed = false;
            this.finishFlashTimer = 0;
            this.pulseTimer = 0;
        }

        /**
         * Resets checkpoint and finish state.
         */
        init() {
            this.checkpoints = [];
            this.finishZone = null;
            this.finishCrossed = false;
            this.finishFlashTimer = 0;
            this.pulseTimer = 0;
        }

        /**
         * Loads checkpoint and finish line geometry for the active level.
         * @param {object} levelData
         */
        loadFromLevel(levelData) {
            this.init();
            if (!levelData) {
                return;
            }

            if (levelData.finishZone) {
                this.finishZone = {
                    type: 'rect',
                    x: levelData.finishZone.x,
                    y: levelData.finishZone.y,
                    width: levelData.finishZone.width,
                    height: levelData.finishZone.height
                };
            }

            if (Array.isArray(levelData.checkpoints)) {
                this.checkpoints = levelData.checkpoints.map((cp) => ({ ...cp, reached: false }));
            }
        }

        /**
         * Advances finish line animation timers.
         * @param {number} deltaTime
         */
        update(deltaTime) {
            if (typeof deltaTime !== 'number' || deltaTime <= 0) {
                return;
            }
            this.pulseTimer += deltaTime;
            if (this.finishFlashTimer > 0) {
                this.finishFlashTimer = Math.max(0, this.finishFlashTimer - deltaTime);
            }
        }

        /**
         * Checks whether the player's tank has reached and crossed into the finish zone.
         * @param {Tank} tank
         * @param {CollisionSystem} collision
         * @returns {boolean}
         */
        checkFinishLine(tank, collision) {
            if (this.finishCrossed || !this.finishZone || !tank || !collision) {
                return false;
            }

            return collision.checkTankObstacleCollision(tank, this.finishZone);
        }

        /**
         * Marks the finish line as crossed and triggers visual completion feedback.
         */
        markFinishCrossed() {
            this.finishCrossed = true;
            this.finishFlashTimer = 1.2;
        }

        /**
         * Renders the military-racing checkered finish line, twin flags, and FINISH label.
         * @param {CanvasRenderingContext2D} ctx
         */
        render(ctx) {
            if (!ctx || !this.finishZone) {
                return;
            }

            const { x, y, width, height } = this.finishZone;
            const pulse = 0.5 + 0.5 * Math.sin(this.pulseTimer * 4);
            const isCrossed = this.finishCrossed;

            ctx.save();

            // Outer highlight glow (emerald/gold burst when crossed, subtle amber while active)
            ctx.fillStyle = isCrossed
                ? 'rgba(62, 207, 94, 0.36)'
                : `rgba(212, 167, 44, ${(0.12 + pulse * 0.1).toFixed(3)})`;
            ctx.fillRect(x - 4, y - 4, width + 8, height + 8);

            // Checkered 2-row military-racing banner strip
            const cols = 12;
            const rows = 2;
            const cellW = width / cols;
            const cellH = height / rows;

            for (let r = 0; r < rows; r += 1) {
                for (let c = 0; c < cols; c += 1) {
                    const isLight = (r + c) % 2 === 0;
                    ctx.fillStyle = isCrossed
                        ? (isLight ? '#82f09b' : '#1b2b1e')
                        : (isLight ? '#e8e4d0' : '#1c201b');
                    ctx.fillRect(x + c * cellW, y + r * cellH, cellW + 0.5, cellH + 0.5);
                }
            }

            // Crisp tactical frame
            ctx.strokeStyle = isCrossed ? '#3ecf5e' : '#d4a72c';
            ctx.lineWidth = 2;
            ctx.strokeRect(x, y, width, height);

            // Left and right tactical corner flag pylons
            const flagPosts = [x - 6, x + width + 2];
            for (const px of flagPosts) {
                ctx.fillStyle = '#202420';
                ctx.fillRect(px, y - 6, 4, height + 12);
                ctx.fillStyle = isCrossed ? '#3ecf5e' : '#d4a72c';
                ctx.beginPath();
                ctx.moveTo(px + 4, y - 6);
                ctx.lineTo(px + 14, y - 1);
                ctx.lineTo(px + 4, y + 4);
                ctx.closePath();
                ctx.fill();
            }

            // Center dark pill backing for legible "FINISH" label
            const labelW = 68;
            const labelH = 16;
            const labelX = x + (width - labelW) * 0.5;
            const labelY = y + (height - labelH) * 0.5;

            ctx.fillStyle = isCrossed ? 'rgba(20, 46, 26, 0.92)' : 'rgba(20, 23, 20, 0.90)';
            ctx.fillRect(labelX, labelY, labelW, labelH);
            ctx.strokeStyle = isCrossed ? '#3ecf5e' : '#d4a72c';
            ctx.lineWidth = 1;
            ctx.strokeRect(labelX, labelY, labelW, labelH);

            ctx.fillStyle = isCrossed ? '#82f09b' : '#f2d06b';
            ctx.font = 'bold 11px Consolas, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(isCrossed ? 'CLEARED' : 'FINISH', x + width * 0.5, y + height * 0.5 + 0.5);

            ctx.restore();
        }
    }

    globalScope.CheckpointManager = CheckpointManager;
})(window);
