/**
 * Lightweight Web Audio manager for interaction-unlocked procedural game sounds.
 * It remains silent if the browser does not provide Web Audio.
 */
(function (globalScope) {
    'use strict';

    class AudioManager {
        constructor() {
            this.context = null;
            this.masterVolume = 0.8;
            this.effectsVolume = 0.9;
            this.muted = false;
            this.unlocked = false;
        }

        init(settings = {}) {
            this.applySettings(settings);
            if (!window.AudioContext && !window.webkitAudioContext) return;
            try {
                this.context = this.context || new (window.AudioContext || window.webkitAudioContext)();
            } catch (error) {
                this.context = null;
            }
        }

        unlock() {
            if (!this.context) this.init();
            if (this.context && this.context.state === 'suspended') this.context.resume();
            this.unlocked = true;
        }

        applySettings(settings = {}) {
            this.masterVolume = Math.max(0, Math.min(1, Number(settings.masterVolume ?? 0.8)));
            this.effectsVolume = Math.max(0, Math.min(1, Number(settings.effectsVolume ?? 0.9)));
            this.muted = Boolean(settings.muted);
        }

        playTone(frequency = 440, duration = 0.08, type = 'square', volume = 0.12, slideTo = null) {
            if (!this.context || this.muted) return;
            if (this.context.state === 'suspended') this.context.resume();
            const now = this.context.currentTime;
            const oscillator = this.context.createOscillator();
            const gain = this.context.createGain();
            oscillator.type = type;
            oscillator.frequency.setValueAtTime(frequency, now);
            if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
            gain.gain.setValueAtTime(Math.max(0.0001, volume * this.masterVolume * this.effectsVolume), now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
            oscillator.connect(gain);
            gain.connect(this.context.destination);
            oscillator.start(now);
            oscillator.stop(now + duration);
        }

        play(name) {
            if (!this.unlocked) this.unlock();
            switch (name) {
                case 'menu': this.playTone(420, 0.05, 'square', 0.08, 520); break;
                case 'engine':
                    this.playTone(72, 0.07, 'triangle', 0.018, 64); break;
                case 'enemyFire': this.playTone(155, 0.11, 'sawtooth', 0.10, 70); break;
                case 'impact': this.playTone(105, 0.16, 'square', 0.12, 48); break;
                case 'damage': this.playTone(220, 0.12, 'triangle', 0.10, 110); break;
                case 'explosion':
                    this.playTone(90, 0.42, 'sawtooth', 0.16, 35); break;
                case 'checkpoint':
                    this.playTone(520, 0.09, 'square', 0.10, 690);
                    window.setTimeout(() => this.playTone(690, 0.12, 'square', 0.09, 820), 90);
                    break;
                case 'complete':
                    [440, 554, 659].forEach((tone, i) => window.setTimeout(() => this.playTone(tone, 0.18, 'square', 0.10), i * 110));
                    break;
                case 'failure':
                    this.playTone(180, 0.38, 'sawtooth', 0.13, 55); break;
                default: break;
            }
        }
    }

    globalScope.AudioManager = AudioManager;
})(window);
