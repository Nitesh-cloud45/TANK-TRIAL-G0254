/**
 * TANK TRIAL (G0254)
 * Core game coordinator: manages level loading, finish line, enemy damage, player health, and retry flow.
 */

(function (globalScope) {
    'use strict';

    const HAZARD_LABELS = {
        landmine: 'Detonated anti-tank landmine.',
        barrel: 'Triggered explosive fuel barrel.',
        trap: 'Struck explosive battlefield trap.',
        hazard_barrier: 'Collided with lethal high-voltage barrier.',
        patrol_hazard: 'Intercepted by patrolling mechanical hazard.'
    };

    /**
     * Coordinates all game subsystems using a single authoritative game state.
     */
    class Game {
        /**
         * @param {HTMLCanvasElement} canvas
         * @param {object} [config]
         */
        constructor(canvas, config = GAME_CONFIG) {
            this.canvas = canvas;
            this.ctx = canvas.getContext('2d');
            this.config = config;
            this.settings = { ...config.DEFAULT_SETTINGS };

            this.input = new InputManager(config);
            this.tank = new Tank(config);
            this.collision = new CollisionSystem(config);
            this.checkpoints = new CheckpointManager(config);
            this.hazards = new HazardManager(config);
            this.levels = new LevelManager(config.TOTAL_LEVELS, config);
            this.hud = new HUD(config);
            this.ui = new UIController(config);

            this.enemies = [];
            this.projectiles = [];
            this.state = (config.GAME_STATES && config.GAME_STATES.PLAYING) || 'PLAYING';
            this.levelTimer = 0;
            this.failureReason = '';
            this.respawnCount = 0;
            this.lastRespawnPoint = null;
            this.initialized = false;
        }

        /**
         * Initializes all subsystems once and loads Level 1.
         */
        init() {
            if (!this.ctx) {
                throw new Error('Unable to acquire 2D rendering context.');
            }

            if (!this.initialized) {
                this.canvas.width = this.config.CANVAS_WIDTH;
                this.canvas.height = this.config.CANVAS_HEIGHT;

                this.input.init();
                this.collision.init();
                this.checkpoints.init();
                this.hazards.init();
                this.levels.init();
                this.hud.init();
                this.ui.init();
                this.ui.setRetryHandler(() => this.retryCurrentLevel());
                this.ui.setNextLevelHandler(() => this.nextLevel());
                this.initialized = true;
            }

            this.loadActiveLevel();
        }

        /**
         * Applies the currently loaded level blueprint to player, finish zone, obstacles, enemies, and UI.
         */
        loadActiveLevel() {
            const levelData = this.levels.getCurrentLevelData() || this.levels.loadLevel(1);
            const STATES = this.config.GAME_STATES || {
                PLAYING: 'PLAYING',
                LEVEL_FAILED: 'LEVEL_FAILED',
                LEVEL_COMPLETED: 'LEVEL_COMPLETED'
            };

            this.tank.reset();
            if (levelData.playerStart) {
                this.tank.x = levelData.playerStart.x;
                this.tank.y = levelData.playerStart.y;
                this.tank.angle = levelData.playerStart.angle;
            }

            this.hazards.loadFromLevel(levelData);
            this.collision.setObstacles(this.hazards.staticObstacles);
            this.checkpoints.loadFromLevel(levelData);

            this.enemies = Array.isArray(levelData.enemies) && typeof EnemyTank === 'function'
                ? levelData.enemies.map((cfg) => new EnemyTank(cfg, this.config))
                : [];
            this.projectiles = [];

            this.input.clearKeys();

            this.levelTimer = 0;
            this.failureReason = '';
            this.respawnCount = 0;
            this.lastRespawnPoint = null;
            this.state = STATES.PLAYING;
            this.ui.hideAllOverlays();
        }

        /**
         * Loads a specific level number (1..TOTAL_LEVELS).
         * @param {number} levelNumber
         */
        loadLevel(levelNumber) {
            this.levels.loadLevel(levelNumber);
            this.loadActiveLevel();
        }

        /**
         * Advances to the next playable level when available.
         */
        nextLevel() {
            if (this.levels.currentLevel < this.levels.totalLevels) {
                this.loadLevel(this.levels.currentLevel + 1);
            }
        }

        /**
         * Retries ONLY the current level, resetting player, health, obstacles, enemies, finish line, timer, and controls.
         */
        retryCurrentLevel() {
            this.levels.resetCurrentLevel();
            this.loadActiveLevel();
        }

        /**
         * Respawns the player at the latest activated checkpoint (or level start if none activated),
         * preserving checkpoint progress and level state while clearing damage effects and resetting enemy combat state.
         * @param {string} [reason]
         * @returns {{ x: number, y: number, angle: number, checkpointId: string | null, label: string } | null}
         */
        respawnAtCheckpoint(reason = '') {
            const STATES = this.config.GAME_STATES || {
                PLAYING: 'PLAYING',
                LEVEL_FAILED: 'LEVEL_FAILED',
                LEVEL_COMPLETED: 'LEVEL_COMPLETED'
            };
            if (this.state !== STATES.PLAYING) {
                return null;
            }

            const levelData = this.levels.getCurrentLevelData();
            const defaultStart = levelData && levelData.playerStart
                ? levelData.playerStart
                : {
                    x: this.config.TANK.START_X,
                    y: this.config.TANK.START_Y,
                    angle: this.config.TANK.INITIAL_ROTATION
                };

            const respawnPoint = this.checkpoints.getRespawnPoint(defaultStart);
            this.tank.respawnAt(respawnPoint.x, respawnPoint.y, respawnPoint.angle);
            this.collision.resolveEntityObstacles(this.tank, this.hazards.staticObstacles);

            // Clear temporary damage effects, lingering hit particles, and projectiles targeting the player
            this.hazards.clearExplosions();
            this.projectiles = [];
            this.input.clearKeys();

            // Reset enemy attack/pursuit states without resetting the whole level
            for (let i = 0; i < this.enemies.length; i += 1) {
                if (typeof this.enemies[i].resetAttackStateOnRespawn === 'function') {
                    this.enemies[i].resetAttackStateOnRespawn(respawnPoint.x, respawnPoint.y);
                }
            }

            this.failureReason = reason || '';
            this.respawnCount += 1;
            this.lastRespawnPoint = { ...respawnPoint };
            this.state = STATES.PLAYING;
            this.ui.hideAllOverlays();

            const targetName = respawnPoint.label === 'START' ? 'START ZONE' : respawnPoint.label;
            this.checkpoints.showStatusMessage(`RESPAWNED AT ${targetName}`, 'respawn', 2.4);

            return respawnPoint;
        }

        /**
         * Transitions cleanly into LEVEL_FAILED once, freezing player controls and triggering an explosion.
         * @param {string} reason
         * @param {number} impactX
         * @param {number} impactY
         */
        triggerMissionFailed(reason, impactX, impactY) {
            const STATES = this.config.GAME_STATES || {
                PLAYING: 'PLAYING',
                LEVEL_FAILED: 'LEVEL_FAILED',
                LEVEL_COMPLETED: 'LEVEL_COMPLETED'
            };
            if (this.state !== STATES.PLAYING) {
                return;
            }

            this.state = STATES.LEVEL_FAILED;
            this.failureReason = reason;
            this.tank.velocity = 0;
            this.tank.angularVelocity = 0;
            this.input.clearKeys();

            this.hazards.triggerExplosion(impactX, impactY);
            this.ui.showMissionFailed({
                level: this.levels.currentLevel,
                reason,
                elapsedTime: this.levelTimer
            });
        }

        /**
         * Transitions cleanly into LEVEL_COMPLETED once, stopping timers, enemies, and controls.
         */
        triggerMissionCompleted() {
            const STATES = this.config.GAME_STATES || {
                PLAYING: 'PLAYING',
                LEVEL_FAILED: 'LEVEL_FAILED',
                LEVEL_COMPLETED: 'LEVEL_COMPLETED'
            };
            if (this.state !== STATES.PLAYING) {
                return;
            }

            this.state = STATES.LEVEL_COMPLETED;
            this.tank.velocity = 0;
            this.tank.angularVelocity = 0;
            this.input.clearKeys();
            this.checkpoints.markFinishCrossed();

            this.ui.showMissionCompleted({
                level: this.levels.currentLevel,
                totalLevels: this.levels.totalLevels,
                completionTime: this.levelTimer,
                hasNextLevel: this.levels.currentLevel < this.levels.totalLevels
            });
        }

        /**
         * Advances simulation state for one frame using clamped deltaTime.
         * @param {number} deltaTime
         */
        update(deltaTime) {
            const STATES = this.config.GAME_STATES || {
                PLAYING: 'PLAYING',
                LEVEL_FAILED: 'LEVEL_FAILED',
                LEVEL_COMPLETED: 'LEVEL_COMPLETED'
            };

            this.checkpoints.update(deltaTime);

            if (this.state !== STATES.PLAYING) {
                // Keep explosion/impact particles advancing while player, timer, hazards, and enemies freeze.
                this.hazards.update(deltaTime, false);
                return;
            }

            this.levelTimer += deltaTime;

            // 1. Update player movement & physics
            this.tank.update(deltaTime, this.input);

            // 2. Update moving obstacle patrol paths
            this.hazards.update(deltaTime, true);

            // 3. Resolve static obstacle & battlefield boundary collisions for player tank
            this.collision.resolveEntityObstacles(this.tank, this.hazards.staticObstacles);

            // 4. Resolve moving obstacle collisions (solid non-lethal vehicles block; lethal moving threats fail)
            for (let i = 0; i < this.hazards.movingObstacles.length; i += 1) {
                const mover = this.hazards.movingObstacles[i];
                if (!this.collision.checkTankObstacleCollision(this.tank, mover)) {
                    continue;
                }

                if (mover.lethal) {
                    const reason = HAZARD_LABELS[mover.kind] || 'Hit moving battlefield threat.';
                    this.tank.health = 0;
                    this.respawnAtCheckpoint(reason);
                    return;
                }

                this.collision.resolveTankObstacles(this.tank, [mover]);
                this.collision.constrainTankToBounds(this.tank);
            }

            // 5. Check dangerous lethal obstacles (landmines, barrels, traps, hazard barriers)
            const hitDanger = this.collision.findFirstCollidingObstacle(
                this.tank,
                this.hazards.dangerousObstacles
            );
            if (hitDanger) {
                const reason = HAZARD_LABELS[hitDanger.kind] || 'Destroyed by dangerous obstacle.';
                this.tank.health = 0;
                this.respawnAtCheckpoint(reason);
                return;
            }

            // 6. Advance ordered checkpoints and check finish line activation
            this.checkpoints.updateCheckpoints(this.tank, this.collision);

            if (this.checkpoints.checkFinishLine(this.tank, this.collision)) {
                this.triggerMissionCompleted();
                return;
            }

            // 7. Update enemy tank AI and close-range attacks with cooldown & LOS check
            for (let i = 0; i < this.enemies.length; i += 1) {
                const enemy = this.enemies[i];
                enemy.update(
                    deltaTime,
                    this.tank,
                    this.collision,
                    this.hazards.staticObstacles
                );

                const attack = enemy.tryAttackPlayer(
                    this.tank,
                    this.collision,
                    this.hazards.staticObstacles
                );
                if (attack && attack.attacked) {
                    this.tank.takeDamage(attack.damage);
                    this.hazards.triggerImpact(attack.hitX, attack.hitY);
                    if (this.tank.isDestroyed()) {
                        this.respawnAtCheckpoint('Tank armor destroyed by enemy attack.');
                        return;
                    }
                }
            }
        }

        /**
         * Renders finish line, obstacles, enemy tanks, player tank, explosions, and HUD onto the canvas.
         * @param {CanvasRenderingContext2D} ctx
         * @param {{ fps: number, frameCount: number }} loopTelemetry
         */
        render(ctx, loopTelemetry) {
            this.checkpoints.render(ctx);
            this.hazards.renderObstacles(ctx);

            for (let i = 0; i < this.enemies.length; i += 1) {
                this.enemies[i].render(ctx);
            }

            this.tank.render(ctx);
            this.hazards.renderExplosions(ctx);

            const cpProgress = this.checkpoints.getProgress();
            this.hud.render(ctx, {
                level: this.levels.currentLevel,
                totalLevels: this.levels.totalLevels,
                levelTimer: this.levelTimer,
                enemyCount: this.enemies.length,
                checkpointsCompleted: cpProgress.completed,
                totalCheckpoints: cpProgress.total,
                statusMessage: this.checkpoints.statusTimer > 0 ? this.checkpoints.statusMessage : '',
                statusTone: this.checkpoints.statusTone,
                health: this.tank.health,
                maxHealth: this.tank.maxHealth,
                state: this.state,
                fps: loopTelemetry ? loopTelemetry.fps : 60,
                frameCount: loopTelemetry ? loopTelemetry.frameCount : 0
            });
        }
    }

    globalScope.Game = Game;
})(window);
