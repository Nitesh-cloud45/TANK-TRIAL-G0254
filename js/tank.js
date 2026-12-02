/**
 * TANK TRIAL (G0254)
 * Phase 4: Player tank state configuration and detailed top-down Canvas rendering.
 */

(function (globalScope) {
    'use strict';

    /**
     * Draws a rounded rectangle path without relying on optional browser-specific helpers.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} x
     * @param {number} y
     * @param {number} width
     * @param {number} height
     * @param {number} radius
     */
    function traceRoundedRect(ctx, x, y, width, height, radius) {
        const r = Math.min(radius, width / 2, height / 2);
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + width - r, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + r);
        ctx.lineTo(x + width, y + height - r);
        ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
        ctx.lineTo(x + r, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    /**
     * Renders the ground shadow beneath the tank hull and tracks.
     * Local orientation: +X is front, -X is rear.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} length
     * @param {number} width
     * @param {object} colors
     */
    function drawTankShadow(ctx, length, width, colors) {
        ctx.save();
        ctx.fillStyle = colors.shadow;
        traceRoundedRect(ctx, -length / 2 - 2, -width / 2 + 4, length + 4, width + 2, 6);
        ctx.fill();
        ctx.restore();
    }

    /**
     * Renders the left and right metallic tank tracks with segmented tread links.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} length
     * @param {number} width
     * @param {object} colors
     */
    function drawTankTracks(ctx, length, width, colors) {
        const trackLength = length;
        const trackWidth = 9;
        const halfLength = trackLength / 2;
        const trackPositionsY = [-width / 2, width / 2 - trackWidth];

        ctx.save();

        for (const ty of trackPositionsY) {
            // Main dark metallic track housing
            ctx.fillStyle = colors.trackBase;
            traceRoundedRect(ctx, -halfLength, ty, trackLength, trackWidth, 3);
            ctx.fill();

            ctx.strokeStyle = colors.trackBorder;
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // Individual segmented tread plates
            const segmentSpacing = 5;
            for (let sx = -halfLength + 3; sx <= halfLength - 4; sx += segmentSpacing) {
                ctx.fillStyle = colors.trackSegment;
                ctx.fillRect(sx, ty + 1, 2.6, trackWidth - 2);

                ctx.fillStyle = colors.trackHighlight;
                ctx.fillRect(sx, ty + 1.5, 1.1, trackWidth - 3);
            }

            // Front sprocket & rear idler metallic caps
            ctx.fillStyle = colors.trackHighlight;
            ctx.fillRect(halfLength - 3.5, ty + 2, 2, trackWidth - 4);
            ctx.fillRect(-halfLength + 1.5, ty + 2, 2, trackWidth - 4);
        }

        ctx.restore();
    }

    /**
     * Renders the olive-green armoured hull, sloped front glacis, engine deck, and details.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} length
     * @param {number} width
     * @param {object} colors
     */
    function drawTankHull(ctx, length, width, colors) {
        const hullLength = length - 4;
        const hullWidth = width - 12;
        const halfLen = hullLength / 2;
        const halfWid = hullWidth / 2;

        ctx.save();

        // Main armoured hull body with vertical metallic lighting gradient
        const hullGrad = ctx.createLinearGradient(0, -halfWid, 0, halfWid);
        hullGrad.addColorStop(0, colors.hullLight);
        hullGrad.addColorStop(0.5, colors.hullBase);
        hullGrad.addColorStop(1, colors.hullDark);

        ctx.fillStyle = hullGrad;
        traceRoundedRect(ctx, -halfLen, -halfWid, hullLength, hullWidth, 4);
        ctx.fill();

        ctx.strokeStyle = colors.trackBorder;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Subtle inner bevel highlight
        ctx.strokeStyle = colors.hullEdge;
        ctx.lineWidth = 1;
        traceRoundedRect(ctx, -halfLen + 1.5, -halfWid + 1.5, hullLength - 3, hullWidth - 3, 3);
        ctx.stroke();

        // Sloped front glacis armour plate (+X side)
        ctx.fillStyle = colors.hullLight;
        ctx.beginPath();
        ctx.moveTo(halfLen - 11, -halfWid + 2);
        ctx.lineTo(halfLen - 2, -halfWid + 4);
        ctx.lineTo(halfLen - 2, halfWid - 4);
        ctx.lineTo(halfLen - 11, halfWid - 2);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = colors.hullSeam;
        ctx.lineWidth = 1;
        ctx.stroke();

        // Front hull tactical amber marker stripe & armoured headlights
        ctx.fillStyle = colors.accentStripe;
        ctx.fillRect(halfLen - 5.5, -6, 2.2, 12);

        ctx.fillStyle = colors.headlight;
        ctx.fillRect(halfLen - 2.5, -halfWid + 3.5, 2, 3.2);
        ctx.fillRect(halfLen - 2.5, halfWid - 6.7, 2, 3.2);

        // Rear engine deck & cooling louver vents (-X side)
        const deckX = -halfLen + 3;
        const deckW = 13;
        const deckH = hullWidth - 8;
        ctx.fillStyle = colors.hullDark;
        traceRoundedRect(ctx, deckX, -deckH / 2, deckW, deckH, 2);
        ctx.fill();
        ctx.strokeStyle = colors.hullSeam;
        ctx.stroke();

        ctx.fillStyle = colors.engineVent;
        for (let vy = -deckH / 2 + 3; vy <= deckH / 2 - 4; vy += 4) {
            ctx.fillRect(deckX + 2.5, vy, deckW - 5, 2);
        }

        // Dual rear exhaust pipes
        ctx.fillStyle = colors.cannonDark;
        ctx.fillRect(-halfLen - 2, -halfWid + 4, 3, 3);
        ctx.fillRect(-halfLen - 2, halfWid - 7, 3, 3);

        // Armour panel seam lines and hull rivets
        ctx.strokeStyle = colors.hullSeam;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(halfLen - 12, -halfWid + 2);
        ctx.lineTo(halfLen - 12, halfWid - 2);
        ctx.moveTo(-halfLen + 17, -halfWid + 2);
        ctx.lineTo(-halfLen + 17, halfWid - 2);
        ctx.stroke();

        ctx.fillStyle = colors.hullEdge;
        const rivetCoords = [
            [halfLen - 14, -halfWid + 3.5],
            [halfLen - 14, halfWid - 3.5],
            [-halfLen + 19, -halfWid + 3.5],
            [-halfLen + 19, halfWid - 3.5]
        ];
        for (const [rx, ry] of rivetCoords) {
            ctx.beginPath();
            ctx.arc(rx, ry, 1, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    /**
     * Renders the central rotating turret, cannon barrel, mantlet, and commander hatches.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} turretAngle
     * @param {object} colors
     */
    function drawTankTurret(ctx, turretAngle, colors) {
        ctx.save();
        ctx.rotate(turretAngle);

        // Turret drop shadow on hull deck
        ctx.fillStyle = 'rgba(10, 14, 9, 0.35)';
        ctx.beginPath();
        ctx.arc(1, 2, 13, 0, Math.PI * 2);
        ctx.fill();

        // Main cannon barrel extending forward (+X)
        const barrelLength = 30;
        const barrelRadius = 2.6;
        const barrelGrad = ctx.createLinearGradient(0, -barrelRadius, 0, barrelRadius);
        barrelGrad.addColorStop(0, colors.cannonLight);
        barrelGrad.addColorStop(0.5, colors.cannonBase);
        barrelGrad.addColorStop(1, colors.cannonDark);

        // Barrel shadow
        ctx.fillStyle = 'rgba(10, 14, 9, 0.3)';
        ctx.fillRect(8, -barrelRadius + 2, barrelLength, barrelRadius * 2);

        // Cannon tube
        ctx.fillStyle = barrelGrad;
        ctx.fillRect(8, -barrelRadius, barrelLength, barrelRadius * 2);
        ctx.strokeStyle = colors.trackBorder;
        ctx.lineWidth = 1;
        ctx.strokeRect(8, -barrelRadius, barrelLength, barrelRadius * 2);

        // Bore evacuator collar mid-barrel
        ctx.fillStyle = colors.cannonLight;
        ctx.fillRect(19, -3.5, 6, 7);
        ctx.strokeStyle = colors.cannonDark;
        ctx.strokeRect(19, -3.5, 6, 7);

        // Muzzle brake at barrel tip
        ctx.fillStyle = colors.cannonDark;
        ctx.fillRect(8 + barrelLength - 4, -3.6, 5, 7.2);
        ctx.strokeStyle = colors.trackBorder;
        ctx.strokeRect(8 + barrelLength - 4, -3.6, 5, 7.2);

        // Gun mantlet housing connecting barrel to turret
        ctx.fillStyle = colors.turretDark;
        traceRoundedRect(ctx, 6, -6.5, 7, 13, 2);
        ctx.fill();
        ctx.strokeStyle = colors.trackBorder;
        ctx.stroke();

        // Chamfered cast-steel turret body
        const turretGrad = ctx.createRadialGradient(-3, -3, 2, 0, 0, 15);
        turretGrad.addColorStop(0, colors.turretLight);
        turretGrad.addColorStop(0.65, colors.turretBase);
        turretGrad.addColorStop(1, colors.turretDark);

        ctx.fillStyle = turretGrad;
        ctx.beginPath();
        ctx.moveTo(10, -8);
        ctx.lineTo(10, 8);
        ctx.lineTo(1, 12.5);
        ctx.lineTo(-11, 10.5);
        ctx.lineTo(-14, 6);
        ctx.lineTo(-14, -6);
        ctx.lineTo(-11, -10.5);
        ctx.lineTo(1, -12.5);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = colors.trackBorder;
        ctx.lineWidth = 1.3;
        ctx.stroke();

        // Turret rim highlight
        ctx.strokeStyle = colors.hullEdge;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(-1, 0, 9.5, Math.PI * 0.65, Math.PI * 1.45);
        ctx.stroke();

        // Commander's circular cupola hatch
        ctx.fillStyle = colors.hatchBase;
        ctx.beginPath();
        ctx.arc(-3, -4, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = colors.hatchRim;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Secondary loader hatch
        ctx.fillStyle = colors.hatchBase;
        ctx.beginPath();
        ctx.arc(-2.5, 4.5, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = colors.hullSeam;
        ctx.lineWidth = 1;
        ctx.stroke();

        // Rear turret radio antenna mount
        ctx.fillStyle = colors.cannonDark;
        ctx.beginPath();
        ctx.arc(-11.5, -5.5, 1.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    /**
     * Clamps a numeric value between min and max inclusive.
     * @param {number} value
     * @param {number} min
     * @param {number} max
     * @returns {number}
     */
    function clampValue(value, min, max) {
        return Math.min(Math.max(value, min), max);
    }

    /**
     * Moves a scalar velocity smoothly toward zero by a friction step.
     * @param {number} current
     * @param {number} frictionDelta
     * @returns {number}
     */
    function applyFrictionTowardZero(current, frictionDelta) {
        if (current > 0) {
            return Math.max(0, current - frictionDelta);
        }
        if (current < 0) {
            return Math.min(0, current + frictionDelta);
        }
        return 0;
    }

    /**
     * Normalizes an angle in radians to the [-PI, PI] range.
     * @param {number} angle
     * @returns {number}
     */
    function normalizeAngle(angle) {
        let normalized = angle % (Math.PI * 2);
        if (normalized > Math.PI) {
            normalized -= Math.PI * 2;
        } else if (normalized < -Math.PI) {
            normalized += Math.PI * 2;
        }
        return normalized;
    }

    /**
     * Player Tank entity encapsulating state, configuration, and rendering entry point.
     */
    class Tank {
        /**
         * @param {object} config - Global GAME_CONFIG object.
         */
        constructor(config = GAME_CONFIG) {
            const tankCfg = config.TANK || {};

            // Core position & dimensions
            this.x = tankCfg.START_X ?? 450;
            this.y = tankCfg.START_Y ?? 536;
            this.width = tankCfg.WIDTH ?? 42;
            this.height = tankCfg.HEIGHT ?? 52;
            this.cannonTipOffset = tankCfg.CANNON_TIP_OFFSET ?? 39;
            this.cannonHalfWidth = tankCfg.CANNON_HALF_WIDTH ?? 3.6;

            // Rotation state (radians; -PI/2 points North)
            this.angle = tankCfg.INITIAL_ROTATION ?? -Math.PI / 2;
            this.turretAngle = tankCfg.INITIAL_TURRET_ANGLE ?? 0;

            // Movement & physics configuration
            this.speed = tankCfg.MOVE_SPEED ?? config.PLAYER_MOVEMENT_SPEED;
            this.maxForwardSpeed = tankCfg.MAX_FORWARD_SPEED ?? this.speed;
            this.maxReverseSpeed = tankCfg.MAX_REVERSE_SPEED ?? Math.round(this.speed * 0.75);
            this.acceleration = tankCfg.ACCELERATION ?? 420;
            this.reverseAcceleration = tankCfg.REVERSE_ACCELERATION ?? 340;
            this.deceleration = tankCfg.DECELERATION ?? 520;
            this.friction = tankCfg.FRICTION ?? 280;

            this.rotationSpeed = tankCfg.ROTATION_SPEED ?? 2.8;
            this.maxAngularSpeed = tankCfg.MAX_ANGULAR_SPEED ?? this.rotationSpeed;
            this.angularAcceleration = tankCfg.ANGULAR_ACCELERATION ?? 14.0;
            this.angularFriction = tankCfg.ANGULAR_FRICTION ?? 12.0;
            this.turretRotationSpeed = tankCfg.TURRET_ROTATION_SPEED ?? 3.2;

            // Dynamic linear and angular velocity state
            this.velocity = 0;
            this.angularVelocity = 0;

            // Health state preserved from Phase 1
            this.health = config.INITIAL_PLAYER_HEALTH;
            this.maxHealth = config.INITIAL_PLAYER_HEALTH;

            // Visual configuration kept separate from coordinates
            this.colors = tankCfg.COLORS || {};
            this.config = config;
        }

        /**
         * Resets the tank back to its configured starting position and orientation.
         */
        reset() {
            const tankCfg = this.config.TANK || {};
            this.x = tankCfg.START_X ?? 450;
            this.y = tankCfg.START_Y ?? 536;
            this.angle = tankCfg.INITIAL_ROTATION ?? -Math.PI / 2;
            this.turretAngle = tankCfg.INITIAL_TURRET_ANGLE ?? 0;
            this.velocity = 0;
            this.angularVelocity = 0;
            this.health = this.maxHealth;
        }

        /**
         * Updates tank velocity, angular velocity, orientation, and position using
         * delta-time acceleration, active braking deceleration, and realistic friction.
         * @param {number} deltaTime - Clamped frame elapsed seconds.
         * @param {InputManager} input - Active input manager instance.
         */
        update(deltaTime, input) {
            if (!input || typeof deltaTime !== 'number' || deltaTime <= 0) {
                return;
            }

            const controls = typeof input.getControlState === 'function'
                ? input.getControlState()
                : {
                    forward: input.isActionActive('FORWARD'),
                    backward: input.isActionActive('BACKWARD'),
                    turnLeft: input.isActionActive('TURN_LEFT'),
                    turnRight: input.isActionActive('TURN_RIGHT')
                };

            const turnDirection = (controls.turnRight ? 1 : 0) - (controls.turnLeft ? 1 : 0);
            const moveDirection = (controls.forward ? 1 : 0) - (controls.backward ? 1 : 0);

            // Angular velocity acceleration, braking, and rotational friction
            if (turnDirection !== 0) {
                const reversingTurn = (turnDirection > 0 && this.angularVelocity < 0) ||
                    (turnDirection < 0 && this.angularVelocity > 0);
                const angularRate = reversingTurn
                    ? this.angularAcceleration + this.angularFriction
                    : this.angularAcceleration;
                this.angularVelocity += turnDirection * angularRate * deltaTime;
                this.angularVelocity = clampValue(
                    this.angularVelocity,
                    -this.maxAngularSpeed,
                    this.maxAngularSpeed
                );
            } else {
                this.angularVelocity = applyFrictionTowardZero(
                    this.angularVelocity,
                    this.angularFriction * deltaTime
                );
                if (Math.abs(this.angularVelocity) < 0.02) {
                    this.angularVelocity = 0;
                }
            }

            const angularDelta = this.angularVelocity * deltaTime;
            // Midpoint angle integration keeps curved motion consistent across frame rates.
            const moveAngle = this.angle + angularDelta * 0.5;

            if (angularDelta !== 0) {
                this.angle = normalizeAngle(this.angle + angularDelta);
            }

            // Linear velocity acceleration, active braking deceleration, and coasting friction
            if (moveDirection > 0) {
                const accel = this.velocity < 0 ? this.deceleration : this.acceleration;
                this.velocity += accel * deltaTime;
            } else if (moveDirection < 0) {
                const accel = this.velocity > 0 ? this.deceleration : this.reverseAcceleration;
                this.velocity -= accel * deltaTime;
            } else {
                this.velocity = applyFrictionTowardZero(
                    this.velocity,
                    this.friction * deltaTime
                );
                if (Math.abs(this.velocity) < 1.5) {
                    this.velocity = 0;
                }
            }

            this.velocity = clampValue(
                this.velocity,
                -this.maxReverseSpeed,
                this.maxForwardSpeed
            );

            if (this.velocity !== 0) {
                const dirX = Math.cos(moveAngle);
                const dirY = Math.sin(moveAngle);
                const distance = this.velocity * deltaTime;

                this.x += dirX * distance;
                this.y += dirY * distance;
            }
        }

        /**
         * Computes world-space min/max X and Y offsets from tank center (x, y)
         * covering the rotated hull, tracks, and cannon muzzle.
         * @returns {{ minOffsetX: number, maxOffsetX: number, minOffsetY: number, maxOffsetY: number }}
         */
        getRotatedExtents() {
            const halfLength = this.height / 2;
            const halfWidth = this.width / 2;

            const cosH = Math.cos(this.angle);
            const sinH = Math.sin(this.angle);
            const hullExtentX = Math.abs(halfLength * cosH) + Math.abs(halfWidth * sinH);
            const hullExtentY = Math.abs(halfLength * sinH) + Math.abs(halfWidth * cosH);

            const turretWorldAngle = this.angle + this.turretAngle;
            const cosT = Math.cos(turretWorldAngle);
            const sinT = Math.sin(turretWorldAngle);

            const tip = this.cannonTipOffset;
            const cHalf = this.cannonHalfWidth;
            const tipDx1 = tip * cosT - cHalf * sinT;
            const tipDy1 = tip * sinT + cHalf * cosT;
            const tipDx2 = tip * cosT + cHalf * sinT;
            const tipDy2 = tip * sinT - cHalf * cosT;

            return {
                minOffsetX: Math.min(-hullExtentX, tipDx1, tipDx2),
                maxOffsetX: Math.max(hullExtentX, tipDx1, tipDx2),
                minOffsetY: Math.min(-hullExtentY, tipDy1, tipDy2),
                maxOffsetY: Math.max(hullExtentY, tipDy1, tipDy2)
            };
        }

        /**
         * Renders the complete tank onto the canvas using isolated Canvas transforms.
         * @param {CanvasRenderingContext2D} ctx
         */
        render(ctx) {
            if (!ctx) {
                return;
            }

            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate(this.angle);

            drawTankShadow(ctx, this.height, this.width, this.colors);
            drawTankTracks(ctx, this.height, this.width, this.colors);
            drawTankHull(ctx, this.height, this.width, this.colors);
            drawTankTurret(ctx, this.turretAngle, this.colors);

            ctx.restore();
        }
    }

    globalScope.Tank = Tank;
})(window);
