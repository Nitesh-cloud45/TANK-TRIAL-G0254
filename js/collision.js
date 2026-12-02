/**
 * TANK TRIAL (G0254)
 * Phase 7 & 9: Battlefield boundary and solid obstacle collision detection & response.
 */

(function (globalScope) {
    'use strict';

    /**
     * Manages collision detection and physical response for boundaries and solid obstacles.
     * Preallocates scratch buffers to avoid per-frame object allocations.
     */
    class CollisionSystem {
        /**
         * @param {object} config - Global GAME_CONFIG object.
         */
        constructor(config = GAME_CONFIG) {
            this.config = config;
            this.bounds = this.resolveBounds(config);
            this.obstacles = this.resolveObstacles(config);
            this.initialized = false;

            // Preallocated scratch structures for zero-GC SAT collision checks
            this._tankCorners = [
                { x: 0, y: 0 },
                { x: 0, y: 0 },
                { x: 0, y: 0 },
                { x: 0, y: 0 }
            ];
            this._tankAxes = [
                { x: 1, y: 0 },
                { x: 0, y: 1 }
            ];
            this._mtv = { hit: false, x: 0, y: 0, nx: 0, ny: 0 };
            this._obstacleResult = { collided: false, hitIds: [] };
            this._boundsResult = { clampedX: false, clampedY: false };
            this._collisionResult = {
                obstacles: this._obstacleResult,
                bounds: this._boundsResult
            };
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
         * Resolves configured solid battlefield obstacles as shallow-cloned mutable descriptors.
         * @param {object} config
         * @returns {Array<object>}
         */
        resolveObstacles(config) {
            const layout = (config && config.OBSTACLES && config.OBSTACLES.LAYOUT) || [];
            return layout.map((obs) => ({ ...obs }));
        }

        /**
         * Initializes the collision subsystem.
         */
        init() {
            this.bounds = this.resolveBounds(this.config);
            this.obstacles = this.resolveObstacles(this.config);
            this.initialized = true;
        }

        /**
         * Returns the active list of solid obstacles.
         * @returns {Array<object>}
         */
        getObstacles() {
            return this.obstacles;
        }

        /**
         * Replaces active solid obstacles (useful for future levels or testing).
         * @param {Array<object>} obstacles
         */
        setObstacles(obstacles) {
            this.obstacles = Array.isArray(obstacles) ? obstacles.map((obs) => ({ ...obs })) : [];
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
         * Populates preallocated OBB corners and local unit axes for the tank hull + tracks.
         * @param {Tank} tank
         */
        _updateTankOBB(tank) {
            const cos = Math.cos(tank.angle);
            const sin = Math.sin(tank.angle);
            const halfLen = tank.height * 0.5;
            const halfWid = tank.width * 0.5;

            const fx = cos * halfLen;
            const fy = sin * halfLen;
            const rx = -sin * halfWid;
            const ry = cos * halfWid;

            const c = this._tankCorners;
            c[0].x = tank.x + fx - rx;
            c[0].y = tank.y + fy - ry;
            c[1].x = tank.x + fx + rx;
            c[1].y = tank.y + fy + ry;
            c[2].x = tank.x - fx + rx;
            c[2].y = tank.y - fy + ry;
            c[3].x = tank.x - fx - rx;
            c[3].y = tank.y - fy - ry;

            this._tankAxes[0].x = cos;
            this._tankAxes[0].y = sin;
            this._tankAxes[1].x = -sin;
            this._tankAxes[1].y = cos;
        }

        /**
         * Tests SAT intersection between the tank's OBB and an axis-aligned rectangular obstacle.
         * Writes the Minimum Translation Vector (pushing tank out of rect) into this._mtv.
         * @param {Tank} tank
         * @param {{ x: number, y: number, width: number, height: number }} rect
         * @returns {boolean}
         */
        _testTankRectMTV(tank, rect) {
            this._updateTankOBB(tank);

            const rCenterX = rect.x + rect.width * 0.5;
            const rCenterY = rect.y + rect.height * 0.5;
            const rHalfW = rect.width * 0.5;
            const rHalfH = rect.height * 0.5;

            let minOverlap = Infinity;
            let bestNx = 0;
            let bestNy = 0;

            // Check 2 world axes (rect normals) + 2 tank OBB local axes
            for (let i = 0; i < 4; i += 1) {
                let ax;
                let ay;
                if (i === 0) {
                    ax = 1;
                    ay = 0;
                } else if (i === 1) {
                    ax = 0;
                    ay = 1;
                } else {
                    const axis = this._tankAxes[i - 2];
                    ax = axis.x;
                    ay = axis.y;
                }

                // Project tank OBB corners onto (ax, ay)
                let tMin = Infinity;
                let tMax = -Infinity;
                for (let k = 0; k < 4; k += 1) {
                    const proj = this._tankCorners[k].x * ax + this._tankCorners[k].y * ay;
                    if (proj < tMin) tMin = proj;
                    if (proj > tMax) tMax = proj;
                }

                // Project axis-aligned rectangle onto (ax, ay)
                const rProjCenter = rCenterX * ax + rCenterY * ay;
                const rProjRadius = Math.abs(ax) * rHalfW + Math.abs(ay) * rHalfH;
                const rMin = rProjCenter - rProjRadius;
                const rMax = rProjCenter + rProjRadius;

                const overlap = Math.min(tMax, rMax) - Math.max(tMin, rMin);
                if (overlap <= 0) {
                    this._mtv.hit = false;
                    return false;
                }

                if (overlap < minOverlap) {
                    minOverlap = overlap;
                    // Orient normal from obstacle center toward tank center
                    const dir = (tank.x - rCenterX) * ax + (tank.y - rCenterY) * ay;
                    if (dir < 0) {
                        bestNx = -ax;
                        bestNy = -ay;
                    } else {
                        bestNx = ax;
                        bestNy = ay;
                    }
                }
            }

            this._mtv.hit = true;
            this._mtv.x = bestNx * minOverlap;
            this._mtv.y = bestNy * minOverlap;
            this._mtv.nx = bestNx;
            this._mtv.ny = bestNy;
            return true;
        }

        /**
         * Tests exact OBB vs Circle collision by transforming the circle center into tank-local space.
         * Writes the Minimum Translation Vector (pushing tank out of circle) into this._mtv.
         * @param {Tank} tank
         * @param {{ x: number, y: number, radius: number }} circle
         * @returns {boolean}
         */
        _testTankCircleMTV(tank, circle) {
            const cos = Math.cos(tank.angle);
            const sin = Math.sin(tank.angle);
            const halfLen = tank.height * 0.5;
            const halfWid = tank.width * 0.5;

            // Vector from tank center to circle center
            const relX = circle.x - tank.x;
            const relY = circle.y - tank.y;

            // Transform into tank-local space (+localX = forward, +localY = right)
            const localX = relX * cos + relY * sin;
            const localY = -relX * sin + relY * cos;

            // Closest point on tank OBB to circle center
            const clampedX = Math.min(Math.max(localX, -halfLen), halfLen);
            const clampedY = Math.min(Math.max(localY, -halfWid), halfWid);

            const diffX = localX - clampedX;
            const diffY = localY - clampedY;
            const distSq = diffX * diffX + diffY * diffY;
            const radius = circle.radius;

            if (distSq >= radius * radius) {
                this._mtv.hit = false;
                return false;
            }

            let pushLocalX = 0;
            let pushLocalY = 0;

            if (distSq > 1e-8) {
                const dist = Math.sqrt(distSq);
                const overlap = radius - dist;
                // Push tank center away from circle center
                pushLocalX = -(diffX / dist) * overlap;
                pushLocalY = -(diffY / dist) * overlap;
            } else {
                // Circle center lies inside tank OBB; push along minimum penetration axis
                const penLeft = localX + halfLen;
                const penRight = halfLen - localX;
                const penTop = localY + halfWid;
                const penBottom = halfWid - localY;
                const minPen = Math.min(penLeft, penRight, penTop, penBottom);

                if (minPen === penLeft) {
                    pushLocalX = radius + penLeft;
                } else if (minPen === penRight) {
                    pushLocalX = -(radius + penRight);
                } else if (minPen === penTop) {
                    pushLocalY = radius + penTop;
                } else {
                    pushLocalY = -(radius + penBottom);
                }
            }

            // Transform push vector back to world coordinates
            const worldPushX = pushLocalX * cos - pushLocalY * sin;
            const worldPushY = pushLocalX * sin + pushLocalY * cos;
            const pushLen = Math.hypot(worldPushX, worldPushY);

            this._mtv.hit = true;
            this._mtv.x = worldPushX;
            this._mtv.y = worldPushY;
            this._mtv.nx = pushLen > 1e-8 ? worldPushX / pushLen : 0;
            this._mtv.ny = pushLen > 1e-8 ? worldPushY / pushLen : 0;
            return true;
        }

        /**
         * Tests collision against a single solid obstacle without mutating the tank.
         * @param {Tank} tank
         * @param {object} obstacle
         * @returns {boolean}
         */
        checkTankObstacleCollision(tank, obstacle) {
            if (!tank || !obstacle) {
                return false;
            }
            if (obstacle.type === 'circle') {
                return this._testTankCircleMTV(tank, obstacle);
            }
            return this._testTankRectMTV(tank, obstacle);
        }

        isNavigationPointClear(x, y, obstacles, clearance = 0) {
            if (x < this.bounds.minX + clearance || x > this.bounds.maxX - clearance ||
                y < this.bounds.minY + clearance || y > this.bounds.maxY - clearance) {
                return false;
            }

            for (let i = 0; i < obstacles.length; i += 1) {
                const obstacle = obstacles[i];
                if (obstacle.type === 'circle') {
                    if (Math.hypot(x - obstacle.x, y - obstacle.y) < obstacle.radius + clearance) {
                        return false;
                    }
                } else if (x > obstacle.x - clearance && x < obstacle.x + obstacle.width + clearance &&
                    y > obstacle.y - clearance && y < obstacle.y + obstacle.height + clearance) {
                    return false;
                }
            }
            return true;
        }

        hasNavigationLineOfSight(x1, y1, x2, y2, obstacles, clearance = 0) {
            const distance = Math.hypot(x2 - x1, y2 - y1);
            const steps = Math.max(1, Math.ceil(distance / 12));
            for (let i = 1; i < steps; i += 1) {
                const t = i / steps;
                if (!this.isNavigationPointClear(
                    x1 + (x2 - x1) * t,
                    y1 + (y2 - y1) * t,
                    obstacles,
                    clearance
                )) {
                    return false;
                }
            }
            return true;
        }

        findPath(startX, startY, targetX, targetY, obstacles, clearance = 0, cellSize = 30) {
            const cols = Math.ceil((this.bounds.maxX - this.bounds.minX) / cellSize);
            const rows = Math.ceil((this.bounds.maxY - this.bounds.minY) / cellSize);
            const total = cols * rows;
            const blocked = new Uint8Array(total);
            const centerX = (col) => this.bounds.minX + col * cellSize + cellSize * 0.5;
            const centerY = (row) => this.bounds.minY + row * cellSize + cellSize * 0.5;

            for (let row = 0; row < rows; row += 1) {
                for (let col = 0; col < cols; col += 1) {
                    const index = row * cols + col;
                    if (!this.isNavigationPointClear(centerX(col), centerY(row), obstacles, clearance)) {
                        blocked[index] = 1;
                    }
                }
            }

            const nearestOpen = (x, y) => {
                const startCol = Math.min(cols - 1, Math.max(0, Math.floor((x - this.bounds.minX) / cellSize)));
                const startRow = Math.min(rows - 1, Math.max(0, Math.floor((y - this.bounds.minY) / cellSize)));
                let bestIndex = -1;
                let bestDistance = Infinity;
                for (let radius = 0; radius <= 5 && bestIndex < 0; radius += 1) {
                    const minCol = Math.max(0, startCol - radius);
                    const maxCol = Math.min(cols - 1, startCol + radius);
                    const minRow = Math.max(0, startRow - radius);
                    const maxRow = Math.min(rows - 1, startRow + radius);
                    for (let row = minRow; row <= maxRow; row += 1) {
                        for (let col = minCol; col <= maxCol; col += 1) {
                            if (Math.max(Math.abs(col - startCol), Math.abs(row - startRow)) !== radius) continue;
                            const index = row * cols + col;
                            if (blocked[index]) continue;
                            const distance = (centerX(col) - x) ** 2 + (centerY(row) - y) ** 2;
                            if (distance < bestDistance) {
                                bestDistance = distance;
                                bestIndex = index;
                            }
                        }
                    }
                }
                return bestIndex;
            };

            const start = nearestOpen(startX, startY);
            const goal = nearestOpen(targetX, targetY);
            if (start < 0 || goal < 0 || start === goal) return [];

            const parent = new Int32Array(total);
            parent.fill(-2);
            parent[start] = -1;
            const queue = new Int32Array(total);
            let head = 0;
            let tail = 0;
            queue[tail++] = start;
            const offsets = [-1, 0, 1];

            while (head < tail && parent[goal] === -2) {
                const current = queue[head++];
                const col = current % cols;
                const row = Math.floor(current / cols);
                for (let yIndex = 0; yIndex < offsets.length; yIndex += 1) {
                    for (let xIndex = 0; xIndex < offsets.length; xIndex += 1) {
                        const dx = offsets[xIndex];
                        const dy = offsets[yIndex];
                        if (dx === 0 && dy === 0) continue;
                        const nextCol = col + dx;
                        const nextRow = row + dy;
                        if (nextCol < 0 || nextCol >= cols || nextRow < 0 || nextRow >= rows) continue;
                        const next = nextRow * cols + nextCol;
                        if (blocked[next] || parent[next] !== -2) continue;
                        if (dx !== 0 && dy !== 0 &&
                            (blocked[row * cols + nextCol] || blocked[nextRow * cols + col])) continue;
                        parent[next] = current;
                        queue[tail++] = next;
                    }
                }
            }

            if (parent[goal] === -2) return [];
            const path = [];
            for (let current = goal; current !== start; current = parent[current]) {
                path.push({
                    x: centerX(current % cols),
                    y: centerY(Math.floor(current / cols))
                });
            }
            path.reverse();
            return path;
        }

        /**
         * Checks whether a line segment (x1, y1) -> (x2, y2) is unobstructed by static obstacles.
         * Uses zero-allocation segment-vs-AABB and segment-vs-circle intersection tests.
         * @param {number} x1
         * @param {number} y1
         * @param {number} x2
         * @param {number} y2
         * @param {Array<object>} [staticObstacles]
         * @returns {boolean}
         */
        hasLineOfSight(x1, y1, x2, y2, staticObstacles = this.obstacles) {
            if (!staticObstacles || staticObstacles.length === 0) {
                return true;
            }

            const dx = x2 - x1;
            const dy = y2 - y1;
            const segLenSq = dx * dx + dy * dy;
            if (segLenSq < 1e-6) {
                return true;
            }

            for (let i = 0; i < staticObstacles.length; i += 1) {
                const obs = staticObstacles[i];
                if (obs.type === 'circle') {
                    // Closest point on segment [0, 1] to circle center
                    const t = Math.min(Math.max(((obs.x - x1) * dx + (obs.y - y1) * dy) / segLenSq, 0), 1);
                    const closestX = x1 + t * dx;
                    const closestY = y1 + t * dy;
                    const distSq = (obs.x - closestX) * (obs.x - closestX) + (obs.y - closestY) * (obs.y - closestY);
                    if (distSq <= obs.radius * obs.radius) {
                        return false;
                    }
                } else {
                    // Slab method for segment vs axis-aligned rectangle
                    let tMin = 0;
                    let tMax = 1;
                    const minX = obs.x;
                    const maxX = obs.x + obs.width;
                    const minY = obs.y;
                    const maxY = obs.y + obs.height;

                    if (Math.abs(dx) < 1e-8) {
                        if (x1 < minX || x1 > maxX) continue;
                    } else {
                        const invDx = 1 / dx;
                        let t1 = (minX - x1) * invDx;
                        let t2 = (maxX - x1) * invDx;
                        if (t1 > t2) {
                            const tmp = t1;
                            t1 = t2;
                            t2 = tmp;
                        }
                        tMin = Math.max(tMin, t1);
                        tMax = Math.min(tMax, t2);
                        if (tMin > tMax) continue;
                    }

                    if (Math.abs(dy) < 1e-8) {
                        if (y1 < minY || y1 > maxY) continue;
                    } else {
                        const invDy = 1 / dy;
                        let t1 = (minY - y1) * invDy;
                        let t2 = (maxY - y1) * invDy;
                        if (t1 > t2) {
                            const tmp = t1;
                            t1 = t2;
                            t2 = tmp;
                        }
                        tMin = Math.max(tMin, t1);
                        tMax = Math.min(tMax, t2);
                        if (tMin > tMax) continue;
                    }

                    if (tMin <= tMax) {
                        return false;
                    }
                }
            }

            return true;
        }

        /**
         * Returns the first obstacle in a list colliding with the tank, or null.
         * Does not mutate tank position or velocity.
         * @param {Tank} tank
         * @param {Array<object>} obstacleList
         * @returns {object | null}
         */
        findFirstCollidingObstacle(tank, obstacleList) {
            if (!tank || !obstacleList || obstacleList.length === 0) {
                return null;
            }

            for (let i = 0; i < obstacleList.length; i += 1) {
                const obstacle = obstacleList[i];
                if (this.checkTankObstacleCollision(tank, obstacle)) {
                    return obstacle;
                }
            }

            return null;
        }

        /**
         * Resolves tank collisions against a list of solid obstacles using
         * multi-pass MTV separation and velocity damping on head-on impacts.
         * @param {Tank} tank
         * @param {Array<object>} [obstacleList]
         * @returns {{ collided: boolean, hitIds: Array<string> }}
         */
        resolveTankObstacles(tank, obstacleList = this.obstacles) {
            const result = this._obstacleResult;
            result.collided = false;
            result.hitIds.length = 0;

            if (!tank || !obstacleList || obstacleList.length === 0) {
                return result;
            }

            const maxIterations = 3;

            for (let pass = 0; pass < maxIterations; pass += 1) {
                let movedInPass = false;

                for (let i = 0; i < obstacleList.length; i += 1) {
                    const obstacle = obstacleList[i];
                    if (!this.checkTankObstacleCollision(tank, obstacle)) {
                        continue;
                    }

                    result.collided = true;
                    movedInPass = true;
                    if (pass === 0 && obstacle.id) {
                        result.hitIds.push(obstacle.id);
                    }

                    // Separate tank cleanly from the solid obstacle
                    tank.x += this._mtv.x;
                    tank.y += this._mtv.y;

                    // Restrict inward velocity while allowing sliding and free reversal away
                    if (typeof tank.velocity === 'number' && tank.velocity !== 0) {
                        const vx = tank.velocity * Math.cos(tank.angle);
                        const vy = tank.velocity * Math.sin(tank.angle);
                        const inwardSpeed = vx * this._mtv.nx + vy * this._mtv.ny;

                        if (inwardSpeed < 0) {
                            const speedMag = Math.abs(tank.velocity);
                            const headOnRatio = Math.abs(inwardSpeed) / speedMag;
                            if (headOnRatio > 0.85) {
                                tank.velocity = 0;
                            } else {
                                // Retain tangential sliding speed along the obstacle face
                                tank.velocity *= Math.max(0.25, 1 - headOnRatio * 0.5);
                            }
                        }
                    }
                }

                if (!movedInPass) {
                    break;
                }
            }

            return result;
        }

        /**
         * Resolves physical collisions for any tank-like entity (player or enemy)
         * against static obstacles and battlefield boundaries.
         * @param {object} entity
         * @param {Array<object>} [staticObstacles]
         */
        resolveEntityObstacles(entity, staticObstacles = this.obstacles) {
            this.resolveTankObstacles(entity, staticObstacles);
            const boundsResult = this.constrainTankToBounds(entity);
            if (boundsResult.clampedX || boundsResult.clampedY) {
                this.resolveTankObstacles(entity, staticObstacles);
                this.constrainTankToBounds(entity);
            }
        }

        /**
         * Clamps the tank's center position so no part of its rotated body or cannon
         * crosses outside the battlefield boundaries.
         * @param {Tank} tank
         * @param {{ minX: number, minY: number, maxX: number, maxY: number }} [bounds]
         * @returns {{ clampedX: boolean, clampedY: boolean }}
         */
        constrainTankToBounds(tank, bounds = this.bounds) {
            const result = this._boundsResult;
            if (!tank) {
                result.clampedX = false;
                result.clampedY = false;
                return result;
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

            result.clampedX = clampedX;
            result.clampedY = clampedY;
            return result;
        }

        /**
         * Runs full collision resolution: solid obstacles followed by battlefield boundaries.
         * @param {Tank} tank
         * @returns {{ obstacles: { collided: boolean, hitIds: Array<string> }, bounds: { clampedX: boolean, clampedY: boolean } }}
         */
        resolveTankCollisions(tank) {
            const obstacleResult = this.resolveTankObstacles(tank);
            const boundsResult = this.constrainTankToBounds(tank);

            // If boundary clamping nudged the tank back toward an adjacent obstacle, run one cleanup pass.
            if (boundsResult.clampedX || boundsResult.clampedY) {
                this.resolveTankObstacles(tank);
                this.constrainTankToBounds(tank);
            }

            this._collisionResult.obstacles = obstacleResult;
            this._collisionResult.bounds = boundsResult;
            return this._collisionResult;
        }
    }

    globalScope.CollisionSystem = CollisionSystem;
})(window);
