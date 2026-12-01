/**
 * TANK TRIAL (G0254)
 * Heads-Up Display (HUD) module (Phase 1 foundation).
 */

class HUD {
    constructor(config = GAME_CONFIG) {
        this.config = config;
        this.initialized = false;
    }

    init() {
        this.initialized = true;
    }
}
