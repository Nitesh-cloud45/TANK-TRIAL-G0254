/**
 * TANK TRIAL (G0254)
 * Player tank module (Phase 1 foundation).
 */

class Tank {
    constructor(config = GAME_CONFIG) {
        this.speed = config.PLAYER_MOVEMENT_SPEED;
        this.health = config.INITIAL_PLAYER_HEALTH;
        this.maxHealth = config.INITIAL_PLAYER_HEALTH;
    }
}
