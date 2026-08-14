export class AudioManager {
    private audioContext: AudioContext | null = null;
    private masterGain: GainNode | null = null;
    private musicGain: GainNode | null = null;
    private sfxGain: GainNode | null = null;

    // Musique
    private menuMusicBuffer: AudioBuffer | null = null;
    private gameMusicBuffer: AudioBuffer | null = null;
    private menuMusicSource: AudioBufferSourceNode | null = null;
    private gameMusicSource: AudioBufferSourceNode | null = null;
    private menuMusicGain: GainNode | null = null;
    private gameMusicGain: GainNode | null = null;
    private musicFadeTime = 3;

    // Effets sonores (MP3)
    private laneSwitchBuffer: AudioBuffer | null = null;
    private gemCollectBuffer: AudioBuffer | null = null;
    private gameOverBuffer: AudioBuffer | null = null;

    // Fallback synthétique
    private useFallbackMusic = false;
    private fallbackTimer: number | null = null;
    private fallbackStep = 0;

    constructor() {}

    private ensureContext() {
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
            this.masterGain = this.audioContext.createGain();
            this.masterGain.connect(this.audioContext.destination);
            this.masterGain.gain.value = 0.8;

            this.musicGain = this.audioContext.createGain();
            this.musicGain.connect(this.masterGain);
            this.musicGain.gain.value = 0.6;

            this.sfxGain = this.audioContext.createGain();
            this.sfxGain.connect(this.masterGain);
            this.sfxGain.gain.value = 1.0;
        }
        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
    }

    // ================== Chargement ==================

    public async loadMenuMusic(url: string): Promise<void> {
        this.ensureContext();
        if (!this.audioContext) return;
        const response = await fetch(url);
        const arrayBuffer = await response.arrayBuffer();
        this.menuMusicBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
    }

    public async loadGameMusic(url: string): Promise<void> {
        this.ensureContext();
        if (!this.audioContext) return;
        const response = await fetch(url);
        const arrayBuffer = await response.arrayBuffer();
        this.gameMusicBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
    }

    public async loadLaneSwitchSound(url: string): Promise<void> {
        this.ensureContext();
        if (!this.audioContext) return;
        const response = await fetch(url);
        const arrayBuffer = await response.arrayBuffer();
        this.laneSwitchBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
    }

    public async loadGemCollectSound(url: string): Promise<void> {
        this.ensureContext();
        if (!this.audioContext) return;
        const response = await fetch(url);
        const arrayBuffer = await response.arrayBuffer();
        this.gemCollectBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
    }

    public async loadGameOverSound(url: string): Promise<void> {
        this.ensureContext();
        if (!this.audioContext) return;
        const response = await fetch(url);
        const arrayBuffer = await response.arrayBuffer();
        this.gameOverBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
    }

    public async loadAllAudio(
        menuMusicUrl: string,
        gameMusicUrl: string,
        laneSwitchUrl: string,
        gemCollectUrl: string,
        gameOverUrl: string
    ): Promise<void> {
        await Promise.all([
            this.loadMenuMusic(menuMusicUrl),
            this.loadGameMusic(gameMusicUrl),
            this.loadLaneSwitchSound(laneSwitchUrl),
            this.loadGemCollectSound(gemCollectUrl),
            this.loadGameOverSound(gameOverUrl)
        ]);
    }

    // ================== Musique ==================

    public playMenuMusic(): void {
        this.ensureContext();
        if (!this.audioContext || !this.musicGain) return;

        if (this.useFallbackMusic || !this.menuMusicBuffer) {
            this.startFallbackMusic();
            return;
        }

        this.stopGameMusicImmediately();

        if (this.menuMusicSource && this.menuMusicGain) return;

        const source = this.audioContext.createBufferSource();
        source.buffer = this.menuMusicBuffer;
        source.loop = true;

        const gain = this.audioContext.createGain();
        gain.gain.value = 0;
        gain.connect(this.musicGain);
        source.connect(gain);
        source.start();

        gain.gain.linearRampToValueAtTime(1.0, this.audioContext.currentTime + 1);

        this.menuMusicSource = source;
        this.menuMusicGain = gain;
    }

    public stopMenuMusic(fadeTime = 0.5): void {
        if (!this.audioContext || !this.menuMusicSource || !this.menuMusicGain) return;
        const now = this.audioContext.currentTime;
        const source = this.menuMusicSource;
        const gain = this.menuMusicGain;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0, now + fadeTime);
        source.stop(now + fadeTime + 0.05);
        this.menuMusicSource = null;
        this.menuMusicGain = null;
    }

    public playGameMusic(): void {
        this.ensureContext();
        if (!this.audioContext || !this.musicGain) return;

        if (this.useFallbackMusic || !this.gameMusicBuffer) {
            this.startFallbackMusic();
            return;
        }

        this.stopMenuMusic(0.2);

        if (this.gameMusicSource && this.gameMusicGain) return;

        const source = this.audioContext.createBufferSource();
        source.buffer = this.gameMusicBuffer;
        source.loop = true;

        const gain = this.audioContext.createGain();
        gain.gain.value = 0;
        gain.connect(this.musicGain);
        source.connect(gain);
        source.start();

        gain.gain.linearRampToValueAtTime(1.0, this.audioContext.currentTime + 0.5);

        this.gameMusicSource = source;
        this.gameMusicGain = gain;
    }

    public fadeOutGameMusic(duration = 3): void {
        if (!this.audioContext || !this.gameMusicSource || !this.gameMusicGain) return;
        const now = this.audioContext.currentTime;
        const source = this.gameMusicSource;
        const gain = this.gameMusicGain;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0, now + duration);
        source.stop(now + duration + 0.05);
        this.gameMusicSource = null;
        this.gameMusicGain = null;
    }

    public stopGameMusicImmediately(): void {
        if (!this.audioContext || !this.gameMusicSource || !this.gameMusicGain) return;
        this.gameMusicSource.stop();
        this.gameMusicSource = null;
        this.gameMusicGain = null;
    }

    // ================== Effets sonores ==================

    public playLaneSwitch() {
        this.ensureContext();
        if (!this.audioContext || !this.sfxGain) return;

        if (this.laneSwitchBuffer) {
            this.playBuffer(this.laneSwitchBuffer, 0.5);
        } else {
            // Fallback synthétique (ancien code)
            this.playSyntheticLaneSwitch();
        }
    }

    public playGemCollect() {
        this.ensureContext();
        if (!this.audioContext || !this.sfxGain) return;

        if (this.gemCollectBuffer) {
            this.playBuffer(this.gemCollectBuffer, 0.4);
        } else {
            // Fallback synthétique
            this.playSyntheticGemCollect();
        }
    }

    public playCrash() {
        this.ensureContext();
        if (!this.audioContext || !this.sfxGain) return;

        if (this.gameOverBuffer) {
            this.playBuffer(this.gameOverBuffer, 0.7);
        } else {
            // Fallback synthétique (ancien code)
            const ctx = this.audioContext;
            const bufferSize = ctx.sampleRate * 0.5;
            const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
            }
            const source = ctx.createBufferSource();
            source.buffer = buffer;
            const gain = ctx.createGain();
            gain.gain.setValueAtTime(0.5, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
            source.connect(gain);
            gain.connect(this.sfxGain);
            source.start();
        }
    }

    // ================== Méthodes privées ==================

    private playBuffer(buffer: AudioBuffer, volume: number) {
        if (!this.audioContext || !this.sfxGain) return;
        const source = this.audioContext.createBufferSource();
        source.buffer = buffer;
        const gain = this.audioContext.createGain();
        gain.gain.value = volume;
        gain.connect(this.sfxGain);
        source.connect(gain);
        source.start();
    }

    private playSyntheticLaneSwitch() {
        if (!this.audioContext || !this.sfxGain) return;
        const ctx = this.audioContext;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(300, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start();
        osc.stop(ctx.currentTime + 0.2);
    }

    private playSyntheticGemCollect() {
        if (!this.audioContext || !this.sfxGain) return;
        const ctx = this.audioContext;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1200, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.4, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
    }

    private startFallbackMusic() {
        this.ensureContext();
        if (!this.audioContext || this.fallbackTimer !== null) return;
        this.fallbackStep = 0;
        this.fallbackTimer = window.setInterval(() => {
            this.playFallbackStep();
        }, 200);
    }

    private playFallbackStep() {
        if (!this.audioContext || !this.musicGain) return;
        const ctx = this.audioContext;
        const notes = [261.63, 329.63, 392.00, 523.25];
        const freq = notes[this.fallbackStep % notes.length];
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start();
        osc.stop(ctx.currentTime + 0.2);
        this.fallbackStep++;
    }

    public enableFallbackMusic() {
        this.useFallbackMusic = true;
    }
}
