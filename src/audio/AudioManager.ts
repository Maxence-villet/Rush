export class AudioManager {
    private audioContext: AudioContext | null = null;
    private masterGain: GainNode | null = null;
    private musicGain: GainNode | null = null; // gain général de la musique
    private sfxGain: GainNode | null = null;   // gain pour les effets sonores

    // Musique
    private menuMusicBuffer: AudioBuffer | null = null;
    private gameMusicBuffer: AudioBuffer | null = null;
    private menuMusicSource: AudioBufferSourceNode | null = null;
    private gameMusicSource: AudioBufferSourceNode | null = null;
    private menuMusicGain: GainNode | null = null;
    private gameMusicGain: GainNode | null = null;
    private musicFadeTime = 3; // secondes

    private sfxTimer: number | null = null;
    private sfxStep = 0;

    constructor() {
        // La création de l'AudioContext se fera lors de la première interaction utilisateur
    }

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

    // ================== Chargement des musiques ==================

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

    public async loadAllMusic(menuUrl: string, gameUrl: string): Promise<void> {
        await Promise.all([
            this.loadMenuMusic(menuUrl),
            this.loadGameMusic(gameUrl)
        ]);
    }

    // ================== Lecture de la musique ==================

    public playMenuMusic(): void {
        this.ensureContext();
        if (!this.audioContext || !this.menuMusicBuffer || !this.musicGain) return;

        // Arrêter la musique du jeu si elle joue
        this.stopGameMusicImmediately();

        // Si la musique du menu est déjà en cours, ne rien faire
        if (this.menuMusicSource && this.menuMusicGain) return;

        const source = this.audioContext.createBufferSource();
        source.buffer = this.menuMusicBuffer;
        source.loop = true;

        const gain = this.audioContext.createGain();
        gain.gain.value = 0;
        gain.connect(this.musicGain);
        source.connect(gain);
        source.start();

        // Fondu d'entrée (1 seconde)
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
        if (!this.audioContext || !this.gameMusicBuffer || !this.musicGain) return;

        // Arrêter la musique du menu si elle joue
        this.stopMenuMusic(0.2);

        // Si la musique du jeu est déjà en cours, ne rien faire
        if (this.gameMusicSource && this.gameMusicGain) return;

        const source = this.audioContext.createBufferSource();
        source.buffer = this.gameMusicBuffer;
        source.loop = true;

        const gain = this.audioContext.createGain();
        gain.gain.value = 0;
        gain.connect(this.musicGain);
        source.connect(gain);
        source.start();

        // Fondu d'entrée rapide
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
        const source = this.gameMusicSource;
        source.stop();
        this.gameMusicSource = null;
        this.gameMusicGain = null;
    }

    // ================== Effets sonores (inchangés) ==================

    public playLaneSwitch() {
        this.ensureContext();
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

    public playGemCollect() {
        this.ensureContext();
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

    public playCrash() {
        this.ensureContext();
        if (!this.audioContext || !this.sfxGain) return;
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
