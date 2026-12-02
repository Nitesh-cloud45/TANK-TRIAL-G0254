/**
 * TANK TRIAL (G0254)
 * Phase 7: Battlefield boundary collision detection and clamping.
 */

(function (globalScope) {
    'use strict';

    /**
     * Manages collision and battlefield boundary constraints.
     */
    class CollisionSystem {
        /**
         * @param {object} config - Global GAME_CONFIG object.
         */
        constructor(config = GAME_CONFIG) {
            this.config = config;
            this.bounds = this.resolveBounds(config);
            this.initialized = false;
        }

        /**
         * Resolves numeric battlefield boundary limits from configuration.
         * @param {object} config
         * @returns {{ minX: number, minY: number, maxX: number, maxY: number }}
         */
        resolveBounds(config) {
            const cfg = (config && config.BATTLEFIELD_BOUNDS) || {};
            return {
                minX: cfg.MIN_X ?? 0,
                minY: cfg.MIN_Y ?? 0,
                maxX: cfg.MAX_X ?? (config ? config.CANVAS_WIDTH : 900),
                maxY: cfg.MAX_Y ?? (config ? config.CANVAS_HEIGHT : 600)
            };
        }

        /**
         * Initializes the collision subsystem.
         */
        init() {
            this.bounds = this.resolveBounds(this.config);
            this.initialized = true;
        }

        /**
         * Computes the tank's rotated axis-aligned bounding box in world coordinates,
         * accounting for hull, tracks, and cannon barrel at the current rotation.
         * @param {Tank} tank
         * @returns {{ left: number, right: number, top: number, bottom: number, minOffsetX: number, maxOffsetX: number, minOffsetY: number, maxOffsetY: number }}
         */
        getTankWorldBox(tank) {
            const extents = typeof tank.getRotatedExtents === 'function'
                ? tank.getRotatedExtents()
                : {
                    minOffsetX: -(tank.width / 2),
                    maxOffsetX: tank.width / 2,
                    minOffsetY: -(tank.height / 2),
                    maxOffsetY: tank.height / 2
                };

            return {
                left: tank.x + extents.minOffsetX,
                right: tank.x + extents.maxOffsetX,
                top: tank.y + extents.minOffsetY,
                bottom: tank.y + extents.maxOffsetY,
                ...extents
            };
        }

        /**
         * Clamps the tank's center position so no part of its rotated body or cannon
         * crosses outside the battlefield boundaries.
         * @param {Tank} tank
         * @param {{ minX: number, minY: number, maxX: number, maxY: number }} [bounds]
         * @returns {{ clampedX: boolean, clampedY: boolean }}
         */
        constrainTankToBounds(tank, bounds = this.bounds) {
            if (!tank) {
                return { clampedX: false, clampedY: false };
            }

            const box = this.getTankWorldBox(tank);
            const safeMinX = bounds.minX - box.minOffsetX;
            const safeMaxX = bounds.maxX - box.maxOffsetX;
            const safeMinY = bounds.minY - box.minOffsetY;
            const safeMaxY = bounds.maxY - box.maxOffsetY;

            const prevX = tank.x;
            const prevY = tank.y;

            if (safeMinX <= safeMaxX) {
                tank.x = Math.min(Math.max(tank.x, safeMinX), safeMaxX);
            }
            if (safeMinY <= safeMaxY) {
                tank.y = Math.min(Math.max(tank.y, safeMinY), safeMaxY);
            }

            const clampedX = tank.x !== prevX;
            const clampedY = tank.y !== prevY;

            // Bleed head-on velocity against walls without blocking diagonal wall sliding.
            if (typeof tank.velocity === 'number' && tank.velocity !== 0) {
                const movingPerpX = clampedX && Math.abs(Math.sin(tank.angle)) < 0.08;
                const movingPerpY = clampedY && Math.abs(Math.cos(tank.angle)) < 0.08;
                if ((clampedX && clampedY) || movingPerpX || movingPerpY) {
                    tank.velocity = 0;
                }
            }

            return {
                clampedX,
                clampedY
            };
        }
    }

    globalScope.CollisionSystem = CollisionSystem;
})(window);
