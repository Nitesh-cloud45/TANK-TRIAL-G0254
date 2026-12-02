/**
 * TANK TRIAL (G0254)
 * Phase 2 & 3: HTML5 Canvas initialization, core game loop, and top-down military battlefield terrain.
 */

(function () {
    'use strict';

    /**
     * Application runtime state for the core loop and cached battlefield scene.
     */
    const loopState = {
        canvas: null,
        ctx: null,
        terrainCache: null,
        terrainData: null,
        cachedLevelNumber: null,
        cachedTerrainTheme: null,
        tank: null,
        collision: null,
        input: null,
        inputChips: [],
        lastInputSignature: '',
        game: null,
        isRunning: false,
        animationFrameId: null,
        lastTimestamp: 0,
        deltaTime: 0,
        elapsedTime: 0,
        frameCount: 0,
        fps: 0,
        fpsFrameCounter: 0,
        fpsTimer: 0
    };

    /**
     * Creates a deterministic pseudo-random generator (Mulberry32) so terrain
     * features are generated identically once and remain stationary across frames.
     * @param {number} seed
     * @returns {function(): number}
     */
    function createSeededRng(seed) {
        let state = seed >>> 0;
        return function nextRandom() {
            state = (state + 0x6D2B79F5) >>> 0;
            let t = Math.imul(state ^ (state >>> 15), 1 | state);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    /**
     * Displays a non-intrusive fallback banner when Canvas initialization fails.
     * @param {string} message - Human-readable error message.
     */
    function showCanvasFallbackMessage(message) {
        const stage = document.querySelector('.canvas-frame') || document.querySelector('.battlefield-stage');
        if (!stage) {
            return;
        }

        const existingBanner = stage.querySelector('.canvas-error-banner');
        if (existingBanner) {
            existingBanner.textContent = message;
            return;
        }

        const banner = document.createElement('div');
        banner.className = 'canvas-error-banner';
        banner.setAttribute('role', 'alert');
        banner.textContent = message;
        stage.appendChild(banner);
    }

    /**
     * Initializes the #gameCanvas element and acquires its 2D rendering context.
     * Sets intrinsic canvas dimensions from GAME_CONFIG without distorting coordinates.
     * @param {string} canvasId - Target canvas element ID.
     * @param {object} config - Global GAME_CONFIG object.
     * @returns {{ canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D } | null}
     */
    function initializeCanvas(canvasId, config) {
        const canvas = document.getElementById(canvasId);
        if (!canvas || !(canvas instanceof HTMLCanvasElement)) {
            console.error(`[${config.GAME_ID}] Canvas element #${canvasId} was not found.`);
            showCanvasFallbackMessage('Unable to initialize battlefield display: canvas element missing.');
            return null;
        }

        const ctx = canvas.getContext('2d');
        if (!ctx) {
            console.error(`[${config.GAME_ID}] Failed to acquire 2D rendering context.`);
            showCanvasFallbackMessage('Your browser does not support HTML5 2D Canvas rendering.');
            return null;
        }

        // Set intrinsic resolution once during initialization to avoid per-frame flicker.
        canvas.width = config.CANVAS_WIDTH;
        canvas.height = config.CANVAS_HEIGHT;

        return { canvas, ctx };
    }

    /**
     * Checks whether an x-coordinate falls within the main road + shoulder buffer.
     * @param {number} x
     * @param {object} road
     * @param {number} padding
     * @returns {boolean}
     */
    function isNearRoad(x, road, padding) {
        return x >= road.x - road.shoulderWidth - padding &&
            x <= road.x + road.width + road.shoulderWidth + padding;
    }

    /**
     * Generates all static battlefield terrain geometry once using a seeded PRNG.
     * Keeps decorative props out of the main road and starting zone for future gameplay.
     * @param {object} config
     * @returns {object}
     */
    function generateBattlefieldData(config) {
        const rng = createSeededRng(config.TERRAIN.SEED);
        const width = config.CANVAS_WIDTH;
        const height = config.CANVAS_HEIGHT;
        const road = config.TERRAIN.ROAD;

        const grassPatches = [];
        for (let i = 0; i < 42; i += 1) {
            const x = rng() * width;
            const y = rng() * height;
            if (isNearRoad(x, road, 24)) {
                continue;
            }
            grassPatches.push({
                x,
                y,
                rx: 26 + rng() * 44,
                ry: 16 + rng() * 30,
                rotation: rng() * Math.PI,
                tone: rng() > 0.45 ? 'dark' : 'light'
            });
        }

        const dirtPatches = [];
        for (let i = 0; i < 10; i += 1) {
            const onLeft = i % 2 === 0;
            const x = onLeft
                ? 110 + rng() * (road.x - 165)
                : road.x + road.width + 55 + rng() * (width - (road.x + road.width + 165));
            const y = 70 + rng() * (height - 140);
            const blobs = [];
            const blobCount = 3 + Math.floor(rng() * 3);
            for (let b = 0; b < blobCount; b += 1) {
                const angle = (Math.PI * 2 * b) / blobCount + rng() * 0.8;
                const dist = 8 + rng() * 14;
                blobs.push({
                    dx: Math.cos(angle) * dist,
                    dy: Math.sin(angle) * dist,
                    rx: 12 + rng() * 14,
                    ry: 8 + rng() * 11,
                    rotation: rng() * Math.PI
                });
            }
            dirtPatches.push({ x, y, blobs });
        }

        const grassTufts = [];
        for (let i = 0; i < 110; i += 1) {
            const x = 18 + rng() * (width - 36);
            const y = 18 + rng() * (height - 36);
            if (isNearRoad(x, road, 14)) {
                continue;
            }
            grassTufts.push({
                x,
                y,
                scale: 0.75 + rng() * 0.65,
                tilt: (rng() - 0.5) * 0.5
            });
        }

        // Decorative stones scattered naturally in fields and along outer shoulders
        const stones = [];
        for (let i = 0; i < 55; i += 1) {
            const x = 22 + rng() * (width - 44);
            const y = 22 + rng() * (height - 44);
            // Leave center of main road clear for smooth driving and checkpoints
            if (x > road.x + 18 && x < road.x + road.width - 18) {
                continue;
            }
            stones.push({
                x,
                y,
                radius: 2 + rng() * 3.8,
                aspect: 0.65 + rng() * 0.45,
                rotation: rng() * Math.PI,
                shade: rng() > 0.5 ? 'mid' : 'dark'
            });
        }

        // Road surface pebbles & grit speckles
        const roadSpeckles = [];
        for (let i = 0; i < 150; i += 1) {
            roadSpeckles.push({
                x: road.x + 8 + rng() * (road.width - 16),
                y: 8 + rng() * (height - 16),
                size: 1 + rng() * 1.8,
                alpha: 0.14 + rng() * 0.22,
                light: rng() > 0.5
            });
        }

        // Outer-edge decorative rock outcrops (separate from future playable obstacles)
        const rockClusters = [
            { x: 48, y: 120, scale: 1.0 },
            { x: 74, y: 468, scale: 0.9 },
            { x: 852, y: 158, scale: 1.05 },
            { x: 830, y: 505, scale: 0.85 }
        ];

        // Bushes placed strictly near left/right outer edges without overlapping rock clusters
        const bushes = [];
        const edgeZones = [
            { minX: 28, maxX: 96 },
            { minX: width - 96, maxX: width - 28 }
        ];
        for (let z = 0; z < edgeZones.length; z += 1) {
            const zone = edgeZones[z];
            for (let i = 0; i < 9; i += 1) {
                const baseY = 42 + i * 64 + (rng() - 0.5) * 20;
                const x = zone.minX + rng() * (zone.maxX - zone.minX);
                const overlapsRock = rockClusters.some(
                    (rc) => Math.hypot(rc.x - x, rc.y - baseY) < 42
                );
                if (overlapsRock) {
                    continue;
                }
                const baseRadius = 13 + rng() * 9;
                const lobes = [];
                const lobeCount = 4;
                for (let l = 0; l < lobeCount; l += 1) {
                    const angle = (Math.PI * 2 * l) / lobeCount + rng() * 0.7;
                    const dist = baseRadius * (0.35 + rng() * 0.35);
                    lobes.push({
                        dx: Math.cos(angle) * dist,
                        dy: Math.sin(angle) * dist,
                        r: baseRadius * (0.52 + rng() * 0.25)
                    });
                }
                bushes.push({ x, y: baseY, r: baseRadius, lobes });
            }
        }

        return {
            grassPatches,
            dirtPatches,
            grassTufts,
            stones,
            roadSpeckles,
            bushes,
            rockClusters
        };
    }

    /**
     * Renders the olive-green grass base, organic terrain patches, and dirt clearings.
     * @param {CanvasRenderingContext2D} ctx
     * @param {object} config
     * @param {object} data
     */
    function paintGrassTerrain(ctx, config, data) {
        const width = config.CANVAS_WIDTH;
        const height = config.CANVAS_HEIGHT;
        const colors = config.TERRAIN.COLORS;

        const baseGrad = ctx.createRadialGradient(
            width / 2,
            height / 2,
            60,
            width / 2,
            height / 2,
            width * 0.65
        );
        baseGrad.addColorStop(0, colors.grassBase);
        baseGrad.addColorStop(1, colors.grassDeep);
        ctx.fillStyle = baseGrad;
        ctx.fillRect(0, 0, width, height);

        // Soft organic grass shade patches
        for (const patch of data.grassPatches) {
            ctx.save();
            ctx.translate(patch.x, patch.y);
            ctx.rotate(patch.rotation);
            ctx.fillStyle = patch.tone === 'dark' ? colors.grassDark : colors.grassLight;
            ctx.globalAlpha = patch.tone === 'dark' ? 0.48 : 0.32;
            ctx.beginPath();
            ctx.ellipse(0, 0, patch.rx, patch.ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Natural organic earth clearings scattered on the flanking grounds
        for (const dirt of data.dirtPatches) {
            ctx.save();
            ctx.translate(dirt.x, dirt.y);

            ctx.fillStyle = colors.dirtPatchEdge;
            ctx.globalAlpha = 0.45;
            for (const blob of dirt.blobs) {
                ctx.save();
                ctx.translate(blob.dx, blob.dy);
                ctx.rotate(blob.rotation);
                ctx.beginPath();
                ctx.ellipse(0, 0, blob.rx + 5, blob.ry + 4, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            ctx.fillStyle = colors.dirtPatch;
            ctx.globalAlpha = 0.58;
            for (const blob of dirt.blobs) {
                ctx.save();
                ctx.translate(blob.dx, blob.dy);
                ctx.rotate(blob.rotation);
                ctx.beginPath();
                ctx.ellipse(0, 0, blob.rx, blob.ry, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            ctx.restore();
        }

        // Subtle grass tufts
        ctx.save();
        ctx.strokeStyle = colors.grassTuft;
        ctx.lineWidth = 1.2;
        ctx.lineCap = 'round';
        for (const tuft of data.grassTufts) {
            const s = tuft.scale;
            ctx.beginPath();
            ctx.moveTo(tuft.x, tuft.y);
            ctx.lineTo(tuft.x - 3 * s + tuft.tilt * 3, tuft.y - 5 * s);
            ctx.moveTo(tuft.x, tuft.y);
            ctx.lineTo(tuft.x + tuft.tilt * 2, tuft.y - 6 * s);
            ctx.moveTo(tuft.x, tuft.y);
            ctx.lineTo(tuft.x + 3.5 * s + tuft.tilt * 3, tuft.y - 4.5 * s);
            ctx.stroke();
        }
        ctx.restore();
    }

    /**
     * Renders the vertical main dirt road, worn shoulders, boundaries, speckles, and tire tracks.
     * @param {CanvasRenderingContext2D} ctx
     * @param {object} config
     * @param {object} data
     */
    function paintMainRoad(ctx, config, data) {
        const height = config.CANVAS_HEIGHT;
        const road = config.TERRAIN.ROAD;

        // Earth shoulder / gravel verge
        ctx.fillStyle = road.shoulderColor;
        ctx.fillRect(
            road.x - road.shoulderWidth,
            0,
            road.width + road.shoulderWidth * 2,
            height
        );

        // Main packed dirt road bed with subtle crowned center lighting
        const roadGrad = ctx.createLinearGradient(road.x, 0, road.x + road.width, 0);
        roadGrad.addColorStop(0, '#4f422e');
        roadGrad.addColorStop(0.22, road.surfaceBase);
        roadGrad.addColorStop(0.5, road.surfaceCenter);
        roadGrad.addColorStop(0.78, road.surfaceBase);
        roadGrad.addColorStop(1, '#4f422e');
        ctx.fillStyle = roadGrad;
        ctx.fillRect(road.x, 0, road.width, height);

        // Clear road boundaries
        ctx.save();
        ctx.strokeStyle = road.borderColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(road.x, 0);
        ctx.lineTo(road.x, height);
        ctx.moveTo(road.x + road.width, 0);
        ctx.lineTo(road.x + road.width, height);
        ctx.stroke();

        // Subtle outer shoulder edge definition
        ctx.strokeStyle = 'rgba(28, 24, 17, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.moveTo(road.x - road.shoulderWidth + 2, 0);
        ctx.lineTo(road.x - road.shoulderWidth + 2, height);
        ctx.moveTo(road.x + road.width + road.shoulderWidth - 2, 0);
        ctx.lineTo(road.x + road.width + road.shoulderWidth - 2, height);
        ctx.stroke();
        ctx.restore();

        // Dual armored tread/tire tracks running vertically down the main road
        const trackOffsets = [
            road.x + 40,
            road.x + 62,
            road.x + road.width - 62,
            road.x + road.width - 40
        ];

        ctx.save();
        for (const baseX of trackOffsets) {
            ctx.strokeStyle = road.trackColor;
            ctx.lineWidth = 6;
            ctx.beginPath();
            for (let y = 0; y <= height; y += 20) {
                const sway = Math.sin(y * 0.018) * 2.2;
                if (y === 0) {
                    ctx.moveTo(baseX + sway, y);
                } else {
                    ctx.lineTo(baseX + sway, y);
                }
            }
            ctx.stroke();

            // Subtle tread rib marks inside tracks
            ctx.strokeStyle = road.trackHighlight;
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 7]);
            ctx.beginPath();
            for (let y = 0; y <= height; y += 20) {
                const sway = Math.sin(y * 0.018) * 2.2;
                if (y === 0) {
                    ctx.moveTo(baseX + sway, y);
                } else {
                    ctx.lineTo(baseX + sway, y);
                }
            }
            ctx.stroke();
            ctx.setLineDash([]);
        }
        ctx.restore();

        // Fine road grit and pebble speckles
        for (const speck of data.roadSpeckles) {
            ctx.fillStyle = speck.light
                ? `rgba(155, 138, 108, ${speck.alpha})`
                : `rgba(45, 36, 24, ${speck.alpha})`;
            ctx.fillRect(speck.x, speck.y, speck.size, speck.size);
        }
    }

    /**
     * Renders decorative stones, edge rock outcrops, and top-down foliage bushes.
     * @param {CanvasRenderingContext2D} ctx
     * @param {object} config
     * @param {object} data
     */
    function paintEnvironmentalDetails(ctx, config, data) {
        const colors = config.TERRAIN.COLORS;

        // Small scattered stones
        for (const stone of data.stones) {
            ctx.save();
            ctx.translate(stone.x, stone.y);
            ctx.rotate(stone.rotation);

            ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
            ctx.beginPath();
            ctx.ellipse(1.5, 1.5, stone.radius, stone.radius * stone.aspect, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = stone.shade === 'mid' ? colors.stoneMid : colors.stoneDark;
            ctx.beginPath();
            ctx.ellipse(0, 0, stone.radius, stone.radius * stone.aspect, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Outer-edge decorative rock outcrops
        for (const cluster of data.rockClusters) {
            const s = cluster.scale;
            ctx.save();
            ctx.translate(cluster.x, cluster.y);

            ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
            ctx.beginPath();
            ctx.ellipse(3 * s, 4 * s, 16 * s, 11 * s, 0.2, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = colors.stoneDark;
            ctx.beginPath();
            ctx.ellipse(0, 0, 14 * s, 10 * s, 0.2, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = colors.stoneMid;
            ctx.beginPath();
            ctx.ellipse(-3 * s, -2 * s, 9 * s, 6.5 * s, -0.3, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = colors.stoneLight;
            ctx.beginPath();
            ctx.ellipse(-5 * s, -3 * s, 4 * s, 2.5 * s, -0.2, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        }

        // Layered bushes along outer left/right perimeters
        for (const bush of data.bushes) {
            ctx.save();
            ctx.translate(bush.x, bush.y);

            // Ground shadow
            ctx.fillStyle = colors.bushShadow;
            ctx.beginPath();
            ctx.arc(3, 4, bush.r * 1.05, 0, Math.PI * 2);
            ctx.fill();

            // Outer foliage lobes
            ctx.fillStyle = colors.bushOuter;
            ctx.beginPath();
            ctx.arc(0, 0, bush.r, 0, Math.PI * 2);
            for (const lobe of bush.lobes) {
                ctx.moveTo(lobe.dx + lobe.r, lobe.dy);
                ctx.arc(lobe.dx, lobe.dy, lobe.r, 0, Math.PI * 2);
            }
            ctx.fill();

            // Mid canopy
            ctx.fillStyle = colors.bushMid;
            ctx.beginPath();
            ctx.arc(-1.5, -1.5, bush.r * 0.72, 0, Math.PI * 2);
            for (const lobe of bush.lobes) {
                ctx.moveTo(lobe.dx * 0.7 + lobe.r * 0.65, lobe.dy * 0.7);
                ctx.arc(lobe.dx * 0.7, lobe.dy * 0.7, lobe.r * 0.65, 0, Math.PI * 2);
            }
            ctx.fill();

            // Top foliage highlight
            ctx.fillStyle = colors.bushHighlight;
            ctx.beginPath();
            ctx.arc(-bush.r * 0.22, -bush.r * 0.24, bush.r * 0.38, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        }
    }

    /**
     * Renders subtle tactical grid, border frame, and military yellow road/start-zone markings.
     * @param {CanvasRenderingContext2D} ctx
     * @param {object} config
     */
    function paintMilitaryMarkings(ctx, config) {
        const width = config.CANVAS_WIDTH;
        const height = config.CANVAS_HEIGHT;
        const colors = config.BACKGROUND_COLORS;
        const tColors = config.TERRAIN.COLORS;
        const road = config.TERRAIN.ROAD;
        const start = config.TERRAIN.START_ZONE;
        const cellSize = config.LOOP.GRID_CELL_SIZE;

        // Subtle tactical map grid overlay
        if (config.DEFAULT_SETTINGS.showGrid) {
            ctx.save();
            ctx.lineWidth = 1;
            for (let x = cellSize, col = 1; x < width; x += cellSize, col += 1) {
                ctx.strokeStyle = col % 4 === 0 ? colors.gridMajor : colors.gridLine;
                ctx.beginPath();
                ctx.moveTo(x + 0.5, 0);
                ctx.lineTo(x + 0.5, height);
                ctx.stroke();
            }
            for (let y = cellSize, row = 1; y < height; y += cellSize, row += 1) {
                ctx.strokeStyle = row % 4 === 0 ? colors.gridMajor : colors.gridLine;
                ctx.beginPath();
                ctx.moveTo(0, y + 0.5);
                ctx.lineTo(width, y + 0.5);
                ctx.stroke();
            }
            ctx.restore();
        }

        // Military yellow dashed centerline markers along upper/middle road (subtle, keeps road clear)
        ctx.save();
        ctx.strokeStyle = tColors.markingYellowSoft;
        ctx.lineWidth = 2;
        ctx.setLineDash([14, 18]);
        ctx.beginPath();
        ctx.moveTo(road.x + road.width / 2, 24);
        ctx.lineTo(road.x + road.width / 2, start.y - 22);
        ctx.stroke();
        ctx.setLineDash([]);

        // North exit threshold bars
        ctx.fillStyle = tColors.markingYellowSoft;
        ctx.fillRect(road.x + 16, 18, 28, 4);
        ctx.fillRect(road.x + road.width - 44, 18, 28, 4);

        // Clear Starting Staging Zone on lower road
        ctx.fillStyle = 'rgba(20, 23, 20, 0.18)';
        ctx.fillRect(start.x, start.y, start.width, start.height);

        ctx.strokeStyle = tColors.markingYellow;
        ctx.lineWidth = 2;
        const bLen = 14;
        const corners = [
            [start.x, start.y, 1, 1],
            [start.x + start.width, start.y, -1, 1],
            [start.x, start.y + start.height, 1, -1],
            [start.x + start.width, start.y + start.height, -1, -1]
        ];
        for (const [cx, cy, dx, dy] of corners) {
            ctx.beginPath();
            ctx.moveTo(cx, cy + dy * bLen);
            ctx.lineTo(cx, cy);
            ctx.lineTo(cx + dx * bLen, cy);
            ctx.stroke();
        }

        // Forward direction chevron inside start zone
        const centerX = start.x + start.width / 2;
        const chevronY = start.y + 26;
        ctx.strokeStyle = tColors.markingYellow;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(centerX - 12, chevronY + 8);
        ctx.lineTo(centerX, chevronY);
        ctx.lineTo(centerX + 12, chevronY + 8);
        ctx.stroke();

        ctx.fillStyle = tColors.markingYellow;
        ctx.font = 'bold 10px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('START ZONE', centerX, start.y + start.height - 15);

        // Subtle battlefield perimeter frame
        ctx.strokeStyle = 'rgba(74, 92, 66, 0.65)';
        ctx.lineWidth = 2;
        ctx.strokeRect(8, 8, width - 16, height - 16);
        ctx.restore();
    }

    /**
     * Checks whether a point lies near any polyline segment of a multi-waypoint road.
     * @param {number} px
     * @param {number} py
     * @param {Array<{x: number, y: number}>} waypoints
     * @param {number} halfWidth
     * @returns {boolean}
     */
    function isNearRoadWaypoints(px, py, waypoints, halfWidth) {
        for (let i = 0; i < waypoints.length - 1; i += 1) {
            const ax = waypoints[i].x;
            const ay = waypoints[i].y;
            const bx = waypoints[i + 1].x;
            const by = waypoints[i + 1].y;
            const dx = bx - ax;
            const dy = by - ay;
            const lenSq = dx * dx + dy * dy;
            if (lenSq < 1e-6) continue;
            const t = Math.min(Math.max(((px - ax) * dx + (py - ay) * dy) / lenSq, 0), 1);
            const cx = ax + t * dx;
            const cy = ay + t * dy;
            if (Math.hypot(px - cx, py - cy) <= halfWidth) {
                return true;
            }
        }
        return false;
    }

    /**
     * Builds the distinct Level 2 arid canyon / S-bend convoy terrain onto an offscreen canvas.
     * @param {CanvasRenderingContext2D} ctx
     * @param {object} config
     * @param {object} levelData
     * @returns {object}
     */
    function paintAridCanyonTerrain(ctx, config, levelData) {
        const width = config.CANVAS_WIDTH;
        const height = config.CANVAS_HEIGHT;
        const rng = createSeededRng(levelData.seed || 20260255);
        const waypoints = Array.isArray(levelData.roadWaypoints) && levelData.roadWaypoints.length >= 2
            ? levelData.roadWaypoints
            : [
                { x: 140, y: 600 },
                { x: 140, y: 305 },
                { x: 764, y: 305 },
                { x: 764, y: 0 }
            ];
        const start = levelData.startZone || { x: 90, y: 496, width: 100, height: 74 };

        // Warm arid ochre & dry olive scrubland gradient
        const baseGrad = ctx.createRadialGradient(width * 0.5, height * 0.5, 80, width * 0.5, height * 0.5, width * 0.72);
        baseGrad.addColorStop(0, '#3e3824');
        baseGrad.addColorStop(1, '#262216');
        ctx.fillStyle = baseGrad;
        ctx.fillRect(0, 0, width, height);

        // Organic dry scrub & canyon sand patches away from the road
        const grassPatches = [];
        for (let i = 0; i < 34; i += 1) {
            const x = rng() * width;
            const y = rng() * height;
            if (isNearRoadWaypoints(x, y, waypoints, 86)) continue;
            grassPatches.push({
                x,
                y,
                rx: 24 + rng() * 42,
                ry: 16 + rng() * 28,
                rotation: rng() * Math.PI,
                tone: rng() > 0.45 ? '#2e2a1b' : '#4b432b'
            });
        }
        for (const p of grassPatches) {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rotation);
            ctx.fillStyle = p.tone;
            ctx.globalAlpha = 0.42;
            ctx.beginPath();
            ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Canyon S-bend convoy road: shoulder, roadbed, edge lines, tire ruts, and speckles
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const traceRoad = () => {
            ctx.beginPath();
            ctx.moveTo(waypoints[0].x, waypoints[0].y);
            for (let i = 1; i < waypoints.length; i += 1) {
                ctx.lineTo(waypoints[i].x, waypoints[i].y);
            }
        };

        // Road verge / gravel shoulder
        ctx.strokeStyle = '#3e3523';
        ctx.lineWidth = 148;
        traceRoad();
        ctx.stroke();

        // Outer road dark boundary
        ctx.strokeStyle = '#2d2518';
        ctx.lineWidth = 128;
        traceRoad();
        ctx.stroke();

        // Packed canyon earth roadbed
        ctx.strokeStyle = '#68563a';
        ctx.lineWidth = 120;
        traceRoad();
        ctx.stroke();

        // Subtle inner crown highlight
        ctx.strokeStyle = '#736042';
        ctx.lineWidth = 76;
        traceRoad();
        ctx.stroke();

        // Dual armored convoy tire tracks along center of S-bend
        ctx.strokeStyle = 'rgba(42, 33, 21, 0.34)';
        ctx.lineWidth = 34;
        traceRoad();
        ctx.stroke();

        ctx.strokeStyle = '#6d5b3e';
        ctx.lineWidth = 20;
        traceRoad();
        ctx.stroke();

        // Tactical yellow dashed convoy centerline
        ctx.strokeStyle = 'rgba(212, 167, 44, 0.36)';
        ctx.lineWidth = 2;
        ctx.setLineDash([14, 18]);
        traceRoad();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Road grit speckles & scattered canyon pebbles
        const roadSpeckles = [];
        const stones = [];
        for (let i = 0; i < 140; i += 1) {
            const sx = 12 + rng() * (width - 24);
            const sy = 12 + rng() * (height - 24);
            if (isNearRoadWaypoints(sx, sy, waypoints, 54)) {
                roadSpeckles.push({ x: sx, y: sy, size: 1 + rng() * 1.8 });
                ctx.fillStyle = rng() > 0.5 ? 'rgba(170, 148, 108, 0.22)' : 'rgba(46, 36, 22, 0.24)';
                ctx.fillRect(sx, sy, 1.8, 1.8);
            } else if (!isNearRoadWaypoints(sx, sy, waypoints, 72)) {
                stones.push({ x: sx, y: sy });
                ctx.fillStyle = rng() > 0.5 ? '#6d695e' : '#4c4940';
                ctx.beginPath();
                ctx.arc(sx, sy, 2 + rng() * 2.8, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Dry scrub bushes tucked along outer margins
        const bushes = [];
        for (let i = 0; i < 16; i += 1) {
            const bx = i < 8 ? 22 + rng() * 42 : width - 64 + rng() * 42;
            const by = 45 + (i % 8) * 68 + (rng() - 0.5) * 18;
            if (isNearRoadWaypoints(bx, by, waypoints, 82)) continue;
            const br = 11 + rng() * 7;
            bushes.push({ x: bx, y: by, r: br });
            ctx.fillStyle = 'rgba(12, 14, 10, 0.38)';
            ctx.beginPath();
            ctx.arc(bx + 2, by + 3, br, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#3b4223';
            ctx.beginPath();
            ctx.arc(bx, by, br, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#4e562e';
            ctx.beginPath();
            ctx.arc(bx - 2, by - 2, br * 0.58, 0, Math.PI * 2);
            ctx.fill();
        }

        // Subtle tactical grid overlay
        if (config.DEFAULT_SETTINGS.showGrid) {
            const cellSize = config.LOOP.GRID_CELL_SIZE;
            ctx.save();
            ctx.lineWidth = 1;
            for (let x = cellSize, col = 1; x < width; x += cellSize, col += 1) {
                ctx.strokeStyle = col % 4 === 0 ? 'rgba(212, 198, 152, 0.08)' : 'rgba(212, 198, 152, 0.04)';
                ctx.beginPath();
                ctx.moveTo(x + 0.5, 0);
                ctx.lineTo(x + 0.5, height);
                ctx.stroke();
            }
            for (let y = cellSize, row = 1; y < height; y += cellSize, row += 1) {
                ctx.strokeStyle = row % 4 === 0 ? 'rgba(212, 198, 152, 0.08)' : 'rgba(212, 198, 152, 0.04)';
                ctx.beginPath();
                ctx.moveTo(0, y + 0.5);
                ctx.lineTo(width, y + 0.5);
                ctx.stroke();
            }
            ctx.restore();
        }

        // Level 2 START ZONE staging brackets at bottom-left road entry
        ctx.save();
        ctx.fillStyle = 'rgba(20, 20, 16, 0.22)';
        ctx.fillRect(start.x, start.y, start.width, start.height);
        ctx.strokeStyle = 'rgba(212, 167, 44, 0.72)';
        ctx.lineWidth = 2;
        const bLen = 14;
        const corners = [
            [start.x, start.y, 1, 1],
            [start.x + start.width, start.y, -1, 1],
            [start.x, start.y + start.height, 1, -1],
            [start.x + start.width, start.y + start.height, -1, -1]
        ];
        for (const [cx, cy, dx, dy] of corners) {
            ctx.beginPath();
            ctx.moveTo(cx, cy + dy * bLen);
            ctx.lineTo(cx, cy);
            ctx.lineTo(cx + dx * bLen, cy);
            ctx.stroke();
        }
        const centerX = start.x + start.width * 0.5;
        const chevronY = start.y + 24;
        ctx.beginPath();
        ctx.moveTo(centerX - 12, chevronY + 8);
        ctx.lineTo(centerX, chevronY);
        ctx.lineTo(centerX + 12, chevronY + 8);
        ctx.stroke();
        ctx.fillStyle = 'rgba(212, 167, 44, 0.8)';
        ctx.font = 'bold 10px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('START ZONE', centerX, start.y + start.height - 15);

        ctx.strokeStyle = 'rgba(138, 122, 82, 0.65)';
        ctx.lineWidth = 2;
        ctx.strokeRect(8, 8, width - 16, height - 16);
        ctx.restore();

        return {
            grassPatches,
            dirtPatches: [],
            grassTufts: [],
            stones,
            roadSpeckles,
            bushes,
            rockClusters: []
        };
    }

    /**
     * Builds and caches the static battlefield onto an offscreen canvas for the active level.
     * @param {object} config
     * @param {object} [levelData]
     * @returns {{ cacheCanvas: HTMLCanvasElement, data: object }}
     */
    function buildTerrainCache(config, levelData = null) {
        const cacheCanvas = document.createElement('canvas');
        cacheCanvas.width = config.CANVAS_WIDTH;
        cacheCanvas.height = config.CANVAS_HEIGHT;

        const cacheCtx = cacheCanvas.getContext('2d');
        if (levelData && levelData.terrainTheme === 'arid_canyon') {
            const data = paintAridCanyonTerrain(cacheCtx, config, levelData);
            return { cacheCanvas, data };
        }

        const data = generateBattlefieldData(config);
        paintGrassTerrain(cacheCtx, config, data);
        paintMainRoad(cacheCtx, config, data);
        paintEnvironmentalDetails(cacheCtx, config, data);
        paintMilitaryMarkings(cacheCtx, config);

        return { cacheCanvas, data };
    }

    /**
     * Rebuilds the offscreen terrain cache only when the active level changes.
     */
    function ensureLevelTerrainCache() {
        const levelData = loopState.game && loopState.game.levels
            ? loopState.game.levels.getCurrentLevelData()
            : null;
        const levelNum = levelData ? levelData.levelNumber : 1;

        if (loopState.terrainCache && loopState.cachedLevelNumber === levelNum) {
            return;
        }

        const terrain = buildTerrainCache(GAME_CONFIG, levelData);
        loopState.terrainCache = terrain.cacheCanvas;
        loopState.terrainData = terrain.data;
        loopState.cachedLevelNumber = levelNum;
        loopState.cachedTerrainTheme = levelData && levelData.terrainTheme
            ? levelData.terrainTheme
            : 'woodland_road';
    }

    /**
     * Caches input testing indicator DOM nodes for Phase 5 key monitoring.
     */
    function initializeInputDebugPanel() {
        const panel = document.getElementById('inputDebugPanel');
        if (!panel) {
            return;
        }

        const labelMap = {
            KeyW: 'W',
            KeyA: 'A',
            KeyS: 'S',
            KeyD: 'D',
            ArrowUp: '↑',
            ArrowLeft: '←',
            ArrowDown: '↓',
            ArrowRight: '→',
            Space: 'SPACE'
        };

        const chips = panel.querySelectorAll('[data-key]');
        loopState.inputChips = Array.from(chips).map((el) => ({
            el,
            code: el.getAttribute('data-key'),
            label: labelMap[el.getAttribute('data-key')] || el.getAttribute('data-key')
        }));
    }

    /**
     * Updates the temporary development input indicator only when pressed keys change.
     */
    function updateInputDebugPanel() {
        if (!loopState.input || loopState.inputChips.length === 0) {
            return;
        }

        const signature = loopState.inputChips
            .map((chip) => (loopState.input.isKeyPressed(chip.code) ? '1' : '0'))
            .join('');

        if (signature === loopState.lastInputSignature) {
            return;
        }

        loopState.lastInputSignature = signature;
        for (const chip of loopState.inputChips) {
            const active = loopState.input.isKeyPressed(chip.code);
            chip.el.textContent = `${chip.label}: ${active ? 'ACTIVE' : 'INACTIVE'}`;
            chip.el.classList.toggle('is-active', active);
        }
    }

    /**
     * Updates core loop timing and telemetry.
     * @param {number} deltaTime - Clamped elapsed seconds since the previous frame.
     */
    function update(deltaTime) {
        loopState.deltaTime = deltaTime;
        loopState.elapsedTime += deltaTime;
        loopState.frameCount += 1;

        loopState.fpsFrameCounter += 1;
        loopState.fpsTimer += deltaTime;
        if (loopState.fpsTimer >= 0.5) {
            loopState.fps = Math.round(loopState.fpsFrameCounter / loopState.fpsTimer);
            loopState.fpsFrameCounter = 0;
            loopState.fpsTimer = 0;
        }

        updateInputDebugPanel();

        if (loopState.game && typeof loopState.game.update === 'function') {
            loopState.game.update(deltaTime);
        } else if (loopState.tank && loopState.input && typeof loopState.tank.update === 'function') {
            loopState.tank.update(deltaTime, loopState.input);
            if (loopState.collision && typeof loopState.collision.resolveTankCollisions === 'function') {
                loopState.collision.resolveTankCollisions(loopState.tank);
            }
        }
    }

    /**
     * Renders the cached battlefield terrain, active game entities, and HUD without flicker.
     * @param {CanvasRenderingContext2D} ctx
     */
    function render(ctx) {
        const {
            CANVAS_WIDTH,
            CANVAS_HEIGHT,
            LOOP
        } = GAME_CONFIG;

        ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        ensureLevelTerrainCache();

        if (loopState.terrainCache) {
            ctx.drawImage(loopState.terrainCache, 0, 0);
        }

        if (loopState.game && typeof loopState.game.render === 'function') {
            loopState.game.render(ctx, {
                fps: loopState.fps || LOOP.TARGET_FPS,
                frameCount: loopState.frameCount
            });
        } else if (loopState.tank && typeof loopState.tank.render === 'function') {
            loopState.tank.render(ctx);
        }
    }

    /**
     * Core requestAnimationFrame loop callback.
     * @param {DOMHighResTimeStamp} timestamp
     */
    function gameLoop(timestamp) {
        if (!loopState.isRunning) {
            return;
        }

        if (loopState.lastTimestamp === 0) {
            loopState.lastTimestamp = timestamp;
        }

        const rawDelta = (timestamp - loopState.lastTimestamp) / 1000;
        const deltaTime = Math.min(Math.max(rawDelta, 0), GAME_CONFIG.LOOP.MAX_DELTA_TIME);
        loopState.lastTimestamp = timestamp;

        update(deltaTime);
        render(loopState.ctx);

        loopState.animationFrameId = window.requestAnimationFrame(gameLoop);
    }

    /**
     * Starts the game loop safely, ensuring no duplicate loops are created.
     */
    function startGameLoop() {
        if (loopState.isRunning || loopState.animationFrameId !== null) {
            return;
        }

        if (!loopState.canvas || !loopState.ctx) {
            return;
        }

        loopState.isRunning = true;
        loopState.lastTimestamp = 0;
        loopState.animationFrameId = window.requestAnimationFrame(gameLoop);
    }

    /**
     * Stops the active game loop cleanly.
     */
    function stopGameLoop() {
        loopState.isRunning = false;
        if (loopState.animationFrameId !== null) {
            window.cancelAnimationFrame(loopState.animationFrameId);
            loopState.animationFrameId = null;
        }
    }

    /**
     * Application bootstrap on DOM readiness.
     */
    function bootstrap() {
        if (typeof GAME_CONFIG === 'undefined') {
            console.error('GAME_CONFIG is not defined. Check js/config.js loading order.');
            showCanvasFallbackMessage('Configuration error: GAME_CONFIG missing.');
            return;
        }

        const initialized = initializeCanvas('gameCanvas', GAME_CONFIG);
        if (!initialized) {
            return;
        }

        loopState.canvas = initialized.canvas;
        loopState.ctx = initialized.ctx;

        // Preserve Phase 1 Game initialization across all module stubs.
        if (typeof Game === 'function') {
            const game = new Game(loopState.canvas, GAME_CONFIG);
            game.init();
            loopState.game = game;
            loopState.tank = game.tank;
            loopState.collision = game.collision;
            loopState.input = game.input;
            window.tankTrialGame = game;
        } else {
            if (typeof Tank === 'function') {
                loopState.tank = new Tank(GAME_CONFIG);
            }
            if (typeof CollisionSystem === 'function') {
                loopState.collision = new CollisionSystem(GAME_CONFIG);
                loopState.collision.init();
            }
            if (typeof InputManager === 'function') {
                loopState.input = new InputManager(GAME_CONFIG);
                loopState.input.init();
            }
        }

        initializeInputDebugPanel();
        updateInputDebugPanel();

        // Generate and cache static battlefield terrain for the active level.
        ensureLevelTerrainCache();

        // Expose clean loop controls and read-only telemetry for inspection and later phases.
        window.tankTrialLoop = {
            start: startGameLoop,
            stop: stopGameLoop,
            getState: () => ({
                isRunning: loopState.isRunning,
                frameCount: loopState.frameCount,
                elapsedTime: loopState.elapsedTime,
                deltaTime: loopState.deltaTime,
                fps: loopState.fps,
                canvasWidth: loopState.canvas.width,
                canvasHeight: loopState.canvas.height,
                terrainCached: Boolean(loopState.terrainCache),
                terrainTheme: loopState.cachedTerrainTheme,
                gameState: loopState.game ? loopState.game.state : 'PLAYING',
                level: loopState.game ? loopState.game.levels.currentLevel : 1,
                levelTimer: loopState.game ? Number(loopState.game.levelTimer.toFixed(2)) : 0,
                checkpointProgress: loopState.game ? loopState.game.checkpoints.getProgress() : null,
                respawnCount: loopState.game ? loopState.game.respawnCount : 0,
                lastRespawnPoint: loopState.game ? loopState.game.lastRespawnPoint : null,
                statusMessage: loopState.game && loopState.game.checkpoints.statusTimer > 0
                    ? loopState.game.checkpoints.statusMessage
                    : '',
                finishZone: loopState.game ? loopState.game.checkpoints.finishZone : null,
                finishCrossed: loopState.game ? loopState.game.checkpoints.finishCrossed : false,
                obstacleCount: loopState.collision && typeof loopState.collision.getObstacles === 'function'
                    ? loopState.collision.getObstacles().length
                    : 0,
                dangerousCount: loopState.game ? loopState.game.hazards.dangerousObstacles.length : 0,
                movingObstacles: loopState.game
                    ? loopState.game.hazards.movingObstacles.map((m) => ({
                        id: m.id,
                        x: Number((m.cx ?? m.x).toFixed(2)),
                        y: Number((m.cy ?? m.y).toFixed(2)),
                        direction: m.direction,
                        lethal: Boolean(m.lethal)
                    }))
                    : [],
                enemies: loopState.game
                    ? loopState.game.enemies.map((e) => ({
                        id: e.id,
                        x: Number(e.x.toFixed(2)),
                        y: Number(e.y.toFixed(2)),
                        angle: Number(e.angle.toFixed(3)),
                        aiState: e.aiState,
                        hasLineOfSight: e.hasLineOfSight,
                        attackCooldown: Number((e.attackCooldown || 0).toFixed(2))
                    }))
                    : [],
                inputState: loopState.input ? loopState.input.getControlState() : null,
                tankState: loopState.tank ? {
                    x: loopState.tank.x,
                    y: loopState.tank.y,
                    width: loopState.tank.width,
                    height: loopState.tank.height,
                    angle: loopState.tank.angle,
                    turretAngle: loopState.tank.turretAngle,
                    velocity: loopState.tank.velocity,
                    angularVelocity: loopState.tank.angularVelocity,
                    health: loopState.tank.health,
                    maxHealth: loopState.tank.maxHealth,
                    damageFlashTimer: Number((loopState.tank.damageFlashTimer || 0).toFixed(2)),
                    respawnEffectTimer: Number((loopState.tank.respawnEffectTimer || 0).toFixed(2))
                } : null,
                terrainCounts: loopState.terrainData ? {
                    grassPatches: loopState.terrainData.grassPatches.length,
                    dirtPatches: loopState.terrainData.dirtPatches.length,
                    grassTufts: loopState.terrainData.grassTufts.length,
                    stones: loopState.terrainData.stones.length,
                    roadSpeckles: loopState.terrainData.roadSpeckles.length,
                    bushes: loopState.terrainData.bushes.length,
                    rockClusters: loopState.terrainData.rockClusters.length
                } : null
            })
        };

        // Render initial frame immediately and begin continuous animation loop.
        render(loopState.ctx);
        startGameLoop();
    }

    if (document.readyState === 'loading') {
        window.addEventListener('DOMContentLoaded', bootstrap);
    } else {
        bootstrap();
    }
})();
