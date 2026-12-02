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
            this.musicVolume = 0.28;
            this.muted = false;
            this.unlocked = false;
            this.musicBuffer = null;
            this.musicSource = null;
            this.musicGain = null;
            this.musicRequested = false;
            this.musicLoadPromise = null;
            this.musicLoadFailed = false;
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
            this.musicVolume = Math.max(0, Math.min(1, Number(settings.musicVolume ?? 0.28)));
            this.muted = Boolean(settings.muted);
            if (this.musicGain && this.context) {
                const volume = this.muted ? 0 : this.masterVolume * this.musicVolume;
                this.musicGain.gain.setTargetAtTime(volume, this.context.currentTime, 0.04);
            }
            if (this.musicRequested && !this.muted && this.musicVolume > 0 && !this.musicSource) {
                this.startMusic();
            }
        }

        async loadMusicBuffer() {
            const response = await fetch('assets/sounds/military-training-drum-roll.wav');
            if (!response.ok) {
                throw new Error(`Background music request failed (${response.status}).`);
            }
            return this.context.decodeAudioData(await response.arrayBuffer());
        }

        playMusicBuffer() {
            if (!this.context || !this.musicBuffer || !this.musicRequested ||
                this.muted || this.musicVolume <= 0 || this.musicSource) return;

            const source = this.context.createBufferSource();
            const gain = this.context.createGain();
            source.buffer = this.musicBuffer;
            source.loop = true;
            gain.gain.setValueAtTime(this.masterVolume * this.musicVolume, this.context.currentTime);
            source.connect(gain);
            gain.connect(this.context.destination);
            this.musicSource = source;
            this.musicGain = gain;
            source.onended = () => {
                if (this.musicSource === source) {
                    this.musicSource = null;
                    this.musicGain = null;
                }
            };
            source.start();
        }

        startMusic() {
            this.musicRequested = true;
            if (!this.context) this.init({
                masterVolume: this.masterVolume,
                effectsVolume: this.effectsVolume,
                musicVolume: this.musicVolume,
                muted: this.muted
            });
            this.unlock();
            if (!this.context || this.muted || this.musicVolume <= 0 || this.musicSource) return;
            if (this.musicBuffer) {
                this.playMusicBuffer();
                return;
            }
            if (this.musicLoadPromise || this.musicLoadFailed) return;

            const loadPromise = this.loadMusicBuffer()
                .then((buffer) => {
                    this.musicBuffer = buffer;
                    this.playMusicBuffer();
                })
                .catch((error) => {
                    this.musicLoadFailed = true;
                    console.warn('Background music is unavailable; gameplay will continue without it.', error);
                })
                .then(() => {
                    if (this.musicLoadPromise === loadPromise) this.musicLoadPromise = null;
                });
            this.musicLoadPromise = loadPromise;
        }

        stopMusic() {
            this.musicRequested = false;
            const source = this.musicSource;
            this.musicSource = null;
            this.musicGain = null;
            if (source) {
                source.onended = null;
                source.stop();
            }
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
                case 'playerFire':
                    this.playTone(310, 0.09, 'sawtooth', 0.08, 115); break;
                case 'enemyHit':
                    this.playTone(260, 0.07, 'triangle', 0.06, 135); break;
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
