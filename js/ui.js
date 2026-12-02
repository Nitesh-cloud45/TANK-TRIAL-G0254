/**
 * TANK TRIAL (G0254)
 * Menu, settings, save progress, pause, and mission overlay controller.
 */
(function (globalScope) {
    'use strict';

    const SAVE_KEY = 'tankTrialG0254ProgressV1';

    function formatPreciseTime(seconds) {
        const clamped = Math.max(0, seconds || 0);
        const mins = Math.floor(clamped / 60);
        const rem = clamped - mins * 60;
        const secs = String(Math.floor(rem)).padStart(2, '0');
        const tenths = Math.floor((rem - Math.floor(rem)) * 10);
        return `${String(mins).padStart(2, '0')}:${secs}.${tenths}`;
    }

    class UIController {
        constructor(config = GAME_CONFIG) {
            this.config = config;
            this.initialized = false;
            this.progress = this.loadProgress();
            this.onNewGame = null;
            this.onContinue = null;
            this.onLoadLevel = null;
            this.onRetry = null;
            this.onNextLevel = null;
            this.onResume = null;
            this.onRestart = null;
            this.onMainMenu = null;
            this.onSettingsChange = null;
            this.settingsFromPause = false;
        }

        init() {
            if (this.initialized) return;
            this.cacheElements();
            this.bindButtons();
            this.renderLevelSelect();
            this.syncSettings();
            this.initialized = true;
        }

        cacheElements() {
            const ids = [
                'mainMenuOverlay', 'levelSelectOverlay', 'settingsOverlay', 'pauseOverlay', 'creditsOverlay',
                'newGameBtn', 'continueBtn', 'levelSelectBtn', 'settingsBtn', 'creditsBtn',
                'levelSelectGrid', 'levelSelectBackBtn', 'masterVolumeInput', 'effectsVolumeInput', 'musicVolumeInput',
                'muteToggle', 'settingsBackBtn', 'resetProgressBtn', 'resumeBtn', 'restartLevelBtn',
                'pauseSettingsBtn', 'mainMenuBtn', 'creditsBackBtn', 'missionFailedOverlay',
                'missionFailedReason', 'missionFailedMeta', 'retryLevelBtn', 'missionCompletedOverlay',
                'missionCompletedTime', 'missionCompletedMeta', 'nextLevelBtn', 'retryCompletedBtn'
            ];
            ids.forEach((id) => { this[id] = document.getElementById(id); });
        }

        bindButtons() {
            this.newGameBtn?.addEventListener('click', () => this.handleAction(this.onNewGame));
            this.continueBtn?.addEventListener('click', () => this.handleAction(this.onContinue));
            this.levelSelectBtn?.addEventListener('click', () => this.showLevelSelect());
            this.settingsBtn?.addEventListener('click', () => this.showSettings());
            this.creditsBtn?.addEventListener('click', () => this.showOverlay('creditsOverlay'));
            this.levelSelectBackBtn?.addEventListener('click', () => this.showOverlay('mainMenuOverlay'));
            this.creditsBackBtn?.addEventListener('click', () => this.showOverlay('mainMenuOverlay'));
            this.settingsBackBtn?.addEventListener('click', () => {
                if (this.settingsFromPause) {
                    this.settingsFromPause = false;
                    this.showOverlay('pauseOverlay');
                } else {
                    this.showOverlay('mainMenuOverlay');
                }
            });
            this.resumeBtn?.addEventListener('click', () => this.handleAction(this.onResume));
            this.restartLevelBtn?.addEventListener('click', () => this.handleAction(this.onRestart));
            this.mainMenuBtn?.addEventListener('click', () => this.handleAction(this.onMainMenu));
            this.pauseSettingsBtn?.addEventListener('click', () => this.showSettings(true));
            this.retryLevelBtn?.addEventListener('click', () => this.handleAction(this.onRetry));
            this.retryCompletedBtn?.addEventListener('click', () => this.handleAction(this.onRetry));
            this.nextLevelBtn?.addEventListener('click', () => this.handleAction(this.onNextLevel));
            this.resetProgressBtn?.addEventListener('click', () => this.resetProgress());

            this.masterVolumeInput?.addEventListener('input', () => this.saveSettingsFromControls());
            this.effectsVolumeInput?.addEventListener('input', () => this.saveSettingsFromControls());
            this.musicVolumeInput?.addEventListener('input', () => this.saveSettingsFromControls());
            this.muteToggle?.addEventListener('change', () => this.saveSettingsFromControls());
        }

        handleAction(callback) {
            if (typeof callback === 'function') callback();
        }

        setHandlers(handlers = {}) {
            this.onNewGame = handlers.newGame || null;
            this.onContinue = handlers.continue || null;
            this.onLoadLevel = handlers.loadLevel || null;
            this.onRetry = handlers.retry || null;
            this.onNextLevel = handlers.nextLevel || null;
            this.onResume = handlers.resume || null;
            this.onRestart = handlers.restart || null;
            this.onMainMenu = handlers.mainMenu || null;
            this.onSettingsChange = handlers.settingsChange || null;
        }

        loadProgress() {
            const defaults = { unlockedLevel: 1, completedLevels: [], bestTimes: {}, settings: { ...GAME_CONFIG.DEFAULT_SETTINGS } };
            try {
                const parsed = JSON.parse(localStorage.getItem(SAVE_KEY));
                if (!parsed || typeof parsed !== 'object') return defaults;
                const unlocked = Number.isInteger(parsed.unlockedLevel) ? Math.max(1, Math.min(5, parsed.unlockedLevel)) : 1;
                const completed = Array.isArray(parsed.completedLevels)
                    ? parsed.completedLevels.filter((n) => Number.isInteger(n) && n >= 1 && n <= 5)
                    : [];
                const bestTimes = parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {};
                const settings = parsed.settings && typeof parsed.settings === 'object'
                    ? { ...defaults.settings, ...parsed.settings }
                    : defaults.settings;
                return { unlockedLevel: unlocked, completedLevels: [...new Set(completed)], bestTimes, settings };
            } catch (error) {
                return defaults;
            }
        }

        saveProgress() {
            try {
                localStorage.setItem(SAVE_KEY, JSON.stringify(this.progress));
            } catch (error) {
                // Save failures must not interrupt gameplay.
            }
        }

        resetProgress() {
            if (!window.confirm('Reset all campaign progress and settings?')) return;
            this.progress = { unlockedLevel: 1, completedLevels: [], bestTimes: {}, settings: { ...GAME_CONFIG.DEFAULT_SETTINGS } };
            this.saveProgress();
            this.syncSettings();
            this.renderLevelSelect();
        }

        syncSettings() {
            const s = this.progress.settings || {};
            if (this.masterVolumeInput) this.masterVolumeInput.value = String(Math.round((s.masterVolume ?? 0.8) * 100));
            if (this.effectsVolumeInput) this.effectsVolumeInput.value = String(Math.round((s.effectsVolume ?? 0.9) * 100));
            if (this.musicVolumeInput) this.musicVolumeInput.value = String(Math.round((s.musicVolume ?? 0.28) * 100));
            if (this.muteToggle) this.muteToggle.checked = Boolean(s.muted);
        }

        saveSettingsFromControls() {
            this.progress.settings.masterVolume = (Number(this.masterVolumeInput?.value) || 0) / 100;
            this.progress.settings.effectsVolume = (Number(this.effectsVolumeInput?.value) || 0) / 100;
            this.progress.settings.musicVolume = (Number(this.musicVolumeInput?.value) || 0) / 100;
            this.progress.settings.muted = Boolean(this.muteToggle?.checked);
            this.saveProgress();
            if (typeof this.onSettingsChange === 'function') this.onSettingsChange(this.progress.settings);
        }

        showOverlay(id) {
            ['mainMenuOverlay', 'levelSelectOverlay', 'settingsOverlay', 'pauseOverlay', 'creditsOverlay'].forEach((overlayId) => {
                if (this[overlayId]) this[overlayId].hidden = overlayId !== id;
            });
            this.hideMissionFailed();
            this.hideMissionCompleted();
        }

        showMainMenu() {
            this.showOverlay('mainMenuOverlay');
        }

        showLevelSelect() {
            this.renderLevelSelect();
            this.showOverlay('levelSelectOverlay');
        }

        showSettings(fromPause = false) {
            this.settingsFromPause = Boolean(fromPause);
            this.syncSettings();
            this.showOverlay('settingsOverlay');
        }

        showPause() {
            this.showOverlay('pauseOverlay');
        }

        hideAllMenus() {
            ['mainMenuOverlay', 'levelSelectOverlay', 'settingsOverlay', 'pauseOverlay', 'creditsOverlay'].forEach((id) => {
                if (this[id]) this[id].hidden = true;
            });
        }

        hideAllOverlays() {
            this.hideAllMenus();
            this.hideMissionFailed();
            this.hideMissionCompleted();
        }

        renderLevelSelect() {
            if (!this.levelSelectGrid) return;
            this.levelSelectGrid.innerHTML = '';
            const levels = GAME_CONFIG.LEVELS || [];
            levels.forEach((level) => {
                const number = level.levelNumber;
                const unlocked = number <= this.progress.unlockedLevel;
                const completed = this.progress.completedLevels.includes(number);
                const button = document.createElement('button');
                button.type = 'button';
                button.className = `level-card${completed ? ' completed' : ''}`;
                button.disabled = !unlocked;
                button.innerHTML = `<span class="level-card-number">0${number}</span><span class="level-card-name">${level.displayName || level.name}</span><span class="level-card-difficulty">${level.difficulty || 'Standard'}</span><span class="level-card-state">${completed ? 'COMPLETED' : unlocked ? 'AVAILABLE' : 'LOCKED'}</span>`;
                button.addEventListener('click', () => {
                    if (unlocked && typeof this.onLoadLevel === 'function') this.onLoadLevel(number);
                });
                this.levelSelectGrid.appendChild(button);
            });
        }

        recordLevelCompletion(levelNumber, completionTime) {
            levelNumber = Math.max(1, Math.min(5, levelNumber));
            if (!this.progress.completedLevels.includes(levelNumber)) this.progress.completedLevels.push(levelNumber);
            this.progress.unlockedLevel = Math.max(this.progress.unlockedLevel, Math.min(5, levelNumber + 1));
            const key = String(levelNumber);
            const old = Number(this.progress.bestTimes[key]);
            if (!Number.isFinite(old) || completionTime < old) this.progress.bestTimes[key] = completionTime;
            this.saveProgress();
            this.renderLevelSelect();
        }

        showMissionFailed(details = {}) {
            this.hideAllOverlays();
            if (!this.missionFailedOverlay) return;
            if (this.missionFailedReason) this.missionFailedReason.textContent = details.reason || 'Tank destroyed.';
            if (this.missionFailedMeta) this.missionFailedMeta.textContent = `SECTOR 0${details.level || 1} | SURVIVED ${formatPreciseTime(details.elapsedTime || 0)}`;
            this.missionFailedOverlay.hidden = false;
            this.retryLevelBtn?.focus();
        }

        hideMissionFailed() {
            if (this.missionFailedOverlay) this.missionFailedOverlay.hidden = true;
        }

        showMissionCompleted(details = {}) {
            this.hideAllOverlays();
            if (!this.missionCompletedOverlay) return;
            if (this.missionCompletedTime) this.missionCompletedTime.textContent = `Completion Time: ${formatPreciseTime(details.completionTime)}`;
            if (this.missionCompletedMeta) {
                this.missionCompletedMeta.textContent = details.hasNextLevel
                    ? `SECTOR 0${details.level || 1} CLEARED`
                    : 'ALL FIVE SECTORS COMPLETED';
            }
            if (this.nextLevelBtn) this.nextLevelBtn.hidden = !details.hasNextLevel;
            this.missionCompletedOverlay.hidden = false;
            (details.hasNextLevel ? this.nextLevelBtn : this.retryCompletedBtn)?.focus();
        }

        hideMissionCompleted() {
            if (this.missionCompletedOverlay) this.missionCompletedOverlay.hidden = true;
        }

        setRetryHandler(callback) { this.onRetry = callback; }
        setNextLevelHandler(callback) { this.onNextLevel = callback; }
    }

    globalScope.UIController = UIController;
})(window);
