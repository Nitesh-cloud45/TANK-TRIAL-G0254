/**
 * TANK TRIAL (G0254)
 * Phase 10: Mission status UI overlay and retry button controller.
 */

(function (globalScope) {
    'use strict';

    /**
     * Manages DOM overlays such as the MISSION FAILED screen and RETRY LEVEL button.
     */
    class UIController {
        /**
         * @param {object} [config]
         */
        constructor(config = GAME_CONFIG) {
            this.config = config;
            this.initialized = false;
            this.overlay = null;
            this.reasonEl = null;
            this.metaEl = null;
            this.retryBtn = null;
            this.onRetryCallback = null;
            this.boundHandleRetryClick = this.handleRetryClick.bind(this);
        }

        /**
         * Caches DOM references and binds UI button listeners once.
         */
        init() {
            if (this.initialized) {
                return;
            }

            this.overlay = document.getElementById('missionFailedOverlay');
            this.reasonEl = document.getElementById('missionFailedReason');
            this.metaEl = document.getElementById('missionFailedMeta');
            this.retryBtn = document.getElementById('retryLevelBtn');

            if (this.retryBtn) {
                this.retryBtn.addEventListener('click', this.boundHandleRetryClick);
            }

            this.hideMissionFailed();
            this.initialized = true;
        }

        /**
         * Registers the callback invoked when the player clicks RETRY LEVEL.
         * @param {function(): void} callback
         */
        setRetryHandler(callback) {
            this.onRetryCallback = typeof callback === 'function' ? callback : null;
        }

        /**
         * Handles retry button click.
         */
        handleRetryClick() {
            if (this.onRetryCallback) {
                this.onRetryCallback();
            }
        }

        /**
         * Displays the MISSION FAILED overlay with failure context.
         * @param {{ level: number, reason: string, elapsedTime: number }} details
         */
        showMissionFailed(details = {}) {
            if (!this.overlay) {
                return;
            }

            const totalSecs = Math.max(0, Math.floor(details.elapsedTime || 0));
            const mins = String(Math.floor(totalSecs / 60)).padStart(2, '0');
            const secs = String(totalSecs % 60).padStart(2, '0');

            if (this.reasonEl) {
                this.reasonEl.textContent = details.reason || 'Tank destroyed by battlefield hazard.';
            }
            if (this.metaEl) {
                this.metaEl.textContent = `SECTOR 0${details.level || 1} | SURVIVED ${mins}:${secs}`;
            }

            this.overlay.hidden = false;
            if (this.retryBtn && typeof this.retryBtn.focus === 'function') {
                this.retryBtn.focus();
            }
        }

        /**
         * Hides the MISSION FAILED overlay.
         */
        hideMissionFailed() {
            if (this.overlay) {
                this.overlay.hidden = true;
            }
        }
    }

    globalScope.UIController = UIController;
})(window);
