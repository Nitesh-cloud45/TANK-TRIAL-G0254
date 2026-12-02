/**
 * TANK TRIAL (G0254)
 * Phase 10 & 11: Mission Failed and Mission Completed UI overlays and controls.
 */

(function (globalScope) {
    'use strict';

    /**
     * Formats elapsed seconds as MM:SS.d for completion feedback.
     * @param {number} seconds
     * @returns {string}
     */
    function formatPreciseTime(seconds) {
        const clamped = Math.max(0, seconds || 0);
        const mins = Math.floor(clamped / 60);
        const rem = clamped - mins * 60;
        const wholeSecs = Math.floor(rem);
        const tenths = Math.floor((rem - wholeSecs) * 10);
        return `${String(mins).padStart(2, '0')}:${String(wholeSecs).padStart(2, '0')}.${tenths}`;
    }

    /**
     * Manages DOM overlays for MISSION FAILED and MISSION COMPLETED screens.
     */
    class UIController {
        /**
         * @param {object} [config]
         */
        constructor(config = GAME_CONFIG) {
            this.config = config;
            this.initialized = false;

            this.failedOverlay = null;
            this.failedReasonEl = null;
            this.failedMetaEl = null;
            this.retryBtn = null;

            this.completedOverlay = null;
            this.completedTimeEl = null;
            this.completedMetaEl = null;
            this.nextLevelBtn = null;
            this.retryCompletedBtn = null;

            this.onRetryCallback = null;
            this.onNextLevelCallback = null;

            this.boundHandleRetryClick = this.handleRetryClick.bind(this);
            this.boundHandleNextLevelClick = this.handleNextLevelClick.bind(this);
        }

        /**
         * Caches DOM references and binds UI button listeners once.
         */
        init() {
            if (this.initialized) {
                return;
            }

            this.failedOverlay = document.getElementById('missionFailedOverlay');
            this.failedReasonEl = document.getElementById('missionFailedReason');
            this.failedMetaEl = document.getElementById('missionFailedMeta');
            this.retryBtn = document.getElementById('retryLevelBtn');

            this.completedOverlay = document.getElementById('missionCompletedOverlay');
            this.completedTimeEl = document.getElementById('missionCompletedTime');
            this.completedMetaEl = document.getElementById('missionCompletedMeta');
            this.nextLevelBtn = document.getElementById('nextLevelBtn');
            this.retryCompletedBtn = document.getElementById('retryCompletedBtn');

            if (this.retryBtn) {
                this.retryBtn.addEventListener('click', this.boundHandleRetryClick);
            }
            if (this.retryCompletedBtn) {
                this.retryCompletedBtn.addEventListener('click', this.boundHandleRetryClick);
            }
            if (this.nextLevelBtn) {
                this.nextLevelBtn.addEventListener('click', this.boundHandleNextLevelClick);
            }

            this.hideAllOverlays();
            this.initialized = true;
        }

        /**
         * Registers the callback invoked when clicking RETRY LEVEL.
         * @param {function(): void} callback
         */
        setRetryHandler(callback) {
            this.onRetryCallback = typeof callback === 'function' ? callback : null;
        }

        /**
         * Registers the callback invoked when clicking NEXT LEVEL.
         * @param {function(): void} callback
         */
        setNextLevelHandler(callback) {
            this.onNextLevelCallback = typeof callback === 'function' ? callback : null;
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
         * Handles next level button click.
         */
        handleNextLevelClick() {
            if (this.onNextLevelCallback) {
                this.onNextLevelCallback();
            }
        }

        /**
         * Displays the MISSION FAILED overlay with failure context.
         * @param {{ level: number, reason: string, elapsedTime: number }} details
         */
        showMissionFailed(details = {}) {
            this.hideMissionCompleted();
            if (!this.failedOverlay) {
                return;
            }

            const totalSecs = Math.max(0, Math.floor(details.elapsedTime || 0));
            const mins = String(Math.floor(totalSecs / 60)).padStart(2, '0');
            const secs = String(totalSecs % 60).padStart(2, '0');

            if (this.failedReasonEl) {
                this.failedReasonEl.textContent = details.reason || 'Tank destroyed by battlefield hazard.';
            }
            if (this.failedMetaEl) {
                this.failedMetaEl.textContent = `SECTOR 0${details.level || 1} | SURVIVED ${mins}:${secs}`;
            }

            this.failedOverlay.hidden = false;
            if (this.retryBtn && typeof this.retryBtn.focus === 'function') {
                this.retryBtn.focus();
            }
        }

        /**
         * Hides the MISSION FAILED overlay.
         */
        hideMissionFailed() {
            if (this.failedOverlay) {
                this.failedOverlay.hidden = true;
            }
        }

        /**
         * Displays the MISSION COMPLETED overlay with completion time and next-level option.
         * @param {{ level: number, totalLevels: number, completionTime: number, hasNextLevel: boolean }} details
         */
        showMissionCompleted(details = {}) {
            this.hideMissionFailed();
            if (!this.completedOverlay) {
                return;
            }

            const levelNum = details.level || 1;
            const totalLevels = details.totalLevels || 5;
            const hasNext = Boolean(details.hasNextLevel);

            if (this.completedTimeEl) {
                this.completedTimeEl.textContent = `Completion Time: ${formatPreciseTime(details.completionTime)}`;
            }
            if (this.completedMetaEl) {
                this.completedMetaEl.textContent = hasNext
                    ? `SECTOR 0${levelNum} OF 0${totalLevels} CLEARED`
                    : `ALL ${totalLevels} SECTORS COMPLETED`;
            }
            if (this.nextLevelBtn) {
                this.nextLevelBtn.hidden = !hasNext;
            }

            this.completedOverlay.hidden = false;
            const focusTarget = hasNext && this.nextLevelBtn ? this.nextLevelBtn : this.retryCompletedBtn;
            if (focusTarget && typeof focusTarget.focus === 'function') {
                focusTarget.focus();
            }
        }

        /**
         * Hides the MISSION COMPLETED overlay.
         */
        hideMissionCompleted() {
            if (this.completedOverlay) {
                this.completedOverlay.hidden = true;
            }
        }

        /**
         * Hides all mission overlays.
         */
        hideAllOverlays() {
            this.hideMissionFailed();
            this.hideMissionCompleted();
        }
    }

    globalScope.UIController = UIController;
})(window);
