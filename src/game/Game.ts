import * as THREE from 'three';
import { GameState } from './GameState';
import { TrackSystem } from '../track/TrackSystem';
import { Player } from '../player/Player';
import { ObstacleManager } from '../obstacles/ObstacleManager';
import { CollectibleManager } from '../collectibles/CollectibleManager';
import { CameraController } from '../scene/CameraController';
import { Environment } from '../scene/Environment';
import { PostProcessing } from '../postprocessing/PostProcessing';
import { StarField } from '../scene/StarField';
import { ShootingStars } from '../scene/ShootingStars';
import { AudioManager } from '../audio/AudioManager';
import { UIManager } from '../ui/UIManager';
import { ProgressionManager } from '../progression/ProgressionManager';
import { INITIAL_SPEED, MAX_SPEED, SPEED_RAMP_STEP } from '../utils/constants';

export class Game {
    private scene: THREE.Scene;
    private camera: THREE.PerspectiveCamera;
    private renderer: THREE.WebGLRenderer;
    private postProcessing: PostProcessing;
    private trackSystem: TrackSystem;
    private player: Player;
    private obstacleManager: ObstacleManager;
    private collectibleManager: CollectibleManager;
    private cameraController: CameraController;
    private environment: Environment;
    private audioManager: AudioManager;
    private uiManager: UIManager;
    private progression: ProgressionManager;

    private starField: StarField;
    private shootingStars: ShootingStars;

    private state: GameState = GameState.MENU;
    private score: number = 0;
    private gemsCollected: number = 0;
    private lanesSwitched: number = 0;
    private startTime: number = 0;
    private currentSpeed: number = INITIAL_SPEED;
    private lastTime: number = 0;
    private animationFrameId: number = 0;

    constructor() {
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.0;
        document.getElementById('game-container')!.appendChild(this.renderer.domElement);

        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.camera.position.set(0, 5, 10);
        this.camera.lookAt(0, 0, 0);

        this.environment = new Environment(this.scene);
        this.starField = new StarField(this.scene);
        this.shootingStars = new ShootingStars(this.scene);
        this.progression = new ProgressionManager();
        this.trackSystem = new TrackSystem(this.scene, this.progression.getSelectedRoad().hue);
        this.player = new Player(this.scene);
        this.player.setColor(this.progression.getSelectedBall().color);
        this.obstacleManager = new ObstacleManager(this.scene, this.trackSystem);
        this.collectibleManager = new CollectibleManager(this.scene, this.trackSystem);
        this.cameraController = new CameraController(this.camera, this.player, this.trackSystem);
        this.postProcessing = new PostProcessing(this.renderer, this.scene, this.camera);
        this.audioManager = new AudioManager();
        this.uiManager = new UIManager();

        // Callbacks UI
        this.uiManager.onPlay = () => this.startGame();
        this.uiManager.onStore = () => alert('Store coming soon!');
        this.uiManager.onOptions = () => alert('Options coming soon!');
        this.uiManager.onQuit = () => window.location.reload();
        this.uiManager.onPlayAgain = () => this.restartGame();
        this.uiManager.onReturn = () => this.returnToMenu();

        // Afficher le menu principal au démarrage
        this.uiManager.showMainMenu();


        this.audioManager.loadAllAudio(
            '/menu.mp3',
            '/game.mp3',
            '/lane-switch.mp3',
            '/gem.mp3',
            '/gameover.mp3'   // nouveau fichier pour le game over
        ).then(() => {
            console.log('Audio chargé');
            this.audioManager.playMenuMusic();
        }).catch(err => {
            console.warn('Utilisation du mode secours audio', err);
            this.audioManager.enableFallbackMusic();
            this.audioManager.playMenuMusic();
        });
        // Gestion des entrées
        window.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                e.preventDefault();
                this.handleTap();
            }
            if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
                e.preventDefault();
                if (this.state !== GameState.PLAYING) return;
                const targetLane = e.code === 'ArrowLeft' ? -1 : 1;
                if (this.player.lane !== targetLane) {
                    this.player.switchLane();
                    this.lanesSwitched++;
                    this.audioManager.playLaneSwitch();
                }
            }
        });
        window.addEventListener('mousedown', (e) => {
            if (e.button === 0 && !(e.target as HTMLElement).closest('button')) {
                this.handleTap();
            }
        });
        window.addEventListener('touchstart', (e) => {
            if (!(e.target as HTMLElement).closest('button')) {
                e.preventDefault();
                this.handleTap();
            }
        }, { passive: false });

        window.addEventListener('resize', () => this.onResize());

        this.uiManager.updateHighScore(this.progression.getHighScore());
        this.uiManager.updateGems(this.progression.getGems());

        this.lastTime = performance.now();
        this.animate();
    }

    private handleTap() {
        if (this.state === GameState.PLAYING) {
            this.player.switchLane();
            this.lanesSwitched++;
            this.audioManager.playLaneSwitch();
        }
        // Ignorer les taps dans MENU et DEAD
    }

    private startGame() {
        this.state = GameState.PLAYING;
        this.resetRun();
        this.audioManager.playGameMusic();
        this.uiManager.updateScore(0);
        this.uiManager.hideMainMenu();
        this.uiManager.hideGameOver();
    }

    private restartGame() {
        this.startGame();
    }

    private returnToMenu() {
        this.state = GameState.MENU;
        this.audioManager.stopGameMusicImmediately();
        this.audioManager.playMenuMusic();
        this.player.reset();

        // Nettoyer les anciens obstacles et gemmes
        this.obstacleManager.reset();
        this.collectibleManager.reset();

        // Reconstruire la piste
        this.trackSystem.group.removeFromParent();
        this.trackSystem = new TrackSystem(this.scene, this.progression.getSelectedRoad().hue);
        this.obstacleManager = new ObstacleManager(this.scene, this.trackSystem);
        this.collectibleManager = new CollectibleManager(this.scene, this.trackSystem);
        this.cameraController = new CameraController(this.camera, this.player, this.trackSystem);
        this.player.update(0, this.trackSystem);

        this.uiManager.hideGameOver();
        this.uiManager.showMainMenu();
    }

    private resetRun() {
        this.score = 0;
        this.gemsCollected = 0;
        this.lanesSwitched = 0;
        this.currentSpeed = INITIAL_SPEED;
        this.startTime = performance.now();
        this.player.reset();

        // Nettoyer les anciens obstacles et gemmes
        this.obstacleManager.reset();
        this.collectibleManager.reset();

        // Reconstruire la piste
        this.trackSystem.group.removeFromParent();
        this.trackSystem = new TrackSystem(this.scene, this.progression.getSelectedRoad().hue);
        this.obstacleManager = new ObstacleManager(this.scene, this.trackSystem);
        this.collectibleManager = new CollectibleManager(this.scene, this.trackSystem);
        this.cameraController = new CameraController(this.camera, this.player, this.trackSystem);

        const ballDef = this.progression.getSelectedBall();
        this.player.setColor(ballDef.color);

        this.player.update(0, this.trackSystem);
    }

  private update(deltaTime: number) {
        this.starField.update(this.camera.position);
        this.shootingStars.update(deltaTime, this.camera.position);
        if (this.state !== GameState.PLAYING) return;

        this.currentSpeed = Math.min(INITIAL_SPEED + Math.floor(this.score / 50) * SPEED_RAMP_STEP, MAX_SPEED);

        const distanceMoved = this.currentSpeed * deltaTime;
        this.player.distance += distanceMoved;


        this.trackSystem.update(this.player.distance);
        this.obstacleManager.update(this.player.distance);
        this.collectibleManager.update(this.player.distance);

        const collision = this.obstacleManager.checkCollisions(this.player.distance, this.player.lane);
        if (collision) {
            this.gameOver();
            return;
        }

        const passed = this.obstacleManager.checkPassed(this.player.distance);
        this.score += passed;
        if (passed > 0) {
            this.uiManager.updateScore(this.score);
        }

        const gems = this.collectibleManager.checkCollection(this.player.distance, this.player.lane);
        if (gems > 0) {
            this.gemsCollected += gems;
            this.progression.addGems(gems);
            this.audioManager.playGemCollect();
            this.uiManager.updateGems(this.progression.getGems());
            this.progression.checkChallengeCompletion('gems', this.gemsCollected);
        }

        this.progression.checkChallengeCompletion('score', this.score);
        this.progression.checkChallengeCompletion('lanes', this.lanesSwitched);
        const elapsedSeconds = (performance.now() - this.startTime) / 1000;
        this.progression.checkChallengeCompletion('time', elapsedSeconds);
        this.progression.checkChallengeCompletion('distance', this.player.distance);

        this.player.update(deltaTime, this.trackSystem);
        this.cameraController.update(deltaTime);
        this.starField.update(this.camera.position);
        const cameraForward = this.camera.getWorldDirection(new THREE.Vector3());
        this.shootingStars.update(deltaTime, this.camera.position);

        this.uiManager.updateScore(this.score);
        this.uiManager.updateHighScore(this.progression.getHighScore());
    }

    private gameOver() {
        this.state = GameState.DEAD;
        this.player.alive = false;
        this.audioManager.fadeOutGameMusic(3);
        this.audioManager.playCrash();

        this.progression.setHighScore(this.score);
        const xpGained = this.score + this.gemsCollected * 10;
        this.progression.addXP(xpGained);

        this.uiManager.showGameOver(this.score, this.progression.getHighScore(), this.progression.getGems());
    }

    private animate() {
        this.animationFrameId = requestAnimationFrame(() => this.animate());
        const now = performance.now();
        const deltaTime = (now - this.lastTime) / 1000;
        this.lastTime = now;

        this.update(deltaTime);
        this.postProcessing.render();
    }

    private onResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.postProcessing.resize(window.innerWidth, window.innerHeight);
    }
}
