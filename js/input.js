/**
 * TANK TRIAL (G0254)
 * Phase 5: Modular keyboard input detection and state management.
 */

(function (globalScope) {
    'use strict';

    /**
     * Normalizes common key names (e.g. 'w', 'W', ' ', 'ArrowUp') to KeyboardEvent.code.
     * @param {string} keyOrCode
     * @returns {string}
     */
    function normalizeKeyCode(keyOrCode) {
        if (typeof keyOrCode !== 'string') {
            return '';
        }

        const trimmed = keyOrCode.trim();
        if (trimmed.length === 1 && /[a-zA-Z]/.test(trimmed)) {
            return `Key${trimmed.toUpperCase()}`;
        }

        if (keyOrCode === ' ' || trimmed.toLowerCase() === 'spacebar') {
            return 'Space';
        }

        return trimmed;
    }

    /**
     * Manages keyboard state cleanly without duplicate listeners or stuck keys.
     */
    class InputManager {
        /**
         * @param {object} config - Global GAME_CONFIG object.
         */
        constructor(config = GAME_CONFIG) {
            const inputCfg = (config && config.INPUT) || {};
            this.controls = inputCfg.CONTROLS || {
                FORWARD: ['KeyW', 'ArrowUp'],
                BACKWARD: ['KeyS', 'ArrowDown'],
                TURN_LEFT: ['KeyA', 'ArrowLeft'],
                TURN_RIGHT: ['KeyD', 'ArrowRight'],
                ACTION: ['Space']
            };
            this.preventDefaultCodes = new Set(
                inputCfg.PREVENT_DEFAULT_CODES || ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']
            );

            this.pressedKeys = new Set();
            this.initialized = false;

            // Bind handlers once so duplicate listeners cannot accumulate and destroy() works cleanly.
            this.boundKeyDown = this.handleKeyDown.bind(this);
            this.boundKeyUp = this.handleKeyUp.bind(this);
            this.boundBlur = this.handleWindowBlur.bind(this);
            this.boundVisibilityChange = this.handleVisibilityChange.bind(this);
        }

        /**
         * Registers keyboard and focus-loss listeners once.
         */
        init() {
            if (this.initialized) {
                return;
            }

            window.addEventListener('keydown', this.boundKeyDown);
            window.addEventListener('keyup', this.boundKeyUp);
            window.addEventListener('blur', this.boundBlur);
            document.addEventListener('visibilitychange', this.boundVisibilityChange);

            this.initialized = true;
        }

        /**
         * Removes all registered event listeners and clears key state.
         */
        destroy() {
            if (!this.initialized) {
                return;
            }

            window.removeEventListener('keydown', this.boundKeyDown);
            window.removeEventListener('keyup', this.boundKeyUp);
            window.removeEventListener('blur', this.boundBlur);
            document.removeEventListener('visibilitychange', this.boundVisibilityChange);

            this.clearKeys();
            this.initialized = false;
        }

        /**
         * Resolves a stable KeyboardEvent.code from a keyboard event.
         * @param {KeyboardEvent} event
         * @returns {string}
         */
        resolveEventCode(event) {
            if (event.code) {
                return event.code;
            }
            return normalizeKeyCode(event.key);
        }

        /**
         * Determines whether browser default scrolling should be prevented for an event.
         * @param {KeyboardEvent} event
         * @param {string} code
         * @returns {boolean}
         */
        shouldPreventDefault(event, code) {
            if (event.ctrlKey || event.metaKey || event.altKey) {
                return false;
            }

            const target = event.target;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
                return false;
            }

            return this.preventDefaultCodes.has(code);
        }

        /**
         * Handles keydown events, preventing scroll on control keys and ignoring key repeats safely.
         * @param {KeyboardEvent} event
         */
        handleKeyDown(event) {
            const code = this.resolveEventCode(event);
            if (!code) {
                return;
            }

            if (this.shouldPreventDefault(event, code)) {
                event.preventDefault();
            }

            if (event.repeat) {
                return;
            }

            this.pressedKeys.add(code);
        }

        /**
         * Handles keyup events and updates released key state.
         * @param {KeyboardEvent} event
         */
        handleKeyUp(event) {
            const code = this.resolveEventCode(event);
            if (!code) {
                return;
            }

            this.pressedKeys.delete(code);
        }

        /**
         * Clears all pressed keys when the browser window loses focus.
         */
        handleWindowBlur() {
            this.clearKeys();
        }

        /**
         * Clears all pressed keys when switching away from the active browser tab.
         */
        handleVisibilityChange() {
            if (document.hidden) {
                this.clearKeys();
            }
        }

        /**
         * Resets all tracked pressed keys.
         */
        clearKeys() {
            this.pressedKeys.clear();
        }

        /**
         * Returns true if the given key or KeyboardEvent.code is currently held down.
         * @param {string} keyOrCode
         * @returns {boolean}
         */
        isKeyPressed(keyOrCode) {
            const code = normalizeKeyCode(keyOrCode);
            return this.pressedKeys.has(code);
        }

        /**
         * Returns true if any key mapped to the named gameplay action is currently held.
         * @param {'FORWARD'|'BACKWARD'|'TURN_LEFT'|'TURN_RIGHT'|'ACTION'} actionName
         * @returns {boolean}
         */
        isActionActive(actionName) {
            const bindings = this.controls[actionName];
            if (!Array.isArray(bindings)) {
                return false;
            }
            return bindings.some((code) => this.pressedKeys.has(code));
        }

        /**
         * Returns a snapshot of current control actions and active keys for game systems and diagnostics.
         * @returns {object}
         */
        getControlState() {
            return {
                forward: this.isActionActive('FORWARD'),
                backward: this.isActionActive('BACKWARD'),
                turnLeft: this.isActionActive('TURN_LEFT'),
                turnRight: this.isActionActive('TURN_RIGHT'),
                action: this.isActionActive('ACTION'),
                keys: {
                    w: this.isKeyPressed('KeyW'),
                    a: this.isKeyPressed('KeyA'),
                    s: this.isKeyPressed('KeyS'),
                    d: this.isKeyPressed('KeyD'),
                    arrowUp: this.isKeyPressed('ArrowUp'),
                    arrowLeft: this.isKeyPressed('ArrowLeft'),
                    arrowDown: this.isKeyPressed('ArrowDown'),
                    arrowRight: this.isKeyPressed('ArrowRight'),
                    space: this.isKeyPressed('Space')
                },
                pressedKeys: Array.from(this.pressedKeys)
            };
        }
    }

    globalScope.InputManager = InputManager;
})(window);
