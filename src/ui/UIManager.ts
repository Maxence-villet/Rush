export class UIManager {
    private scoreEl: HTMLElement;
    private highScoreEl: HTMLElement;
    private gemCountEl: HTMLElement;
    private mainMenuEl: HTMLElement;
    private playBtn: HTMLElement;
    private storeBtn: HTMLElement;
    private optionsBtn: HTMLElement;
    private quitBtn: HTMLElement;
    private gameOverEl: HTMLElement;
    private finalScoreEl: HTMLElement;
    private finalBestEl: HTMLElement;
    private finalGemsEl: HTMLElement;
    private playAgainBtn: HTMLElement;
    private returnBtn: HTMLElement;

    public onPlay: (() => void) | null = null;
    public onStore: (() => void) | null = null;
    public onOptions: (() => void) | null = null;
    public onQuit: (() => void) | null = null;
    public onPlayAgain: (() => void) | null = null;
    public onReturn: (() => void) | null = null;

    constructor() {
        this.scoreEl = document.getElementById('score')!;
        this.highScoreEl = document.getElementById('high-score')!;
        this.gemCountEl = document.getElementById('gem-count')!;
        this.mainMenuEl = document.getElementById('main-menu')!;
        this.playBtn = document.getElementById('play-btn')!;
        this.storeBtn = document.getElementById('store-btn')!;
        this.optionsBtn = document.getElementById('options-btn')!;
        this.quitBtn = document.getElementById('quit-btn')!;
        this.gameOverEl = document.getElementById('game-over')!;
        this.finalScoreEl = document.getElementById('final-score')!;
        this.finalBestEl = document.getElementById('final-best')!;
        this.finalGemsEl = document.getElementById('final-gems')!;
        this.playAgainBtn = document.getElementById('play-again-btn')!;
        this.returnBtn = document.getElementById('return-btn')!;

        // Vérification que les éléments sont bien trouvés
        if (!this.gameOverEl) console.error('game-over element not found!');
        if (!this.playAgainBtn) console.error('play-again-btn not found!');
        if (!this.returnBtn) console.error('return-btn not found!');

        this.playBtn.addEventListener('click', () => this.onPlay?.());
        this.storeBtn.addEventListener('click', () => this.onStore?.());
        this.optionsBtn.addEventListener('click', () => this.onOptions?.());
        this.quitBtn.addEventListener('click', () => this.onQuit?.());
        this.playAgainBtn.addEventListener('click', () => this.onPlayAgain?.());
        this.returnBtn.addEventListener('click', () => this.onReturn?.());
    }

    public showMainMenu() {
        console.log('showMainMenu called');
        this.mainMenuEl.classList.remove('hidden');
        this.gameOverEl.classList.add('hidden');
        this.gameOverEl.style.display = 'none'; // cache totalement
        this.scoreEl.classList.add('hidden');
        this.highScoreEl.classList.add('hidden');
        this.gemCountEl.classList.add('hidden');
    }

    public hideMainMenu() {
        console.log('hideMainMenu called');
        this.mainMenuEl.classList.add('hidden');
        this.scoreEl.classList.remove('hidden');
        this.highScoreEl.classList.remove('hidden');
        this.gemCountEl.classList.remove('hidden');
    }

    public showGameOver(score: number, best: number, gems: number) {
        console.log('showGameOver called with', score, best, gems);
        this.gameOverEl.style.display = 'flex';
        this.gameOverEl.classList.remove('hidden');
        this.finalScoreEl.textContent = score.toString();
        this.finalBestEl.textContent = best.toString();
        this.finalGemsEl.textContent = gems.toString();
    }

    public hideGameOver() {
        console.log('hideGameOver called');
        this.gameOverEl.style.display = 'none';
        this.gameOverEl.classList.add('hidden');
    }

    public updateScore(score: number) {
        this.scoreEl.textContent = score.toString();
    }

    public updateHighScore(best: number) {
        this.highScoreEl.textContent = `BEST: ${best}`;
    }

    public updateGems(gems: number) {
        this.gemCountEl.textContent = `💎 ${gems}`;
    }
}
