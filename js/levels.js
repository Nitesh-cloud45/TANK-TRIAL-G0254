/**
 * TANK TRIAL (G0254)
 * Phase 10: Level configuration loader and 5-sector progression manager.
 */

(function (globalScope) {
    'use strict';

    /**
     * Deep-clones plain level blueprint items without mutating GAME_CONFIG.
     * @param {Array<object>} items
     * @returns {Array<object>}
     */
    function cloneItems(items) {
        if (!Array.isArray(items)) {
            return [];
        }
        return items.map((item) => {
            const copy = { ...item };
            if (Array.isArray(item.patrolPath)) {
                copy.patrolPath = item.patrolPath.map((pt) => ({ ...pt }));
            }
            return copy;
        });
    }

    /**
     * Manages level definitions, active level state, and level resets across 5 playable levels.
     */
    class LevelManager {
        /**
         * @param {number} [totalLevels]
         * @param {object} [config]
         */
        constructor(totalLevels = GAME_CONFIG.TOTAL_LEVELS, config = GAME_CONFIG) {
            this.config = config;
            this.totalLevels = totalLevels;
            this.currentLevel = 1;
            this.currentLevelData = null;
        }

        /**
         * Initializes the level manager at Level 1.
         */
        init() {
            this.loadLevel(1);
        }

        /**
         * Retrieves the static blueprint for a given level number (1..TOTAL_LEVELS).
         * @param {number} levelNumber
         * @returns {object | null}
         */
        getLevelConfig(levelNumber) {
            const levels = (this.config && this.config.LEVELS) || [];
            const clamped = Math.min(Math.max(1, levelNumber), this.totalLevels);
            return levels.find((lvl) => lvl.levelNumber === clamped) || levels[0] || null;
        }

        /**
         * Loads fresh mutable runtime data for the specified level number.
         * @param {number} levelNumber
         * @returns {object}
         */
        loadLevel(levelNumber = this.currentLevel) {
            const clamped = Math.min(Math.max(1, levelNumber), this.totalLevels);
            this.currentLevel = clamped;
            const blueprint = this.getLevelConfig(clamped);

            if (!blueprint) {
                this.currentLevelData = {
                    levelNumber: clamped,
                    name: `SECTOR 0${clamped}`,
                    playerStart: {
                        x: this.config.TANK.START_X,
                        y: this.config.TANK.START_Y,
                        angle: this.config.TANK.INITIAL_ROTATION
                    },
                    finishZone: { x: 376, y: 42, width: 148, height: 34 },
                    checkpoints: [],
                    staticObstacles: cloneItems(this.config.OBSTACLES ? this.config.OBSTACLES.LAYOUT : []),
                    dangerousObstacles: [],
                    movingObstacles: [],
                    enemies: []
                };
                return this.currentLevelData;
            }

            this.currentLevelData = {
                levelNumber: blueprint.levelNumber,
                name: blueprint.name,
                displayName: blueprint.displayName || blueprint.name,
                difficulty: blueprint.difficulty || 'Standard',
                terrainTheme: blueprint.terrainTheme || 'woodland_road',
                seed: blueprint.seed || null,
                startZone: blueprint.startZone ? { ...blueprint.startZone } : null,
                roadWaypoints: cloneItems(blueprint.roadWaypoints),
                playerStart: { ...blueprint.playerStart },
                checkpoints: cloneItems(blueprint.checkpoints),
                finishZone: blueprint.finishZone ? { ...blueprint.finishZone } : { x: 376, y: 42, width: 148, height: 34 },
                staticObstacles: cloneItems(blueprint.staticObstacles),
                dangerousObstacles: cloneItems(blueprint.dangerousObstacles),
                movingObstacles: cloneItems(blueprint.movingObstacles),
                enemies: cloneItems(blueprint.enemies)
            };

            return this.currentLevelData;
        }

        /**
         * Reloads the current level from its initial blueprint.
         * @returns {object}
         */
        resetCurrentLevel() {
            return this.loadLevel(this.currentLevel);
        }

        /**
         * Returns the active level's loaded runtime data.
         * @returns {object | null}
         */
        getCurrentLevelData() {
            return this.currentLevelData;
        }

        /**
         * Returns counts of configured elements in the active level for HUD/diagnostics.
         * @returns {object}
         */
        getSummary() {
            const data = this.currentLevelData || {};
            return {
                level: this.currentLevel,
                totalLevels: this.totalLevels,
                name: data.name || `SECTOR 0${this.currentLevel}`,
                staticCount: (data.staticObstacles || []).length,
                dangerousCount: (data.dangerousObstacles || []).length,
                movingCount: (data.movingObstacles || []).length,
                checkpointCount: (data.checkpoints || []).length,
                enemyCount: (data.enemies || []).length
            };
        }
    }

    globalScope.LevelManager = LevelManager;
})(window);
