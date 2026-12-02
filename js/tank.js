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
            this.damageFlashTimer = 0;
            this.respawnEffectTimer = 0;
            this.respawnEffectDuration = 1.1;
            this.muzzleFlashTimer = 0;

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
            this.damageFlashTimer = 0;
            this.respawnEffectTimer = 0;
            this.muzzleFlashTimer = 0;
        }

        /**
         * Restores the tank cleanly to a saved checkpoint or level spawn point with a respawn effect.
         * @param {number} x
         * @param {number} y
         * @param {number} angle
         */
        respawnAt(x, y, angle) {
            const tankCfg = this.config.TANK || {};
            this.x = x;
            this.y = y;
            this.angle = typeof angle === 'number' ? angle : (tankCfg.INITIAL_ROTATION ?? -Math.PI / 2);
            this.turretAngle = tankCfg.INITIAL_TURRET_ANGLE ?? 0;
            this.velocity = 0;
            this.angularVelocity = 0;
            this.health = this.maxHealth;
            this.damageFlashTimer = 0;
            this.respawnEffectTimer = this.respawnEffectDuration;
            this.muzzleFlashTimer = 0;
        }

        /**
         * Applies damage to the player tank, clamping health at 0 and triggering a flash.
         * @param {number} amount
         * @returns {number} Remaining health.
         */
        takeDamage(amount) {
            if (typeof amount !== 'number' || amount <= 0) {
                return this.health;
            }
            this.health = Math.max(0, this.health - amount);
            this.damageFlashTimer = 0.25;
            return this.health;
        }

        /**
         * Returns true when player tank health has reached zero.
         * @returns {boolean}
         */
        isDestroyed() {
            return this.health <= 0;
        }

        /**
         * Updates tank velocity, angular velocity, orientation, and position using
         * delta-time acceleration, active braking deceleration, and realistic friction.
         * @param {number} deltaTime - Clamped frame elapsed seconds.
         * @param {InputManager} input - Active input manager instance.
         */
        update(deltaTime, input) {
            if (typeof deltaTime !== 'number' || deltaTime <= 0) {
                return;
            }

            if (this.damageFlashTimer > 0) {
                this.damageFlashTimer = Math.max(0, this.damageFlashTimer - deltaTime);
            }
            if (this.respawnEffectTimer > 0) {
                this.respawnEffectTimer = Math.max(0, this.respawnEffectTimer - deltaTime);
            }
            if (this.muzzleFlashTimer > 0) {
                this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - deltaTime);
            }

            if (!input) {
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

            if (this.muzzleFlashTimer > 0) {
                const muzzleX = Math.cos(this.turretAngle) * this.cannonTipOffset;
                const muzzleY = Math.sin(this.turretAngle) * this.cannonTipOffset;
                const alpha = Math.min(1, this.muzzleFlashTimer / 0.12);
                ctx.fillStyle = `rgba(255, 202, 86, ${alpha.toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(muzzleX, muzzleY, 8 + (1 - alpha) * 4, 0, Math.PI * 2);
                ctx.fill();
            }

            // Short red/amber impact flash overlay when damaged
            if (this.damageFlashTimer > 0) {
                const flashAlpha = Math.min(0.6, (this.damageFlashTimer / 0.25) * 0.55);
                ctx.fillStyle = `rgba(232, 64, 52, ${flashAlpha.toFixed(3)})`;
                traceRoundedRect(ctx, -this.height / 2, -this.width / 2, this.height, this.width, 5);
                ctx.fill();
            }

            // Brief respawn pulse shimmer on the hull
            if (this.respawnEffectTimer > 0) {
                const shimmerAlpha = 0.22 + 0.18 * Math.sin(this.respawnEffectTimer * 26);
                ctx.fillStyle = `rgba(105, 240, 174, ${shimmerAlpha.toFixed(3)})`;
                traceRoundedRect(ctx, -this.height / 2, -this.width / 2, this.height, this.width, 5);
                ctx.fill();
            }

            ctx.restore();

            // World-space expanding respawn aura around the tank
            if (this.respawnEffectTimer > 0) {
                const progress = 1 - Math.min(1, this.respawnEffectTimer / this.respawnEffectDuration);
                const ringRadius = 26 + progress * 24;
                const alpha = Math.max(0, 1 - progress);
                ctx.save();
                ctx.strokeStyle = `rgba(105, 240, 174, ${alpha.toFixed(3)})`;
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.arc(this.x, this.y, ringRadius, 0, Math.PI * 2);
                ctx.stroke();

                ctx.strokeStyle = `rgba(242, 208, 107, ${(alpha * 0.75).toFixed(3)})`;
                ctx.lineWidth = 1.5;
                ctx.setLineDash([5, 5]);
                ctx.beginPath();
                ctx.arc(this.x, this.y, 28, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }
        }
    }

    /**
     * Enemy Tank entity with Patrol, Suspicious/Detection, and Pursuit AI states.
     * Shares geometric proportions and boundary/obstacle compatibility with Tank.
     */
    class EnemyTank {
        /**
         * @param {object} enemyCfg - Per-enemy level blueprint.
         * @param {object} [config] - Global GAME_CONFIG object.
         */
        constructor(enemyCfg, config = GAME_CONFIG) {
            const aiCfg = (config && config.ENEMY_AI) || {};
            const navCfg = (config && config.ENEMY_NAVIGATION) || {};
            this.config = config;
            this.aiConfig = aiCfg;
            this.navigationConfig = navCfg;
            this.colors = aiCfg.COLORS || {};
            this.indicatorColors = aiCfg.INDICATOR_COLORS || {
                PATROL: '#3ecf5e',
                SUSPICIOUS: '#f0b429',
                PURSUIT: '#e84848'
            };

            this.id = enemyCfg.id || 'enemy';
            this.enemyType = ['SCOUT', 'GUARD', 'HEAVY'].includes(enemyCfg.enemyType)
                ? enemyCfg.enemyType
                : 'GUARD';
            const typeCfg = (config && config.ENEMY_TYPES && config.ENEMY_TYPES[this.enemyType]) || {};
            this.width = enemyCfg.width ?? aiCfg.DEFAULT_WIDTH ?? 40;
            this.height = enemyCfg.height ?? aiCfg.DEFAULT_HEIGHT ?? 50;
            this.cannonTipOffset = 36;
            this.cannonHalfWidth = 3.5;

            this.patrolPath = Array.isArray(enemyCfg.patrolPath) && enemyCfg.patrolPath.length > 0
                ? enemyCfg.patrolPath.map((pt) => ({ x: pt.x, y: pt.y }))
                : [{ x: enemyCfg.x ?? 450, y: enemyCfg.y ?? 100 }];

            this.initialAngle = enemyCfg.initialAngle ?? 0;
            this.speed = (enemyCfg.speed ?? aiCfg.DEFAULT_SPEED ?? 88) * (typeCfg.speedMultiplier ?? 1);
            this.health = enemyCfg.health ?? typeCfg.health ?? 100;
            this.maxHealth = this.health;
            this.pursuitSpeed = this.speed * (aiCfg.DEFAULT_PURSUIT_MULTIPLIER ?? 1.25);
            this.rotationSpeed = enemyCfg.rotationSpeed ?? aiCfg.DEFAULT_ROTATION_SPEED ?? 2.4;

            this.detectionRange = enemyCfg.detectionRange ?? typeCfg.detectionRange ?? aiCfg.DEFAULT_DETECTION_RANGE ?? 210;
            this.suspicionRange = enemyCfg.suspicionRange ?? aiCfg.DEFAULT_SUSPICION_RANGE ?? 260;
            this.fovRadians = enemyCfg.fovRadians ?? typeCfg.fovRadians ?? aiCfg.DEFAULT_FOV_RADIANS ?? (Math.PI * 0.56);
            this.suspicionToPursuitTime = aiCfg.SUSPICION_TO_PURSUIT_TIME ?? 0.45;
            this.lostSightGraceTime = aiCfg.LOST_SIGHT_GRACE_TIME ?? 1.4;

            this.attackRange = enemyCfg.attackRange ?? typeCfg.attackRange ?? aiCfg.ATTACK_RANGE ?? 98;
            this.attackDamage = enemyCfg.attackDamage ?? typeCfg.attackDamage ?? aiCfg.ATTACK_DAMAGE ?? 25;
            this.attackCooldownDuration = enemyCfg.attackCooldown ?? typeCfg.attackCooldown ?? aiCfg.ATTACK_COOLDOWN ?? 1.1;
            this.projectileSpeed = enemyCfg.projectileSpeed ?? typeCfg.projectileSpeed ?? 220;
            this.attackFovRadians = enemyCfg.attackFovRadians ?? aiCfg.ATTACK_FOV_RADIANS ?? 0.7;
            this.standoffDistance = aiCfg.STANDOFF_DISTANCE ?? 56;

            this.reset();
        }

        /**
         * Resets enemy tank position, patrol index, and AI state.
         */
        reset() {
            const start = this.patrolPath[0];
            this.x = start.x;
            this.y = start.y;
            this.angle = this.initialAngle;
            this.turretAngle = 0;
            this.velocity = 0;

            this.waypointIndex = this.patrolPath.length > 1 ? 1 : 0;
            this.aiState = (this.aiConfig.STATES && this.aiConfig.STATES.PATROL) || 'PATROL';
            this.suspicionTimer = 0;
            this.lostSightTimer = 0;
            this.lastSeenX = this.x;
            this.lastSeenY = this.y;
            this.hasLineOfSight = false;
            this.attackCooldown = 0;
            this.muzzleFlashTimer = 0;
            this.lastAttackTargetX = this.x;
            this.lastAttackTargetY = this.y;
            this.health = this.maxHealth;
            this.hitFlashTimer = 0;
            this.destroyed = false;
            this.deathTimer = 0;
            this.navigationPath = [];
            this.navigationIndex = 0;
            this.pathRecalcTimer = 0;
            this.navigationTargetX = NaN;
            this.navigationTargetY = NaN;
            this.noRouteTimer = 0;
            this.stuckSampleTimer = 0;
            this.stuckExpectedDistance = 0;
            this.stuckSampleX = this.x;
            this.stuckSampleY = this.y;
            this.stuckRecoveryCount = 0;
            this.recoveryTimer = 0;
            this.recoveryDirection = 1;
            this.pursuitSuppressedTimer = 0;
        }

        /**
         * Clears active attack/pursuit state after the player respawns at a checkpoint.
         * Repositions enemies that were right on top of the respawn zone back to their patrol start.
         * @param {number} [respawnX]
         * @param {number} [respawnY]
         */
        resetAttackStateOnRespawn(respawnX, respawnY) {
            this.aiState = (this.aiConfig.STATES && this.aiConfig.STATES.PATROL) || 'PATROL';
            this.suspicionTimer = 0;
            this.lostSightTimer = 0;
            this.hasLineOfSight = false;
            this.attackCooldown = 0;
            this.muzzleFlashTimer = 0;
            this.velocity = 0;
            this.navigationPath.length = 0;
            this.navigationIndex = 0;
            this.pathRecalcTimer = 0;
            this.noRouteTimer = 0;
            this.stuckSampleTimer = 0;
            this.stuckExpectedDistance = 0;
            this.stuckSampleX = this.x;
            this.stuckSampleY = this.y;
            this.stuckRecoveryCount = 0;
            this.recoveryTimer = 0;
            this.pursuitSuppressedTimer = 0;

            if (typeof respawnX === 'number' && typeof respawnY === 'number') {
                const distToRespawn = Math.hypot(respawnX - this.x, respawnY - this.y);
                if (distToRespawn < 145) {
                    const start = this.patrolPath[0];
                    this.x = start.x;
                    this.y = start.y;
                    this.angle = this.initialAngle;
                    this.waypointIndex = this.patrolPath.length > 1 ? 1 : 0;
                }
            }

            this.lastSeenX = this.x;
            this.lastSeenY = this.y;
            this.lastAttackTargetX = this.x;
            this.lastAttackTargetY = this.y;
            this.stuckSampleX = this.x;
            this.stuckSampleY = this.y;
            this.stuckSampleX = this.x;
            this.stuckSampleY = this.y;
        }

        takeDamage(amount) {
            if (this.destroyed || typeof amount !== 'number' || amount <= 0) return false;
            this.health = Math.max(0, this.health - amount);
            this.hitFlashTimer = 0.18;
            if (this.health > 0) return false;
            this.destroyed = true;
            this.deathTimer = 0.9;
            this.velocity = 0;
            this.muzzleFlashTimer = 0;
            this.hasLineOfSight = false;
            return true;
        }

        /**
         * Computes rotated world extents for boundary clamping.
         * @returns {{ minOffsetX: number, maxOffsetX: number, minOffsetY: number, maxOffsetY: number }}
         */
        getRotatedExtents() {
            const halfLength = this.height * 0.5;
            const halfWidth = this.width * 0.5;
            const cosH = Math.cos(this.angle);
            const sinH = Math.sin(this.angle);
            const hullExtentX = Math.abs(halfLength * cosH) + Math.abs(halfWidth * sinH);
            const hullExtentY = Math.abs(halfLength * sinH) + Math.abs(halfWidth * cosH);

            const cosT = Math.cos(this.angle + this.turretAngle);
            const sinT = Math.sin(this.angle + this.turretAngle);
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
         * Smoothly rotates toward a target angle within max delta rotation.
         * @param {number} targetAngle
         * @param {number} deltaTime
         * @returns {number} Remaining angular difference in radians.
         */
        rotateToward(targetAngle, deltaTime) {
            const diff = normalizeAngle(targetAngle - this.angle);
            const maxStep = this.rotationSpeed * deltaTime;
            if (Math.abs(diff) <= maxStep) {
                this.angle = normalizeAngle(targetAngle);
                return 0;
            }
            this.angle = normalizeAngle(this.angle + Math.sign(diff) * maxStep);
            return diff - Math.sign(diff) * maxStep;
        }

        /**
         * Evaluates whether the player lies inside FOV + range and has unobstructed line of sight.
         * @param {Tank} playerTank
         * @param {CollisionSystem} collision
         * @param {Array<object>} staticObstacles
         * @returns {{ inDetectionCone: boolean, inSuspicionCone: boolean, dist: number, lineOfSight: boolean }}
         */
        sensePlayer(playerTank, collision, staticObstacles) {
            const dx = playerTank.x - this.x;
            const dy = playerTank.y - this.y;
            const dist = Math.hypot(dx, dy);

            if (dist > this.suspicionRange) {
                return { inDetectionCone: false, inSuspicionCone: false, dist, lineOfSight: false };
            }

            const angleToPlayer = Math.atan2(dy, dx);
            const angleDiff = Math.abs(normalizeAngle(angleToPlayer - this.angle));
            const halfFov = this.fovRadians * 0.5;

            if (angleDiff > halfFov) {
                return { inDetectionCone: false, inSuspicionCone: false, dist, lineOfSight: false };
            }

            const lineOfSight = collision && typeof collision.hasLineOfSight === 'function'
                ? collision.hasLineOfSight(this.x, this.y, playerTank.x, playerTank.y, staticObstacles)
                : true;

            if (!lineOfSight) {
                return { inDetectionCone: false, inSuspicionCone: false, dist, lineOfSight: false };
            }

            return {
                inDetectionCone: dist <= this.detectionRange,
                inSuspicionCone: dist <= this.suspicionRange,
                dist,
                lineOfSight: true
            };
        }

        /**
         * Attempts a close-range cannon blast attack against the player tank when in range,
         * aimed within attack FOV, cooldown elapsed, and line of sight is unobstructed by static obstacles.
         * @param {Tank} playerTank
         * @param {CollisionSystem} collision
         * @param {Array<object>} staticObstacles
         * @returns {{ attacked: boolean, damage: number, hitX: number, hitY: number } | null}
         */
        tryAttackPlayer(playerTank, collision, staticObstacles) {
            if (!playerTank || this.attackCooldown > 0) {
                return null;
            }

            const dx = playerTank.x - this.x;
            const dy = playerTank.y - this.y;
            const dist = Math.hypot(dx, dy);
            if (dist > this.attackRange) {
                return null;
            }

            const angleToPlayer = Math.atan2(dy, dx);
            const aimDiff = Math.abs(normalizeAngle(angleToPlayer - this.angle));
            if (aimDiff > this.attackFovRadians * 0.5 && dist > this.standoffDistance + 8) {
                return null;
            }

            const clearLOS = collision && typeof collision.hasLineOfSight === 'function'
                ? collision.hasLineOfSight(this.x, this.y, playerTank.x, playerTank.y, staticObstacles)
                : true;
            if (!clearLOS) {
                return null;
            }

            this.attackCooldown = this.attackCooldownDuration;
            this.muzzleFlashTimer = 0.2;
            this.lastAttackTargetX = playerTank.x;
            this.lastAttackTargetY = playerTank.y;

            return {
                attacked: true,
                damage: this.attackDamage,
                hitX: playerTank.x,
                hitY: playerTank.y,
                enemyType: this.enemyType,
                projectileSpeed: this.projectileSpeed,
                originX: this.x + Math.cos(this.angle) * this.cannonTipOffset,
                originY: this.y + Math.sin(this.angle) * this.cannonTipOffset,
                targetX: playerTank.x,
                targetY: playerTank.y
            };
        }

        getNavigationTarget(targetX, targetY, deltaTime, collision, obstacles) {
            if (!collision || typeof collision.findPath !== 'function' ||
                typeof collision.hasNavigationLineOfSight !== 'function') {
                return { x: targetX, y: targetY };
            }

            const clearance = this.navigationConfig.COLLISION_CLEARANCE ?? 27;
            if (collision.hasNavigationLineOfSight(this.x, this.y, targetX, targetY, obstacles, clearance)) {
                this.navigationPath.length = 0;
                this.navigationIndex = 0;
                this.pathRecalcTimer = 0;
                this.noRouteTimer = 0;
                this.navigationTargetX = targetX;
                this.navigationTargetY = targetY;
                return { x: targetX, y: targetY };
            }

            this.pathRecalcTimer = Math.max(0, this.pathRecalcTimer - deltaTime);
            const targetChanged = !Number.isFinite(this.navigationTargetX) ||
                Math.hypot(targetX - this.navigationTargetX, targetY - this.navigationTargetY) > 24;
            if (targetChanged || this.pathRecalcTimer === 0 || this.navigationIndex >= this.navigationPath.length) {
                this.navigationPath = collision.findPath(
                    this.x,
                    this.y,
                    targetX,
                    targetY,
                    obstacles,
                    clearance,
                    this.navigationConfig.CELL_SIZE ?? 30
                );
                this.navigationIndex = 0;
                this.navigationTargetX = targetX;
                this.navigationTargetY = targetY;
                this.pathRecalcTimer = this.navigationConfig.REPATH_INTERVAL ?? 0.65;
            }

            while (this.navigationIndex < this.navigationPath.length) {
                const waypoint = this.navigationPath[this.navigationIndex];
                if (Math.hypot(waypoint.x - this.x, waypoint.y - this.y) > 12) break;
                this.navigationIndex += 1;
            }

            if (this.navigationIndex < this.navigationPath.length) {
                this.noRouteTimer = 0;
                return this.navigationPath[this.navigationIndex];
            }

            this.noRouteTimer += deltaTime;
            return null;
        }

        /**
         * Updates AI state transitions (PATROL -> SUSPICIOUS -> PURSUIT), movement, and collision avoidance.
         * @param {number} deltaTime
         * @param {Tank} playerTank
         * @param {CollisionSystem} collision
         * @param {Array<object>} staticObstacles
         * @param {Array<object>} [movingObstacles]
         */
        update(deltaTime, playerTank, collision, staticObstacles, movingObstacles = []) {
            if (typeof deltaTime !== 'number' || deltaTime <= 0) {
                return;
            }
            if (this.destroyed) {
                this.deathTimer = Math.max(0, this.deathTimer - deltaTime);
                return;
            }
            if (!playerTank) return;
            staticObstacles = Array.isArray(staticObstacles) ? staticObstacles : [];
            movingObstacles = Array.isArray(movingObstacles) ? movingObstacles : [];

            if (this.attackCooldown > 0) {
                this.attackCooldown = Math.max(0, this.attackCooldown - deltaTime);
            }
            if (this.muzzleFlashTimer > 0) {
                this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - deltaTime);
            }
            if (this.hitFlashTimer > 0) {
                this.hitFlashTimer = Math.max(0, this.hitFlashTimer - deltaTime);
            }
            this.pursuitSuppressedTimer = Math.max(0, this.pursuitSuppressedTimer - deltaTime);

            const navigationObstacles = this.navigationObstacles || (this.navigationObstacles = []);
            navigationObstacles.length = 0;
            for (let i = 0; i < staticObstacles.length; i += 1) navigationObstacles.push(staticObstacles[i]);
            for (let i = 0; i < movingObstacles.length; i += 1) navigationObstacles.push(movingObstacles[i]);

            const STATES = this.aiConfig.STATES || {
                PATROL: 'PATROL',
                SUSPICIOUS: 'SUSPICIOUS',
                PURSUIT: 'PURSUIT'
            };

            const sense = this.sensePlayer(playerTank, collision, navigationObstacles);
            this.hasLineOfSight = sense.lineOfSight;

            if (sense.inDetectionCone) {
                this.lastSeenX = playerTank.x;
                this.lastSeenY = playerTank.y;
                this.lostSightTimer = this.lostSightGraceTime;

                if (this.pursuitSuppressedTimer > 0) {
                    this.aiState = STATES.SUSPICIOUS;
                    this.suspicionTimer = 0;
                } else if (this.aiState === STATES.PURSUIT) {
                    this.suspicionTimer = this.suspicionToPursuitTime;
                } else {
                    this.aiState = STATES.SUSPICIOUS;
                    this.suspicionTimer += deltaTime;
                    if (this.suspicionTimer >= this.suspicionToPursuitTime || sense.dist <= this.detectionRange * 0.72) {
                        this.aiState = STATES.PURSUIT;
                    }
                }
            } else if (sense.inSuspicionCone) {
                this.lastSeenX = playerTank.x;
                this.lastSeenY = playerTank.y;
                this.lostSightTimer = this.lostSightGraceTime;
                if (this.aiState === STATES.PATROL) {
                    this.aiState = STATES.SUSPICIOUS;
                }
            } else if (this.aiState === STATES.PURSUIT || this.aiState === STATES.SUSPICIOUS) {
                this.lostSightTimer -= deltaTime;
                if (this.lostSightTimer > 0) {
                    this.aiState = STATES.SUSPICIOUS;
                } else {
                    this.aiState = STATES.PATROL;
                    this.suspicionTimer = 0;
                    this.lostSightTimer = 0;
                    this.navigationPath.length = 0;
                    this.navigationIndex = 0;
                }
            }

            // Determine steering target and movement speed for current AI state
            let targetX = this.x;
            let targetY = this.y;
            let moveSpeed = this.speed;

            if (this.aiState === STATES.PURSUIT) {
                targetX = playerTank.x;
                targetY = playerTank.y;
                moveSpeed = this.pursuitSpeed;
            } else if (this.aiState === STATES.SUSPICIOUS) {
                targetX = this.lastSeenX;
                targetY = this.lastSeenY;
                moveSpeed = this.speed * 0.78;
            } else {
                const wp = this.patrolPath[this.waypointIndex] || this.patrolPath[0];
                targetX = wp.x;
                targetY = wp.y;
                if (Math.hypot(targetX - this.x, targetY - this.y) <= 18 && this.patrolPath.length > 1) {
                    this.waypointIndex = (this.waypointIndex + 1) % this.patrolPath.length;
                    const nextWp = this.patrolPath[this.waypointIndex];
                    targetX = nextWp.x;
                    targetY = nextWp.y;
                }
            }

            const navigationTarget = this.getNavigationTarget(
                targetX,
                targetY,
                deltaTime,
                collision,
                navigationObstacles
            );
            let attemptedDistance = 0;
            const distToPlayer = Math.hypot(playerTank.x - this.x, playerTank.y - this.y);

            if (this.recoveryTimer > 0) {
                this.recoveryTimer = Math.max(0, this.recoveryTimer - deltaTime);
                const recoveryAngle = normalizeAngle(this.angle + this.recoveryDirection * Math.PI * 0.5);
                this.rotateToward(recoveryAngle, deltaTime);
                this.velocity = -Math.min(
                    Math.abs(moveSpeed) * 0.35,
                    this.navigationConfig.RECOVERY_REVERSE_SPEED ?? 32
                );
                attemptedDistance = Math.abs(this.velocity) * deltaTime;
            } else if (navigationTarget) {
                const targetDistance = Math.hypot(navigationTarget.x - this.x, navigationTarget.y - this.y);
                const shouldAdvance = this.aiState !== STATES.PURSUIT || distToPlayer > this.standoffDistance;
                if (targetDistance > 4 && shouldAdvance) {
                    const desiredAngle = Math.atan2(navigationTarget.y - this.y, navigationTarget.x - this.x);
                    const remainingDiff = this.rotateToward(desiredAngle, deltaTime);
                    const alignFactor = Math.abs(remainingDiff) < Math.PI * 0.45 ? 1 : 0.25;
                    this.velocity = moveSpeed * alignFactor;
                    attemptedDistance = Math.abs(this.velocity) * deltaTime;
                } else {
                    this.velocity = 0;
                }
            } else {
                this.velocity = 0;
                if (this.noRouteTimer > 2 && this.aiState === STATES.PURSUIT) {
                    this.aiState = STATES.SUSPICIOUS;
                    this.suspicionTimer = 0;
                    this.lostSightTimer = this.lostSightGraceTime;
                    this.pursuitSuppressedTimer = 1.8;
                }
            }

            if (attemptedDistance > 0) {
                this.x += Math.cos(this.angle) * this.velocity * deltaTime;
                this.y += Math.sin(this.angle) * this.velocity * deltaTime;
                if (collision && typeof collision.resolveEntityObstacles === 'function') {
                    collision.resolveEntityObstacles(this, navigationObstacles);
                }

                this.stuckSampleTimer += deltaTime;
                this.stuckExpectedDistance += attemptedDistance;
                if (this.stuckSampleTimer >= (this.navigationConfig.STUCK_SAMPLE_INTERVAL ?? 0.7)) {
                    const progress = Math.hypot(this.x - this.stuckSampleX, this.y - this.stuckSampleY);
                    const minDistance = this.navigationConfig.STUCK_MIN_DISTANCE ?? 20;
                    const ratio = this.navigationConfig.STUCK_PROGRESS_RATIO ?? 0.2;
                    if (this.stuckExpectedDistance >= minDistance && progress < this.stuckExpectedDistance * ratio) {
                        this.stuckRecoveryCount += 1;
                        this.navigationPath.length = 0;
                        this.navigationIndex = 0;
                        this.pathRecalcTimer = 0;
                        this.recoveryTimer = this.navigationConfig.RECOVERY_DURATION ?? 0.45;
                        this.recoveryDirection *= -1;
                        if (this.stuckRecoveryCount >= 3 && this.aiState === STATES.PURSUIT) {
                            this.aiState = STATES.SUSPICIOUS;
                            this.suspicionTimer = 0;
                            this.lostSightTimer = this.lostSightGraceTime;
                            this.pursuitSuppressedTimer = 1.8;
                        }
                    } else if (progress >= minDistance) {
                        this.stuckRecoveryCount = 0;
                    }
                    this.stuckSampleTimer = 0;
                    this.stuckExpectedDistance = 0;
                    this.stuckSampleX = this.x;
                    this.stuckSampleY = this.y;
                }
            }
        }

        /**
         * Renders the enemy tank, its subtle tactical FOV vision cone, and its state indicator.
         * @param {CanvasRenderingContext2D} ctx
         */
        render(ctx) {
            if (!ctx) {
                return;
            }

            if (this.destroyed) {
                const progress = 1 - this.deathTimer / 0.9;
                ctx.save();
                ctx.globalAlpha = Math.max(0, 1 - progress);
                ctx.strokeStyle = '#ff9b3d';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(this.x, this.y, 10 + progress * 28, 0, Math.PI * 2);
                ctx.stroke();
                ctx.fillStyle = 'rgba(58, 55, 48, 0.55)';
                ctx.beginPath();
                ctx.arc(this.x - progress * 5, this.y - progress * 12, 9 + progress * 8, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
                return;
            }

            const stateColor = this.indicatorColors[this.aiState] || '#3ecf5e';
            const range = this.aiState === 'PATROL' ? this.detectionRange : this.suspicionRange;

            // Subtle semi-transparent vision cone
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate(this.angle);

            ctx.fillStyle = this.aiState === 'PURSUIT'
                ? 'rgba(232, 72, 72, 0.12)'
                : this.aiState === 'SUSPICIOUS'
                    ? 'rgba(240, 180, 41, 0.10)'
                    : 'rgba(62, 207, 94, 0.07)';
            ctx.strokeStyle = this.aiState === 'PURSUIT'
                ? 'rgba(232, 72, 72, 0.28)'
                : this.aiState === 'SUSPICIOUS'
                    ? 'rgba(240, 180, 41, 0.24)'
                    : 'rgba(62, 207, 94, 0.16)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, range, -this.fovRadians * 0.5, this.fovRadians * 0.5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Enemy shadow, tracks, hull, and turret (reusing shared tank geometry helpers)
            drawTankShadow(ctx, this.height, this.width, this.colors);
            drawTankTracks(ctx, this.height, this.width, {
                trackBase: this.colors.trackBase,
                trackBorder: this.colors.trackBorder,
                trackSegment: this.colors.trackSegment,
                trackHighlight: '#554c49'
            });
            drawTankHull(ctx, this.height, this.width, {
                hullLight: this.colors.hullLight,
                hullBase: this.colors.hullBase,
                hullDark: this.colors.hullDark,
                trackBorder: this.colors.trackBorder,
                hullEdge: this.colors.hullEdge,
                hullSeam: 'rgba(22, 14, 14, 0.55)',
                accentStripe: stateColor,
                headlight: '#e8b38b',
                engineVent: '#221817',
                cannonDark: this.colors.cannonDark
            });
            drawTankTurret(ctx, this.turretAngle, {
                cannonLight: '#685957',
                cannonBase: this.colors.cannonBase,
                cannonDark: this.colors.cannonDark,
                trackBorder: this.colors.trackBorder,
                turretLight: this.colors.turretLight,
                turretBase: this.colors.turretBase,
                turretDark: this.colors.turretDark,
                hullEdge: this.colors.hullEdge,
                hatchBase: '#4f2f2b',
                hatchRim: '#8a5951',
                hullSeam: 'rgba(22, 14, 14, 0.55)'
            });

            if (this.hitFlashTimer > 0) {
                const alpha = Math.min(0.65, this.hitFlashTimer / 0.18 * 0.65);
                ctx.fillStyle = `rgba(255, 118, 72, ${alpha.toFixed(3)})`;
                traceRoundedRect(ctx, -this.height / 2, -this.width / 2, this.height, this.width, 5);
                ctx.fill();
            }

            ctx.restore();

            // Clean floating detection beacon (Green / Yellow / Red) above enemy tank
            ctx.save();
            const badgeY = this.y - 31;
            ctx.fillStyle = 'rgba(18, 22, 18, 0.82)';
            ctx.beginPath();
            ctx.arc(this.x, badgeY, 6.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = stateColor;
            ctx.beginPath();
            ctx.arc(this.x, badgeY, 4.2, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(this.x, badgeY, 6.5, 0, Math.PI * 2);
            ctx.stroke();

            // Visible muzzle blast & tracer flash during close-range attack
            if (this.muzzleFlashTimer > 0) {
                const muzzleX = this.x + Math.cos(this.angle) * this.cannonTipOffset;
                const muzzleY = this.y + Math.sin(this.angle) * this.cannonTipOffset;
                const alpha = Math.min(1, this.muzzleFlashTimer / 0.2);

                ctx.strokeStyle = `rgba(255, 210, 96, ${(alpha * 0.85).toFixed(3)})`;
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.moveTo(muzzleX, muzzleY);
                ctx.lineTo(this.lastAttackTargetX, this.lastAttackTargetY);
                ctx.stroke();

                ctx.fillStyle = `rgba(255, 168, 56, ${alpha.toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(muzzleX, muzzleY, 7, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.restore();
        }
    }

    globalScope.Tank = Tank;
    globalScope.EnemyTank = EnemyTank;
})(window);
