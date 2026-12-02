/**
 * TANK TRIAL (G0254)
 * Phase 10: Obstacle rendering, dangerous hazards, moving obstacle patrols, and explosion effects.
 */

(function (globalScope) {
    'use strict';

    /**
     * Manages static, dangerous, and moving battlefield obstacles plus pooled explosion effects.
     */
    class HazardManager {
        /**
         * @param {object} [config]
         */
        constructor(config = GAME_CONFIG) {
            this.config = config;
            this.staticObstacles = [];
            this.dangerousObstacles = [];
            this.movingObstacles = [];
            this.hazards = [];
            this.pulseTimer = 0;

            // Preallocated explosion particle pool to avoid per-frame allocations
            this.explosionRing = { active: false, x: 0, y: 0, age: 0, duration: 0.65, maxRadius: 56 };
            this.particles = [];
            for (let i = 0; i < 24; i += 1) {
                this.particles.push({
                    active: false,
                    x: 0,
                    y: 0,
                    vx: 0,
                    vy: 0,
                    radius: 4,
                    age: 0,
                    life: 0.55,
                    color: '#ff9b3d'
                });
            }
        }

        /**
         * Resets manager state.
         */
        init() {
            this.staticObstacles = [];
            this.dangerousObstacles = [];
            this.movingObstacles = [];
            this.hazards = [];
            this.pulseTimer = 0;
            this.clearExplosions();
        }

        /**
         * Configures active obstacle groups for the loaded level.
         * @param {object} levelData
         */
        loadFromLevel(levelData) {
            this.init();
            if (!levelData) {
                return;
            }

            this.staticObstacles = Array.isArray(levelData.staticObstacles)
                ? levelData.staticObstacles.map((o) => ({ ...o }))
                : [];

            this.dangerousObstacles = Array.isArray(levelData.dangerousObstacles)
                ? levelData.dangerousObstacles.map((o) => ({ ...o }))
                : [];

            this.movingObstacles = Array.isArray(levelData.movingObstacles)
                ? levelData.movingObstacles.map((o) => this._createMovingRuntime(o))
                : [];

            this.hazards = [...this.dangerousObstacles, ...this.movingObstacles];
        }

        /**
         * Initializes runtime position and patrol vector for a moving obstacle.
         * Stores center (cx, cy) AND top-left (x, y) for rect obstacles so CollisionSystem works directly.
         * @param {object} blueprint
         * @returns {object}
         */
        _createMovingRuntime(blueprint) {
            const mover = {
                ...blueprint,
                cx: blueprint.startX,
                cy: blueprint.startY,
                direction: 1,
                angle: Math.atan2(blueprint.endY - blueprint.startY, blueprint.endX - blueprint.startX)
            };

            this._syncMovingBounds(mover);
            return mover;
        }

        /**
         * Keeps collision coordinates synced with moving center (cx, cy) and clamped within battlefield bounds.
         * @param {object} mover
         */
        _syncMovingBounds(mover) {
            const bounds = (this.config && this.config.BATTLEFIELD_BOUNDS) || {
                MIN_X: 0, MIN_Y: 0, MAX_X: 900, MAX_Y: 600
            };

            if (mover.type === 'circle') {
                const r = mover.radius || 16;
                mover.cx = Math.min(Math.max(mover.cx, bounds.MIN_X + r), bounds.MAX_X - r);
                mover.cy = Math.min(Math.max(mover.cy, bounds.MIN_Y + r), bounds.MAX_Y - r);
                mover.x = mover.cx;
                mover.y = mover.cy;
            } else {
                const hw = (mover.width || 60) * 0.5;
                const hh = (mover.height || 30) * 0.5;
                mover.cx = Math.min(Math.max(mover.cx, bounds.MIN_X + hw), bounds.MAX_X - hw);
                mover.cy = Math.min(Math.max(mover.cy, bounds.MIN_Y + hh), bounds.MAX_Y - hh);
                mover.x = mover.cx - hw;
                mover.y = mover.cy - hh;
            }
        }

        /**
         * Updates moving obstacle patrol routes and active explosion animations.
         * @param {number} deltaTime
         * @param {boolean} updateMovers - Whether moving obstacles should advance this frame.
         */
        update(deltaTime, updateMovers = true) {
            if (typeof deltaTime !== 'number' || deltaTime <= 0) {
                return;
            }

            this.pulseTimer += deltaTime;

            if (updateMovers) {
                for (let i = 0; i < this.movingObstacles.length; i += 1) {
                    const m = this.movingObstacles[i];
                    const targetX = m.direction > 0 ? m.endX : m.startX;
                    const targetY = m.direction > 0 ? m.endY : m.startY;
                    const dx = targetX - m.cx;
                    const dy = targetY - m.cy;
                    const dist = Math.hypot(dx, dy);

                    if (dist <= 0.5) {
                        m.cx = targetX;
                        m.cy = targetY;
                        m.direction *= -1;
                    } else {
                        const step = (m.speed || 60) * deltaTime;
                        if (step >= dist) {
                            m.cx = targetX;
                            m.cy = targetY;
                            m.direction *= -1;
                        } else {
                            m.cx += (dx / dist) * step;
                            m.cy += (dy / dist) * step;
                        }
                        m.angle = Math.atan2(dy, dx);
                    }

                    this._syncMovingBounds(m);
                }
            }

            // Update shockwave ring
            if (this.explosionRing.active) {
                this.explosionRing.age += deltaTime;
                if (this.explosionRing.age >= this.explosionRing.duration) {
                    this.explosionRing.active = false;
                }
            }

            // Update pooled explosion particles
            for (let i = 0; i < this.particles.length; i += 1) {
                const p = this.particles[i];
                if (!p.active) continue;
                p.age += deltaTime;
                if (p.age >= p.life) {
                    p.active = false;
                    continue;
                }
                p.x += p.vx * deltaTime;
                p.y += p.vy * deltaTime;
                p.vx *= 0.94;
                p.vy *= 0.94;
            }
        }

        /**
         * Triggers an impact and explosion burst at (x, y) using pooled particles.
         * @param {number} x
         * @param {number} y
         */
        triggerExplosion(x, y) {
            this.explosionRing.active = true;
            this.explosionRing.x = x;
            this.explosionRing.y = y;
            this.explosionRing.age = 0;
            this.explosionRing.duration = 0.65;
            this.explosionRing.maxRadius = 56;

            const palette = ['#ffeb7a', '#ff9b3d', '#e8483c', '#544a42'];
            for (let i = 0; i < this.particles.length; i += 1) {
                const p = this.particles[i];
                const angle = (Math.PI * 2 * i) / this.particles.length + (i % 3) * 0.14;
                const speed = 55 + (i % 5) * 32;
                p.active = true;
                p.x = x;
                p.y = y;
                p.vx = Math.cos(angle) * speed;
                p.vy = Math.sin(angle) * speed;
                p.radius = 3.5 + (i % 4) * 1.6;
                p.age = 0;
                p.life = 0.42 + (i % 4) * 0.1;
                p.color = palette[i % palette.length];
            }
        }

        /**
         * Triggers a compact non-lethal hit impact spark burst at (x, y).
         * @param {number} x
         * @param {number} y
         */
        triggerImpact(x, y) {
            this.explosionRing.active = true;
            this.explosionRing.x = x;
            this.explosionRing.y = y;
            this.explosionRing.age = 0;
            this.explosionRing.duration = 0.32;
            this.explosionRing.maxRadius = 26;

            const palette = ['#ffeb7a', '#ff9b3d', '#e8483c'];
            for (let i = 0; i < 12; i += 1) {
                const p = this.particles[i];
                const angle = (Math.PI * 2 * i) / 12 + (i % 2) * 0.18;
                const speed = 45 + (i % 4) * 24;
                p.active = true;
                p.x = x;
                p.y = y;
                p.vx = Math.cos(angle) * speed;
                p.vy = Math.sin(angle) * speed;
                p.radius = 2.4 + (i % 3) * 1.1;
                p.age = 0;
                p.life = 0.26 + (i % 3) * 0.06;
                p.color = palette[i % palette.length];
            }
        }

        /**
         * Clears active explosion animations (used on level retry).
         */
        clearExplosions() {
            this.explosionRing.active = false;
            this.explosionRing.age = 0;
            for (let i = 0; i < this.particles.length; i += 1) {
                this.particles[i].active = false;
            }
        }

        /**
         * Renders static obstacles, dangerous hazards, and moving obstacles.
         * @param {CanvasRenderingContext2D} ctx
         */
        renderObstacles(ctx) {
            const colors = (this.config && this.config.OBSTACLES && this.config.OBSTACLES.COLORS) || {};
            if (!ctx) return;

            ctx.save();
            this._drawStaticList(ctx, this.staticObstacles, colors);
            this._drawDangerousList(ctx, this.dangerousObstacles, colors);
            this._drawMovingList(ctx, this.movingObstacles, colors);
            ctx.restore();
        }

        /**
         * Renders active explosion shockwave and particles above tanks.
         * @param {CanvasRenderingContext2D} ctx
         */
        renderExplosions(ctx) {
            if (!ctx) return;

            if (this.explosionRing.active) {
                const progress = this.explosionRing.age / this.explosionRing.duration;
                const radius = 12 + progress * this.explosionRing.maxRadius;
                const alpha = Math.max(0, 1 - progress);

                ctx.save();
                ctx.fillStyle = `rgba(255, 165, 64, ${(alpha * 0.35).toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(this.explosionRing.x, this.explosionRing.y, radius * 0.75, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = `rgba(255, 224, 118, ${alpha.toFixed(3)})`;
                ctx.lineWidth = 3 * (1 - progress * 0.6);
                ctx.beginPath();
                ctx.arc(this.explosionRing.x, this.explosionRing.y, radius, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }

            ctx.save();
            for (let i = 0; i < this.particles.length; i += 1) {
                const p = this.particles[i];
                if (!p.active) continue;
                const alpha = Math.max(0, 1 - p.age / p.life);
                ctx.globalAlpha = alpha;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius * (1 - (p.age / p.life) * 0.45), 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        /**
         * Renders static solid obstacles (concrete, rock, container, sandbag, wreck).
         */
        _drawStaticList(ctx, list, colors) {
            for (let i = 0; i < list.length; i += 1) {
                const obs = list[i];
                const kind = obs.kind || (obs.type === 'circle' ? 'rock' : 'concrete');

                if (obs.type === 'circle' || kind === 'rock') {
                    const r = obs.radius || 24;
                    ctx.fillStyle = colors.shadow || 'rgba(10,14,9,0.45)';
                    ctx.beginPath();
                    ctx.arc(obs.x + 3, obs.y + 4, r + 1, 0, Math.PI * 2);
                    ctx.fill();

                    const grad = ctx.createRadialGradient(obs.x - r * 0.3, obs.y - r * 0.3, 2, obs.x, obs.y, r);
                    grad.addColorStop(0, colors.rockLight || '#777b72');
                    grad.addColorStop(0.65, colors.rockBase || '#575b53');
                    grad.addColorStop(1, colors.rockDark || '#393c36');
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.arc(obs.x, obs.y, r, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.strokeStyle = colors.border || '#1c201b';
                    ctx.lineWidth = 2;
                    ctx.stroke();

                    // Facet highlight
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
                    ctx.beginPath();
                    ctx.ellipse(obs.x - r * 0.28, obs.y - r * 0.28, r * 0.36, r * 0.22, -0.5, 0, Math.PI * 2);
                    ctx.fill();
                    continue;
                }

                // Ground shadow for rectangular static obstacles
                ctx.fillStyle = colors.shadow || 'rgba(10,14,9,0.45)';
                ctx.fillRect(obs.x + 4, obs.y + 5, obs.width, obs.height);

                if (kind === 'container') {
                    ctx.fillStyle = colors.containerBase || '#3c4c3a';
                    ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
                    ctx.strokeStyle = colors.border || '#1c201b';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);

                    // Corrugated container ribs
                    ctx.strokeStyle = colors.containerDark || '#293528';
                    ctx.lineWidth = 1.5;
                    for (let rx = obs.x + 10; rx < obs.x + obs.width - 6; rx += 10) {
                        ctx.beginPath();
                        ctx.moveTo(rx, obs.y + 3);
                        ctx.lineTo(rx, obs.y + obs.height - 3);
                        ctx.stroke();
                    }
                    ctx.strokeStyle = colors.containerLight || '#50644d';
                    ctx.strokeRect(obs.x + 2, obs.y + 2, obs.width - 4, obs.height - 4);
                } else if (kind === 'sandbag') {
                    ctx.fillStyle = colors.sandbagDark || '#63563c';
                    ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
                    ctx.strokeStyle = colors.border || '#1c201b';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);

                    // Stacked sandbag rows
                    const cols = Math.max(2, Math.floor(obs.width / 18));
                    const bagW = (obs.width - 6) / cols;
                    const rows = Math.max(1, Math.floor(obs.height / 16));
                    const bagH = (obs.height - 6) / rows;
                    ctx.fillStyle = colors.sandbagBase || '#8a7957';
                    ctx.strokeStyle = colors.sandbagDark || '#63563c';
                    ctx.lineWidth = 1;
                    for (let r = 0; r < rows; r += 1) {
                        for (let c = 0; c < cols; c += 1) {
                            const bx = obs.x + 3 + c * bagW;
                            const by = obs.y + 3 + r * bagH;
                            ctx.fillRect(bx + 1, by + 1, bagW - 2, bagH - 2);
                            ctx.strokeRect(bx + 1, by + 1, bagW - 2, bagH - 2);
                        }
                    }
                } else if (kind === 'wreck') {
                    ctx.fillStyle = colors.wreckBase || '#453e38';
                    ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
                    ctx.strokeStyle = colors.border || '#1c201b';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);

                    // Scorched wreck hull & rust accents
                    ctx.fillStyle = colors.wreckRust || '#78462c';
                    ctx.fillRect(obs.x + 6, obs.y + 6, obs.width - 12, obs.height - 12);
                    ctx.fillStyle = '#23201e';
                    ctx.beginPath();
                    ctx.arc(obs.x + obs.width * 0.5, obs.y + obs.height * 0.5, Math.min(obs.width, obs.height) * 0.25, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    // Concrete barricade
                    const grad = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.height);
                    grad.addColorStop(0, colors.concreteLight || '#6b7166');
                    grad.addColorStop(0.55, colors.concreteBase || '#53584f');
                    grad.addColorStop(1, colors.concreteDark || '#3b3f38');
                    ctx.fillStyle = grad;
                    ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
                    ctx.strokeStyle = colors.border || '#1c201b';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
                    ctx.strokeStyle = colors.bevel || 'rgba(224,232,214,0.22)';
                    ctx.lineWidth = 1;
                    ctx.strokeRect(obs.x + 2, obs.y + 2, obs.width - 4, obs.height - 4);
                    ctx.fillStyle = colors.hazardStripe || 'rgba(212,167,44,0.78)';
                    ctx.fillRect(obs.x + 4, obs.y + 4, 8, 4);
                    ctx.fillRect(obs.x + obs.width - 12, obs.y + 4, 8, 4);
                }
            }
        }

        /**
         * Renders dangerous lethal obstacles (landmines, explosive barrels, traps, hazard barriers).
         */
        _drawDangerousList(ctx, list, colors) {
            const pulse = 0.45 + 0.45 * Math.sin(this.pulseTimer * 5.2);

            for (let i = 0; i < list.length; i += 1) {
                const obs = list[i];
                const kind = obs.kind || 'landmine';

                if (kind === 'landmine') {
                    const r = obs.radius || 14;
                    ctx.fillStyle = `rgba(226, 74, 59, ${(0.18 + pulse * 0.16).toFixed(3)})`;
                    ctx.beginPath();
                    ctx.arc(obs.x, obs.y, r + 4, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.fillStyle = colors.mineBody || '#343833';
                    ctx.beginPath();
                    ctx.arc(obs.x, obs.y, r, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.strokeStyle = colors.border || '#1c201b';
                    ctx.lineWidth = 1.6;
                    ctx.stroke();

                    ctx.fillStyle = colors.dangerRed || '#e24a3b';
                    ctx.beginPath();
                    ctx.arc(obs.x, obs.y, 4.2, 0, Math.PI * 2);
                    ctx.fill();
                } else if (kind === 'barrel') {
                    const r = obs.radius || 16;
                    ctx.fillStyle = colors.shadow || 'rgba(10,14,9,0.45)';
                    ctx.beginPath();
                    ctx.arc(obs.x + 2, obs.y + 3, r, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.fillStyle = colors.barrelBase || '#8f3026';
                    ctx.beginPath();
                    ctx.arc(obs.x, obs.y, r, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.strokeStyle = colors.border || '#1c201b';
                    ctx.lineWidth = 2;
                    ctx.stroke();

                    ctx.strokeStyle = colors.barrelBand || '#d4a72c';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(obs.x, obs.y, r * 0.62, 0, Math.PI * 2);
                    ctx.stroke();

                    ctx.fillStyle = '#f2d06b';
                    ctx.beginPath();
                    ctx.arc(obs.x, obs.y, 3, 0, Math.PI * 2);
                    ctx.fill();
                } else if (kind === 'trap') {
                    ctx.fillStyle = colors.shadow || 'rgba(10,14,9,0.45)';
                    ctx.fillRect(obs.x + 3, obs.y + 4, obs.width, obs.height);

                    ctx.fillStyle = colors.trapBase || '#493c2c';
                    ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
                    ctx.strokeStyle = colors.dangerRed || '#e24a3b';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);

                    ctx.strokeStyle = `rgba(226, 74, 59, ${(0.55 + pulse * 0.4).toFixed(3)})`;
                    ctx.beginPath();
                    ctx.moveTo(obs.x + 6, obs.y + 6);
                    ctx.lineTo(obs.x + obs.width - 6, obs.y + obs.height - 6);
                    ctx.moveTo(obs.x + obs.width - 6, obs.y + 6);
                    ctx.lineTo(obs.x + 6, obs.y + obs.height - 6);
                    ctx.stroke();
                } else {
                    // Dangerous spiked barrier
                    ctx.fillStyle = colors.shadow || 'rgba(10,14,9,0.45)';
                    ctx.fillRect(obs.x + 3, obs.y + 4, obs.width, obs.height);

                    ctx.fillStyle = '#4e2724';
                    ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
                    ctx.strokeStyle = colors.dangerRed || '#e24a3b';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);

                    ctx.fillStyle = '#d4a72c';
                    for (let sx = obs.x + 6; sx < obs.x + obs.width - 10; sx += 16) {
                        ctx.fillRect(sx, obs.y + 4, 8, obs.height - 8);
                    }
                }
            }
        }

        /**
         * Renders moving obstacles (patrolling vehicles and mechanical threats).
         */
        _drawMovingList(ctx, list, colors) {
            for (let i = 0; i < list.length; i += 1) {
                const m = list[i];

                // Faint patrol track indicator
                ctx.save();
                ctx.strokeStyle = m.lethal ? 'rgba(226, 74, 59, 0.22)' : 'rgba(212, 167, 44, 0.22)';
                ctx.lineWidth = 1.5;
                ctx.setLineDash([6, 6]);
                ctx.beginPath();
                ctx.moveTo(m.startX, m.startY);
                ctx.lineTo(m.endX, m.endY);
                ctx.stroke();
                ctx.restore();

                if (m.type === 'circle') {
                    const r = m.radius || 17;
                    ctx.fillStyle = colors.shadow || 'rgba(10,14,9,0.45)';
                    ctx.beginPath();
                    ctx.arc(m.cx + 3, m.cy + 4, r, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.save();
                    ctx.translate(m.cx, m.cy);
                    ctx.rotate(this.pulseTimer * 4.5);

                    ctx.fillStyle = colors.moverHazard || '#5a3632';
                    ctx.beginPath();
                    ctx.arc(0, 0, r, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.strokeStyle = colors.dangerRed || '#e24a3b';
                    ctx.lineWidth = 2;
                    ctx.stroke();

                    // Rotating mechanical saw / hazard arms
                    ctx.strokeStyle = '#d4a72c';
                    ctx.lineWidth = 2.5;
                    ctx.beginPath();
                    ctx.moveTo(-r + 3, 0);
                    ctx.lineTo(r - 3, 0);
                    ctx.moveTo(0, -r + 3);
                    ctx.lineTo(0, r - 3);
                    ctx.stroke();

                    ctx.fillStyle = colors.dangerRed || '#e24a3b';
                    ctx.beginPath();
                    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                } else {
                    // Moving military vehicle
                    ctx.fillStyle = colors.shadow || 'rgba(10,14,9,0.45)';
                    ctx.fillRect(m.x + 3, m.y + 4, m.width, m.height);

                    ctx.fillStyle = colors.moverBody || '#4d5846';
                    ctx.fillRect(m.x, m.y, m.width, m.height);
                    ctx.strokeStyle = colors.border || '#1c201b';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(m.x, m.y, m.width, m.height);

                    // Cab & headlights oriented along travel direction
                    const goingRight = m.direction > 0 ? m.endX >= m.startX : m.startX >= m.endX;
                    const cabX = goingRight ? m.x + m.width - 18 : m.x + 4;
                    ctx.fillStyle = '#364030';
                    ctx.fillRect(cabX, m.y + 4, 14, m.height - 8);
                    ctx.fillStyle = '#d4a72c';
                    ctx.fillRect(m.x + 6, m.y + 4, 6, 4);
                    ctx.fillRect(m.x + m.width - 12, m.y + m.height - 8, 6, 4);
                }
            }
        }
    }

    globalScope.HazardManager = HazardManager;
})(window);
