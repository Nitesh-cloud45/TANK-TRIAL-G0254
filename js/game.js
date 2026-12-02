/**
 * TANK TRIAL (G0254)
 * Core game coordinator: manages level loading, state transitions, obstacles, enemy AI, and retry flow.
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
            this.checkpoints = new CheckpointManager();
            this.hazards = new HazardManager(config);
            this.levels = new LevelManager(config.TOTAL_LEVELS, config);
            this.hud = new HUD(config);
            this.ui = new UIController(config);

            this.enemies = [];
            this.state = (config.GAME_STATES && config.GAME_STATES.PLAYING) || 'PLAYING';
            this.levelTimer = 0;
            this.failureReason = '';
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
                this.initialized = true;
            }

            this.loadActiveLevel();
        }

        /**
         * Applies the currently loaded level blueprint to player, obstacles, hazards, enemies, and UI.
         */
        loadActiveLevel() {
            const levelData = this.levels.getCurrentLevelData() || this.levels.loadLevel(1);
            const STATES = this.config.GAME_STATES || { PLAYING: 'PLAYING', LEVEL_FAILED: 'LEVEL_FAILED' };

            this.tank.reset();
            if (levelData.playerStart) {
                this.tank.x = levelData.playerStart.x;
                this.tank.y = levelData.playerStart.y;
                this.tank.angle = levelData.playerStart.angle;
            }

            this.hazards.loadFromLevel(levelData);
            this.collision.setObstacles(this.hazards.staticObstacles);

            this.enemies = Array.isArray(levelData.enemies) && typeof EnemyTank === 'function'
                ? levelData.enemies.map((cfg) => new EnemyTank(cfg, this.config))
                : [];

            this.checkpoints.init();
            this.input.clearKeys();

            this.levelTimer = 0;
            this.failureReason = '';
            this.state = STATES.PLAYING;
            this.ui.hideMissionFailed();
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
         * Retries ONLY the current level, resetting player, obstacles, enemies, checkpoints, timer, and controls.
         */
        retryCurrentLevel() {
            this.levels.resetCurrentLevel();
            this.loadActiveLevel();
        }

        /**
         * Transitions cleanly into LEVEL_FAILED once, freezing player controls and triggering an explosion.
         * @param {string} reason
         * @param {number} impactX
         * @param {number} impactY
         */
        triggerMissionFailed(reason, impactX, impactY) {
            const STATES = this.config.GAME_STATES || { PLAYING: 'PLAYING', LEVEL_FAILED: 'LEVEL_FAILED' };
            if (this.state === STATES.LEVEL_FAILED) {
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
         * Advances simulation state for one frame using clamped deltaTime.
         * @param {number} deltaTime
         */
        update(deltaTime) {
            const STATES = this.config.GAME_STATES || { PLAYING: 'PLAYING', LEVEL_FAILED: 'LEVEL_FAILED' };

            if (this.state !== STATES.PLAYING) {
                // Keep explosion animation advancing while player movement and patrol hazards freeze.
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
                    const hitX = (this.tank.x + (mover.cx ?? mover.x)) * 0.5;
                    const hitY = (this.tank.y + (mover.cy ?? mover.y)) * 0.5;
                    const reason = HAZARD_LABELS[mover.kind] || 'Hit moving battlefield threat.';
                    this.triggerMissionFailed(reason, hitX, hitY);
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
                const dangerCenterX = hitDanger.type === 'circle'
                    ? hitDanger.x
                    : hitDanger.x + hitDanger.width * 0.5;
                const dangerCenterY = hitDanger.type === 'circle'
                    ? hitDanger.y
                    : hitDanger.y + hitDanger.height * 0.5;
                const impactX = (this.tank.x + dangerCenterX) * 0.5;
                const impactY = (this.tank.y + dangerCenterY) * 0.5;
                const reason = HAZARD_LABELS[hitDanger.kind] || 'Destroyed by dangerous obstacle.';
                this.triggerMissionFailed(reason, impactX, impactY);
                return;
            }

            // 6. Update enemy tank AI (Patrol, Suspicion/Detection with LOS, Pursuit)
            for (let i = 0; i < this.enemies.length; i += 1) {
                this.enemies[i].update(
                    deltaTime,
                    this.tank,
                    this.collision,
                    this.hazards.staticObstacles
                );
            }
        }

        /**
         * Renders obstacles, enemy tanks, player tank, explosions, and HUD onto the canvas.
         * @param {CanvasRenderingContext2D} ctx
         * @param {{ fps: number, frameCount: number }} loopTelemetry
         */
        render(ctx, loopTelemetry) {
            this.hazards.renderObstacles(ctx);

            for (let i = 0; i < this.enemies.length; i += 1) {
                this.enemies[i].render(ctx);
            }

            this.tank.render(ctx);
            this.hazards.renderExplosions(ctx);

            this.hud.render(ctx, {
                level: this.levels.currentLevel,
                totalLevels: this.levels.totalLevels,
                levelTimer: this.levelTimer,
                enemyCount: this.enemies.length,
                state: this.state,
                fps: loopTelemetry ? loopTelemetry.fps : 60,
                frameCount: loopTelemetry ? loopTelemetry.frameCount : 0
            });
        }
    }

    globalScope.Game = Game;
})(window);
