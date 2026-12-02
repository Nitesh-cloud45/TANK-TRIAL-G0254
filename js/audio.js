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

        createMusicBuffer() {
            if (this.musicBuffer || !this.context) return this.musicBuffer;
            const sampleRate = this.context.sampleRate;
            const duration = 8;
            const buffer = this.context.createBuffer(1, sampleRate * duration, sampleRate);
            const samples = buffer.getChannelData(0);
            const beatDuration = 0.5;
            const addVoice = (start, length, volume, sampleAt) => {
                const first = Math.floor(start * sampleRate);
                const last = Math.min(samples.length, Math.ceil((start + length) * sampleRate));
                for (let index = first; index < last; index += 1) {
                    const time = index / sampleRate - start;
                    samples[index] += sampleAt(time) * volume;
                }
            };

            const bassNotes = [55, 55, 49, 46];
            for (let beat = 0; beat < 16; beat += 1) {
                const start = beat * beatDuration;
                const bar = Math.floor(beat / 4);
                const position = beat % 4;
                if (position === 0 || position === 2) {
                    addVoice(start, 0.24, 0.48, (time) =>
                        Math.sin(2 * Math.PI * (95 * time - 24 * time * time)) * Math.exp(-time * 18));
                }
                if (position === 1 || position === 3) {
                    addVoice(start, 0.19, 0.18, (time) =>
                        (Math.random() * 2 - 1) * Math.exp(-time * 25) +
                        Math.sin(2 * Math.PI * 185 * time) * Math.exp(-time * 22));
                }
                addVoice(start, 0.10, 0.065, (time) =>
                    (Math.random() * 2 - 1) * Math.exp(-time * 48));
                addVoice(start + beatDuration / 2, 0.07, 0.035, (time) =>
                    (Math.random() * 2 - 1) * Math.exp(-time * 58));

                const frequency = bassNotes[bar];
                addVoice(start, 0.42, 0.11, (time) =>
                    (Math.sin(2 * Math.PI * frequency * time) +
                        0.28 * Math.sin(2 * Math.PI * frequency * 2 * time)) *
                    Math.exp(-time * 3.8));
            }

            this.musicBuffer = buffer;
            return buffer;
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

            const source = this.context.createBufferSource();
            const gain = this.context.createGain();
            source.buffer = this.createMusicBuffer();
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
