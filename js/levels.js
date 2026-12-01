/**
 * TANK TRIAL (G0254)
 * Level management module (Phase 1 foundation).
 */

class LevelManager {
    constructor(totalLevels = GAME_CONFIG.TOTAL_LEVELS) {
        this.totalLevels = totalLevels;
        this.currentLevel = 1;
    }

    init() {
        this.currentLevel = 1;
    }
}
