/**
 * TANK TRIAL (G0254)
 * Phase 11 & 12: Ordered checkpoints, visible finish line, and route activation.
 */

(function (globalScope) {
    'use strict';

    /**
     * Manages ordered level checkpoints, the visible finish line zone, and completion state.
     */
    class CheckpointManager {
        /**
         * @param {object} [config]
         */
        constructor(config = GAME_CONFIG) {
            this.config = config;
            this.checkpoints = [];
            this.nextCheckpointIndex = 0;
            this.latestActivatedCheckpoint = null;
            this.finishZone = null;
            this.finishCrossed = false;
            this.finishFlashTimer = 0;
            this.pulseTimer = 0;
            this.statusMessage = '';
            this.statusTone = 'checkpoint';
            this.statusTimer = 0;
            this.lastActivationMessage = '';
        }

        /**
         * Resets checkpoint and finish state.
         */
        init() {
            this.checkpoints = [];
            this.nextCheckpointIndex = 0;
            this.latestActivatedCheckpoint = null;
            this.finishZone = null;
            this.finishCrossed = false;
            this.finishFlashTimer = 0;
            this.pulseTimer = 0;
            this.statusMessage = '';
            this.statusTone = 'checkpoint';
            this.statusTimer = 0;
            this.lastActivationMessage = '';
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

            const defaultAngle = levelData.playerStart && typeof levelData.playerStart.angle === 'number'
                ? levelData.playerStart.angle
                : -Math.PI / 2;

            if (Array.isArray(levelData.checkpoints)) {
                this.checkpoints = levelData.checkpoints.map((cp, index) => ({
                    id: cp.id || `cp-${index + 1}`,
                    type: 'circle',
                    x: cp.x,
                    y: cp.y,
                    radius: cp.radius ?? 30,
                    label: cp.label || `CP-${index + 1}`,
                    respawnX: cp.respawnX ?? cp.x,
                    respawnY: cp.respawnY ?? cp.y,
                    respawnAngle: typeof cp.respawnAngle === 'number' ? cp.respawnAngle : defaultAngle,
                    activated: Boolean(cp.activated),
                    reached: Boolean(cp.activated),
                    flashTimer: 0
                }));
            }
        }

        /**
         * Displays a transient status banner for checkpoint activation or respawn events.
         * @param {string} message
         * @param {'checkpoint'|'respawn'|'unlock'} [tone]
         * @param {number} [duration]
         */
        showStatusMessage(message, tone = 'checkpoint', duration = 2.4) {
            this.statusMessage = message || '';
            this.statusTone = tone;
            this.statusTimer = Math.max(0, duration);
        }

        /**
         * Returns the active respawn location: latest activated checkpoint or level playerStart fallback.
         * @param {{ x: number, y: number, angle: number }} [defaultStart]
         * @returns {{ x: number, y: number, angle: number, checkpointId: string | null, label: string }}
         */
        getRespawnPoint(defaultStart) {
            if (this.latestActivatedCheckpoint) {
                return {
                    x: this.latestActivatedCheckpoint.respawnX,
                    y: this.latestActivatedCheckpoint.respawnY,
                    angle: this.latestActivatedCheckpoint.respawnAngle,
                    checkpointId: this.latestActivatedCheckpoint.id,
                    label: this.latestActivatedCheckpoint.label
                };
            }

            const fallback = defaultStart || {
                x: this.config.TANK.START_X,
                y: this.config.TANK.START_Y,
                angle: this.config.TANK.INITIAL_ROTATION
            };
            return {
                x: fallback.x,
                y: fallback.y,
                angle: fallback.angle,
                checkpointId: null,
                label: 'START'
            };
        }

        /**
         * Returns true when all configured checkpoints have been collected in order.
         * Levels without checkpoints return true immediately.
         * @returns {boolean}
         */
        areAllCheckpointsCompleted() {
            return this.nextCheckpointIndex >= this.checkpoints.length;
        }

        /**
         * Returns checkpoint progress telemetry.
         * @returns {{ completed: number, total: number, nextLabel: string | null, latestCheckpointId: string | null, latestCheckpointLabel: string | null, lastActivationMessage: string }}
         */
        getProgress() {
            const nextCp = this.checkpoints[this.nextCheckpointIndex] || null;
            return {
                completed: this.nextCheckpointIndex,
                total: this.checkpoints.length,
                nextLabel: nextCp ? nextCp.label : null,
                latestCheckpointId: this.latestActivatedCheckpoint ? this.latestActivatedCheckpoint.id : null,
                latestCheckpointLabel: this.latestActivatedCheckpoint ? this.latestActivatedCheckpoint.label : null,
                lastActivationMessage: this.lastActivationMessage
            };
        }

        /**
         * Advances visual pulse, notification banner, and checkpoint capture flash timers.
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
            if (this.statusTimer > 0) {
                this.statusTimer = Math.max(0, this.statusTimer - deltaTime);
            }
            for (let i = 0; i < this.checkpoints.length; i += 1) {
                if (this.checkpoints[i].flashTimer > 0) {
                    this.checkpoints[i].flashTimer = Math.max(0, this.checkpoints[i].flashTimer - deltaTime);
                }
            }
        }

        /**
         * Evaluates ONLY the currently active checkpoint so checkpoints must be activated once in strict order.
         * @param {Tank} tank
         * @param {CollisionSystem} collision
         * @returns {object | null} Newly activated checkpoint or null.
         */
        updateCheckpoints(tank, collision) {
            if (!tank || !collision || this.areAllCheckpointsCompleted()) {
                return null;
            }

            const activeCp = this.checkpoints[this.nextCheckpointIndex];
            if (!activeCp || activeCp.activated || activeCp.reached) {
                return null;
            }

            if (collision.checkTankObstacleCollision(tank, activeCp)) {
                activeCp.activated = true;
                activeCp.reached = true;
                activeCp.flashTimer = 1.1;
                this.latestActivatedCheckpoint = activeCp;
                this.nextCheckpointIndex += 1;

                const nextCp = this.checkpoints[this.nextCheckpointIndex] || null;
                const message = nextCp
                    ? `${activeCp.label} ACTIVATED — NEXT: ${nextCp.label}`
                    : `${activeCp.label} ACTIVATED — FINISH UNLOCKED`;
                this.lastActivationMessage = message;
                this.showStatusMessage(message, nextCp ? 'checkpoint' : 'unlock', 2.4);

                return activeCp;
            }

            return null;
        }

        /**
         * Checks whether the player's tank has reached and crossed the finish zone
         * (only active once all required checkpoints are completed).
         * @param {Tank} tank
         * @param {CollisionSystem} collision
         * @returns {boolean}
         */
        checkFinishLine(tank, collision) {
            if (this.finishCrossed || !this.finishZone || !tank || !collision) {
                return false;
            }

            if (!this.areAllCheckpointsCompleted()) {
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
         * Renders ordered checkpoints and the military-racing finish line.
         * @param {CanvasRenderingContext2D} ctx
         */
        render(ctx) {
            if (!ctx) {
                return;
            }

            this._renderCheckpoints(ctx);
            this._renderFinishZone(ctx);
        }

        /**
         * Renders each checkpoint ring with distinct visual state (COMPLETED, ACTIVE, LOCKED).
         * @param {CanvasRenderingContext2D} ctx
         */
        _renderCheckpoints(ctx) {
            if (this.checkpoints.length === 0) {
                return;
            }

            const pulse = 0.5 + 0.5 * Math.sin(this.pulseTimer * 5);

            ctx.save();
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            for (let i = 0; i < this.checkpoints.length; i += 1) {
                const cp = this.checkpoints[i];
                const isCompleted = Boolean(cp.activated || cp.reached);
                const isLatestRespawn = this.latestActivatedCheckpoint && this.latestActivatedCheckpoint.id === cp.id;
                const isActive = !isCompleted && i === this.nextCheckpointIndex;
                const r = cp.radius || 30;

                if (isCompleted) {
                    if (cp.flashTimer > 0) {
                        const progress = 1 - Math.min(1, cp.flashTimer / 1.1);
                        const burstRadius = r + progress * 28;
                        const burstAlpha = Math.max(0, 1 - progress);
                        ctx.strokeStyle = `rgba(130, 240, 155, ${burstAlpha.toFixed(3)})`;
                        ctx.lineWidth = 3 * burstAlpha + 1;
                        ctx.beginPath();
                        ctx.arc(cp.x, cp.y, burstRadius, 0, Math.PI * 2);
                        ctx.stroke();
                    }

                    ctx.fillStyle = cp.flashTimer > 0
                        ? 'rgba(62, 207, 94, 0.34)'
                        : 'rgba(62, 207, 94, 0.14)';
                    ctx.beginPath();
                    ctx.arc(cp.x, cp.y, r, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.strokeStyle = isLatestRespawn ? '#69f0ae' : '#3ecf5e';
                    ctx.lineWidth = isLatestRespawn ? 2.6 : 2;
                    ctx.beginPath();
                    ctx.arc(cp.x, cp.y, r, 0, Math.PI * 2);
                    ctx.stroke();

                    if (isLatestRespawn) {
                        ctx.save();
                        ctx.strokeStyle = `rgba(105, 240, 174, ${(0.35 + pulse * 0.35).toFixed(3)})`;
                        ctx.lineWidth = 1.5;
                        ctx.setLineDash([4, 4]);
                        ctx.beginPath();
                        ctx.arc(cp.x, cp.y, r + 6, 0, Math.PI * 2);
                        ctx.stroke();
                        ctx.restore();
                    }

                    ctx.fillStyle = 'rgba(18, 36, 22, 0.88)';
                    ctx.beginPath();
                    ctx.arc(cp.x, cp.y, 13, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.fillStyle = '#82f09b';
                    ctx.font = 'bold 10px Consolas, monospace';
                    ctx.fillText('OK', cp.x, cp.y + 0.5);

                    if (isLatestRespawn) {
                        ctx.fillStyle = 'rgba(18, 36, 22, 0.90)';
                        ctx.fillRect(cp.x - 24, cp.y + r + 3, 48, 13);
                        ctx.strokeStyle = '#69f0ae';
                        ctx.lineWidth = 1;
                        ctx.strokeRect(cp.x - 24, cp.y + r + 3, 48, 13);
                        ctx.fillStyle = '#69f0ae';
                        ctx.font = 'bold 9px Consolas, monospace';
                        ctx.fillText('RESPAWN', cp.x, cp.y + r + 10);
                    }
                } else if (isActive) {
                    // Expanding target beacon for the current active checkpoint
                    ctx.strokeStyle = `rgba(212, 167, 44, ${(0.25 + pulse * 0.45).toFixed(3)})`;
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(cp.x, cp.y, r + 4 + pulse * 5, 0, Math.PI * 2);
                    ctx.stroke();

                    ctx.fillStyle = `rgba(212, 167, 44, ${(0.16 + pulse * 0.12).toFixed(3)})`;
                    ctx.beginPath();
                    ctx.arc(cp.x, cp.y, r, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.strokeStyle = '#f2d06b';
                    ctx.lineWidth = 2.5;
                    ctx.beginPath();
                    ctx.arc(cp.x, cp.y, r, 0, Math.PI * 2);
                    ctx.stroke();

                    ctx.fillStyle = 'rgba(20, 23, 20, 0.88)';
                    ctx.fillRect(cp.x - 18, cp.y - 9, 36, 18);
                    ctx.strokeStyle = '#d4a72c';
                    ctx.lineWidth = 1;
                    ctx.strokeRect(cp.x - 18, cp.y - 9, 36, 18);

                    ctx.fillStyle = '#f2d06b';
                    ctx.font = 'bold 10px Consolas, monospace';
                    ctx.fillText(cp.label, cp.x, cp.y + 0.5);
                } else {
                    // Future locked checkpoint (cannot be collected out of order)
                    ctx.fillStyle = 'rgba(24, 28, 24, 0.30)';
                    ctx.beginPath();
                    ctx.arc(cp.x, cp.y, r, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.save();
                    ctx.strokeStyle = 'rgba(154, 166, 146, 0.50)';
                    ctx.lineWidth = 1.5;
                    ctx.setLineDash([5, 5]);
                    ctx.beginPath();
                    ctx.arc(cp.x, cp.y, r, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.restore();

                    ctx.fillStyle = 'rgba(20, 23, 20, 0.78)';
                    ctx.fillRect(cp.x - 16, cp.y - 8, 32, 16);
                    ctx.fillStyle = '#9aa692';
                    ctx.font = 'bold 10px Consolas, monospace';
                    ctx.fillText(cp.label, cp.x, cp.y + 0.5);
                }
            }

            ctx.restore();
        }

        /**
         * Renders the finish line banner (locked until checkpoints complete, then active checkered).
         * @param {CanvasRenderingContext2D} ctx
         */
        _renderFinishZone(ctx) {
            if (!this.finishZone) {
                return;
            }

            const { x, y, width, height } = this.finishZone;
            const pulse = 0.5 + 0.5 * Math.sin(this.pulseTimer * 4);
            const isCrossed = this.finishCrossed;
            const isUnlocked = this.areAllCheckpointsCompleted();

            ctx.save();

            if (!isUnlocked) {
                // Locked finish zone until required checkpoints are reached
                ctx.fillStyle = 'rgba(30, 24, 22, 0.65)';
                ctx.fillRect(x, y, width, height);

                ctx.strokeStyle = 'rgba(212, 167, 44, 0.45)';
                ctx.lineWidth = 2;
                ctx.setLineDash([8, 6]);
                ctx.strokeRect(x, y, width, height);
                ctx.setLineDash([]);

                ctx.fillStyle = 'rgba(20, 23, 20, 0.90)';
                ctx.fillRect(x + (width - 96) * 0.5, y + (height - 16) * 0.5, 96, 16);
                ctx.fillStyle = '#d4a72c';
                ctx.font = 'bold 10px Consolas, monospace';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(
                    `LOCKED ${this.nextCheckpointIndex}/${this.checkpoints.length}`,
                    x + width * 0.5,
                    y + height * 0.5 + 0.5
                );

                ctx.restore();
                return;
            }

            // Active / Crossed finish line glow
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
