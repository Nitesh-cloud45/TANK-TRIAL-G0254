/**
 * TANK TRIAL (G0254)
 * Phase 2: HTML5 Canvas initialization and core requestAnimationFrame game loop.
 */

(function () {
    'use strict';

    /**
     * Application runtime state for the core loop.
     */
    const loopState = {
        canvas: null,
        ctx: null,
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
     * Updates core loop timing, telemetry, and future non-gameplay simulation hooks.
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

        // Future phases will invoke tank, input, hazards, checkpoints, and collision updates here.
    }

    /**
     * Draws the dark military tactical grid onto the battlefield canvas.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} width
     * @param {number} height
     * @param {object} colors
     * @param {number} cellSize
     */
    function drawBattlefieldGrid(ctx, width, height, colors, cellSize) {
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

    /**
     * Draws corner tactical brackets and battlefield zone markers as a clean placeholder.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} width
     * @param {number} height
     * @param {object} colors
     */
    function drawBattlefieldFrame(ctx, width, height, colors) {
        const margin = 18;
        const bracketLen = 22;

        ctx.save();

        // Outer tactical perimeter
        ctx.strokeStyle = colors.border;
        ctx.lineWidth = 2;
        ctx.strokeRect(margin, margin, width - margin * 2, height - margin * 2);

        // Inner armored zone placeholder
        const zoneWidth = 520;
        const zoneHeight = 220;
        const zoneX = (width - zoneWidth) / 2;
        const zoneY = (height - zoneHeight) / 2;

        ctx.fillStyle = colors.sectorTint;
        ctx.fillRect(zoneX, zoneY, zoneWidth, zoneHeight);

        ctx.strokeStyle = 'rgba(212, 167, 44, 0.25)';
        ctx.lineWidth = 1;
        ctx.strokeRect(zoneX, zoneY, zoneWidth, zoneHeight);

        // Amber corner brackets around the center sector
        ctx.strokeStyle = colors.accent;
        ctx.lineWidth = 2;
        const corners = [
            [zoneX, zoneY, 1, 1],
            [zoneX + zoneWidth, zoneY, -1, 1],
            [zoneX, zoneY + zoneHeight, 1, -1],
            [zoneX + zoneWidth, zoneY + zoneHeight, -1, -1]
        ];

        for (const [cx, cy, dx, dy] of corners) {
            ctx.beginPath();
            ctx.moveTo(cx, cy + dy * bracketLen);
            ctx.lineTo(cx, cy);
            ctx.lineTo(cx + dx * bracketLen, cy);
            ctx.stroke();
        }

        ctx.restore();
    }

    /**
     * Renders the current battlefield frame cleanly without flicker.
     * @param {CanvasRenderingContext2D} ctx
     */
    function render(ctx) {
        const {
            CANVAS_WIDTH,
            CANVAS_HEIGHT,
            BACKGROUND_COLORS,
            GAME_TITLE,
            GAME_ID,
            TOTAL_LEVELS,
            PHASE_LABEL,
            LOOP
        } = GAME_CONFIG;

        // Clear the previous frame before painting the current frame.
        ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // Military battlefield background
        const bgGradient = ctx.createRadialGradient(
            CANVAS_WIDTH / 2,
            CANVAS_HEIGHT / 2,
            40,
            CANVAS_WIDTH / 2,
            CANVAS_HEIGHT / 2,
            CANVAS_WIDTH * 0.65
        );
        bgGradient.addColorStop(0, BACKGROUND_COLORS.primary);
        bgGradient.addColorStop(1, BACKGROUND_COLORS.secondary);
        ctx.fillStyle = bgGradient;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        if (GAME_CONFIG.DEFAULT_SETTINGS.showGrid) {
            drawBattlefieldGrid(ctx, CANVAS_WIDTH, CANVAS_HEIGHT, BACKGROUND_COLORS, LOOP.GRID_CELL_SIZE);
        }

        drawBattlefieldFrame(ctx, CANVAS_WIDTH, CANVAS_HEIGHT, BACKGROUND_COLORS);

        // Header and title telemetry inside the canvas
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.fillStyle = BACKGROUND_COLORS.accent;
        ctx.font = 'bold 13px Consolas, monospace';
        ctx.fillText(`${PHASE_LABEL} // ${GAME_ID}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 52);

        ctx.fillStyle = BACKGROUND_COLORS.textPrimary;
        ctx.font = 'bold 42px "Segoe UI", Arial, sans-serif';
        ctx.fillText(GAME_TITLE, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 6);

        ctx.fillStyle = BACKGROUND_COLORS.textMuted;
        ctx.font = '14px Consolas, monospace';
        ctx.fillText(
            `BATTLEFIELD STANDBY | ${CANVAS_WIDTH}x${CANVAS_HEIGHT} | ${TOTAL_LEVELS} SECTORS PLANNED`,
            CANVAS_WIDTH / 2,
            CANVAS_HEIGHT / 2 + 40
        );

        // Subtle live loop heartbeat indicator (proves continuous rendering without distracting)
        const statusText = `LOOP ACTIVE  |  FPS: ${loopState.fps || LOOP.TARGET_FPS}  |  FRAME: ${loopState.frameCount}`;
        ctx.font = '12px Consolas, monospace';
        const statusWidth = ctx.measureText(statusText).width;
        const pulseAlpha = (0.45 + 0.45 * Math.sin(loopState.elapsedTime * 3)).toFixed(3);

        ctx.fillStyle = `rgba(212, 167, 44, ${pulseAlpha})`;
        ctx.beginPath();
        ctx.arc(CANVAS_WIDTH / 2 - statusWidth / 2 - 12, CANVAS_HEIGHT / 2 + 74, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = BACKGROUND_COLORS.textMuted;
        ctx.fillText(statusText, CANVAS_WIDTH / 2 + 6, CANVAS_HEIGHT / 2 + 74);

        ctx.restore();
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
     * Application bootstrap on DOMContentLoaded.
     */
    window.addEventListener('DOMContentLoaded', () => {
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
            window.tankTrialGame = game;
        }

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
                canvasHeight: loopState.canvas.height
            })
        };

        // Render initial frame immediately and begin continuous animation loop.
        render(loopState.ctx);
        startGameLoop();
    });
})();
