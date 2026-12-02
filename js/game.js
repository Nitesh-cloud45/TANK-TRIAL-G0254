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

    function segmentCircleFraction(x1, y1, x2, y2, cx, cy, radius) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const lengthSq = dx * dx + dy * dy;
        const t = lengthSq > 0
            ? Math.min(1, Math.max(0, ((cx - x1) * dx + (cy - y1) * dy) / lengthSq))
            : 0;
        const closestX = x1 + dx * t;
        const closestY = y1 + dy * t;
        return (cx - closestX) ** 2 + (cy - closestY) ** 2 <= radius * radius ? t : null;
    }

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
            this.audio = typeof AudioManager === 'function' ? new AudioManager() : null;

            this.enemies = [];
            this.projectiles = [];
            this.playerProjectiles = [];
            this.combatObstacles = [];
            this.playerWeaponCooldown = 0;
            this.particles = [];
            this.gameStarted = false;
            this.lastCheckpointCount = 0;
            this.pausedBeforeOverlay = false;
            this.boundEscapeKey = this.handleEscapeKey.bind(this);
            this.state = (config.GAME_STATES && config.GAME_STATES.PLAYING) || 'PLAYING';
            this.levelTimer = 0;
            this.failureReason = '';
            this.respawnCount = 0;
            this.lastRespawnPoint = null;
            this.lastCheckpointCount = 0;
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
                this.ui.setHandlers({
                    newGame: () => this.startNewCampaign(),
                    continue: () => this.continueCampaign(),
                    loadLevel: (level) => this.startSpecificLevel(level),
                    retry: () => this.retryCurrentLevel(),
                    nextLevel: () => this.nextLevel(),
                    resume: () => this.resume(),
                    restart: () => this.retryCurrentLevel(),
                    mainMenu: () => this.returnToMainMenu(),
                    settingsChange: (settings) => this.audio?.applySettings(settings)
                });
                this.ui.setRetryHandler(() => this.retryCurrentLevel());
                this.ui.setNextLevelHandler(() => this.nextLevel());
                if (this.audio) this.audio.init(this.ui.progress.settings);
                window.addEventListener('keydown', this.boundEscapeKey);
                this.initialized = true;
            }

            this.loadActiveLevel();
            this.gameStarted = false;
            this.ui.showMainMenu();
        }

        unlockAudio() {
            this.audio?.unlock();
        }

        startNewCampaign() {
            this.unlockAudio();
            this.audio?.play('menu');
            this.audio?.startMusic();
            this.gameStarted = true;
            this.loadLevel(1);
            this.ui.hideAllMenus();
        }

        continueCampaign() {
            this.unlockAudio();
            this.audio?.play('menu');
            this.audio?.startMusic();
            this.gameStarted = true;
            const level = Math.max(1, Math.min(this.levels.totalLevels, this.ui.progress.unlockedLevel));
            this.loadLevel(level);
            this.ui.hideAllMenus();
        }

        startSpecificLevel(levelNumber) {
            this.unlockAudio();
            this.audio?.play('menu');
            this.audio?.startMusic();
            this.gameStarted = true;
            this.loadLevel(levelNumber);
            this.ui.hideAllMenus();
        }

        returnToMainMenu() {
            this.state = (this.config.GAME_STATES && this.config.GAME_STATES.PLAYING) || 'PLAYING';
            this.gameStarted = false;
            this.input.clearKeys();
            this.audio?.stopMusic();
            this.ui.showMainMenu();
        }

        pause() {
            if (!this.gameStarted || this.state !== 'PLAYING') return;
            this.state = 'PAUSED';
            this.input.clearKeys();
            this.ui.showPause();
        }

        resume() {
            if (this.state !== 'PAUSED') return;
            this.unlockAudio();
            this.audio?.play('menu');
            this.state = 'PLAYING';
            this.input.clearKeys();
            this.ui.hideAllMenus();
        }

        handleEscapeKey(event) {
            if (event.code !== 'Escape') return;
            event.preventDefault();
            if (this.state === 'PAUSED') {
                this.resume();
            } else if (this.state === 'PLAYING' && this.gameStarted) {
                this.pause();
            }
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
            this.combatObstacles.length = 0;
            this.combatObstacles.push(...this.hazards.staticObstacles, ...this.hazards.movingObstacles);
            this.collision.setObstacles(this.hazards.staticObstacles);
            this.checkpoints.loadFromLevel(levelData);

            this.enemies = Array.isArray(levelData.enemies) && typeof EnemyTank === 'function'
                ? levelData.enemies.map((cfg) => new EnemyTank(cfg, this.config))
                : [];
            this.projectiles = [];
            this.playerProjectiles = [];
            this.playerWeaponCooldown = 0;
            this.tank.muzzleFlashTimer = 0;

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
            const completedState = (this.config.GAME_STATES && this.config.GAME_STATES.LEVEL_COMPLETED) || 'LEVEL_COMPLETED';
            if (this.state !== completedState || this.levels.currentLevel >= this.levels.totalLevels) return false;

            const nextLevelNumber = this.levels.currentLevel + 1;
            this.ui.hideMissionCompleted();
            this.loadLevel(nextLevelNumber);
            return true;
        }

        /**
         * Retries ONLY the current level, resetting player, health, obstacles, enemies, finish line, timer, and controls.
         */
        retryCurrentLevel() {
            this.levels.resetCurrentLevel();
            this.loadActiveLevel();
            if (this.gameStarted) this.audio?.startMusic();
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
            this.playerProjectiles = [];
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
            this.audio?.play('failure');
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
            this.ui.recordLevelCompletion(this.levels.currentLevel, this.levelTimer);
            this.audio?.play('complete');

            this.ui.showMissionCompleted({
                level: this.levels.currentLevel,
                totalLevels: this.levels.totalLevels,
                levelName: (this.levels.getCurrentLevelData() && this.levels.getCurrentLevelData().displayName) || '',
                completionTime: this.levelTimer,
                hasNextLevel: this.levels.currentLevel < this.levels.totalLevels
            });
        }

        spawnEnemyProjectile(enemy, attack) {
            if (this.projectiles.length >= 24) return;
            const dx = attack.targetX - attack.originX;
            const dy = attack.targetY - attack.originY;
            const dist = Math.hypot(dx, dy) || 1;
            const size = enemy.enemyType === 'HEAVY' ? 6 : enemy.enemyType === 'SCOUT' ? 3 : 4;
            this.projectiles.push({
                x: attack.originX,
                y: attack.originY,
                vx: (dx / dist) * attack.projectileSpeed,
                vy: (dy / dist) * attack.projectileSpeed,
                damage: attack.damage,
                radius: size,
                life: 3,
                enemyType: enemy.enemyType
            });
            this.audio?.play('enemyFire');
        }

        updateEnemyProjectiles(deltaTime) {
            for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
                const projectile = this.projectiles[i];
                projectile.life -= deltaTime;
                projectile.x += projectile.vx * deltaTime;
                projectile.y += projectile.vy * deltaTime;

                if (projectile.life <= 0 ||
                    projectile.x < 0 || projectile.x > this.config.CANVAS_WIDTH ||
                    projectile.y < 0 || projectile.y > this.config.CANVAS_HEIGHT) {
                    this.projectiles.splice(i, 1);
                    continue;
                }

                if (this.collision && typeof this.collision.hasLineOfSight === 'function') {
                    let blocked = false;
                    for (const obstacle of this.hazards.staticObstacles) {
                        if (obstacle.type === 'rect') {
                            if (projectile.x >= obstacle.x && projectile.x <= obstacle.x + obstacle.width &&
                                projectile.y >= obstacle.y && projectile.y <= obstacle.y + obstacle.height) blocked = true;
                        } else if (obstacle.type === 'circle') {
                            if (Math.hypot(projectile.x - obstacle.x, projectile.y - obstacle.y) <= obstacle.radius) blocked = true;
                        }
                    }
                    if (blocked) {
                        this.hazards.triggerImpact(projectile.x, projectile.y);
                        this.audio?.play('impact');
                        this.projectiles.splice(i, 1);
                        continue;
                    }
                }

                if (Math.hypot(projectile.x - this.tank.x, projectile.y - this.tank.y) <= projectile.radius + 18) {
                    this.hazards.triggerImpact(projectile.x, projectile.y);
                    this.audio?.play('damage');
                    this.tank.takeDamage(projectile.damage);
                    this.projectiles.splice(i, 1);
                    if (this.tank.isDestroyed()) {
                        this.respawnAtCheckpoint('Tank armor destroyed by enemy fire.');
                    }
                }
            }
        }

        renderProjectiles(ctx) {
            for (const projectile of this.projectiles) {
                ctx.save();
                ctx.fillStyle = projectile.enemyType === 'HEAVY' ? '#f0a05a' : '#ffd45c';
                ctx.shadowColor = ctx.fillStyle;
                ctx.shadowBlur = 8;
                ctx.beginPath();
                ctx.arc(projectile.x, projectile.y, projectile.radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }

        firePlayerWeapon() {
            const weapon = this.config.PLAYER_WEAPON;
            if (!weapon || this.playerWeaponCooldown > 0 ||
                this.playerProjectiles.length >= weapon.MAX_PROJECTILES) return false;

            const angle = this.tank.angle + this.tank.turretAngle;
            const x = this.tank.x + Math.cos(angle) * this.tank.cannonTipOffset;
            const y = this.tank.y + Math.sin(angle) * this.tank.cannonTipOffset;
            this.playerProjectiles.push({
                x,
                y,
                vx: Math.cos(angle) * weapon.PROJECTILE_SPEED,
                vy: Math.sin(angle) * weapon.PROJECTILE_SPEED,
                damage: weapon.DAMAGE,
                radius: weapon.PROJECTILE_RADIUS,
                life: weapon.PROJECTILE_LIFETIME
            });
            this.playerWeaponCooldown = weapon.FIRE_COOLDOWN;
            this.tank.muzzleFlashTimer = 0.12;
            this.audio?.play('playerFire');
            return true;
        }

        updatePlayerProjectiles(deltaTime) {
            const weapon = this.config.PLAYER_WEAPON;
            for (let i = this.playerProjectiles.length - 1; i >= 0; i -= 1) {
                const projectile = this.playerProjectiles[i];
                const startX = projectile.x;
                const startY = projectile.y;
                const nextX = startX + projectile.vx * deltaTime;
                const nextY = startY + projectile.vy * deltaTime;
                projectile.life -= deltaTime;

                if (projectile.life <= 0 ||
                    nextX < 0 || nextX > this.config.CANVAS_WIDTH ||
                    nextY < 0 || nextY > this.config.CANVAS_HEIGHT) {
                    this.playerProjectiles.splice(i, 1);
                    continue;
                }

                if (!this.collision.hasNavigationLineOfSight(
                    startX, startY, nextX, nextY, this.combatObstacles, projectile.radius
                )) {
                    this.hazards.triggerImpact(nextX, nextY);
                    this.playerProjectiles.splice(i, 1);
                    continue;
                }

                let hitEnemy = null;
                let hitFraction = Infinity;
                for (const enemy of this.enemies) {
                    if (enemy.destroyed) continue;
                    const fraction = segmentCircleFraction(
                        startX, startY, nextX, nextY, enemy.x, enemy.y,
                        Math.max(enemy.width, enemy.height) * 0.45 + projectile.radius
                    );
                    if (fraction !== null && fraction < hitFraction) {
                        hitEnemy = enemy;
                        hitFraction = fraction;
                    }
                }

                if (hitEnemy) {
                    const heavyMultiplier = hitEnemy.enemyType === 'HEAVY'
                        ? weapon.HEAVY_DAMAGE_MULTIPLIER
                        : 1;
                    const impactX = startX + (nextX - startX) * hitFraction;
                    const impactY = startY + (nextY - startY) * hitFraction;
                    hitEnemy.takeDamage(projectile.damage * heavyMultiplier);
                    this.hazards.triggerImpact(impactX, impactY);
                    this.audio?.play(hitEnemy.destroyed ? 'explosion' : 'enemyHit');
                    this.playerProjectiles.splice(i, 1);
                    continue;
                }

                projectile.x = nextX;
                projectile.y = nextY;
            }
        }

        renderPlayerProjectiles(ctx) {
            for (const projectile of this.playerProjectiles) {
                ctx.save();
                ctx.fillStyle = '#7ce8ff';
                ctx.shadowColor = '#47c7ff';
                ctx.shadowBlur = 10;
                ctx.beginPath();
                ctx.arc(projectile.x, projectile.y, projectile.radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }

        /**
         * Advances simulation state for one frame using clamped deltaTime.
         * @param {number} deltaTime
         */
        update(deltaTime) {
            const STATES = this.config.GAME_STATES || {
                PLAYING: 'PLAYING',
                PAUSED: 'PAUSED',
                LEVEL_FAILED: 'LEVEL_FAILED',
                LEVEL_COMPLETED: 'LEVEL_COMPLETED'
            };

            this.checkpoints.update(deltaTime);

            if (!this.gameStarted || this.state === STATES.PAUSED) {
                this.hazards.update(deltaTime, false);
                return;
            }

            if (this.state !== STATES.PLAYING) {
                // Keep explosion/impact particles advancing while player, timer, hazards, and enemies freeze.
                this.hazards.update(deltaTime, false);
                return;
            }

            this.levelTimer += deltaTime;
            this.playerWeaponCooldown = Math.max(0, this.playerWeaponCooldown - deltaTime);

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
            const checkpointProgress = this.checkpoints.getProgress();
            if (checkpointProgress.completed > this.lastCheckpointCount) {
                this.lastCheckpointCount = checkpointProgress.completed;
                this.audio?.play('checkpoint');
            }

            if (this.checkpoints.checkFinishLine(this.tank, this.collision)) {
                this.triggerMissionCompleted();
                return;
            }

            if (this.input.isActionActive('ACTION')) this.firePlayerWeapon();
            this.updatePlayerProjectiles(deltaTime);

            // 7. Update enemy tank AI and close-range attacks with cooldown & LOS check
            for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
                const enemy = this.enemies[i];
                enemy.update(
                    deltaTime,
                    this.tank,
                    this.collision,
                    this.hazards.staticObstacles,
                    this.hazards.movingObstacles
                );
                if (enemy.destroyed) {
                    if (enemy.deathTimer <= 0) this.enemies.splice(i, 1);
                    continue;
                }

                const attack = enemy.tryAttackPlayer(
                    this.tank,
                    this.collision,
                    this.combatObstacles
                );
                if (attack && attack.attacked) {
                    this.spawnEnemyProjectile(enemy, attack);
                }
            }

            this.updateEnemyProjectiles(deltaTime);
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
            this.renderProjectiles(ctx);
            this.renderPlayerProjectiles(ctx);
            this.hazards.renderExplosions(ctx);

            const cpProgress = this.checkpoints.getProgress();
            this.hud.render(ctx, {
                level: this.levels.currentLevel,
                totalLevels: this.levels.totalLevels,
                levelTimer: this.levelTimer,
                enemyCount: this.enemies.filter((enemy) => !enemy.destroyed).length,
                checkpointsCompleted: cpProgress.completed,
                totalCheckpoints: cpProgress.total,
                statusMessage: this.checkpoints.statusTimer > 0 ? this.checkpoints.statusMessage : '',
                statusTone: this.checkpoints.statusTone,
                health: this.tank.health,
                maxHealth: this.tank.maxHealth,
                weaponCooldown: this.playerWeaponCooldown,
                state: this.state,
                fps: loopTelemetry ? loopTelemetry.fps : 60,
                frameCount: loopTelemetry ? loopTelemetry.frameCount : 0
            });
        }
    }

    globalScope.Game = Game;
})(window);
