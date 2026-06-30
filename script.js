/**
 * ═══════════════════════════════════════════════════
 * SNIPER ELITE MOBILE - 3D FPS Game
 * Complete JavaScript Engine
 * ═══════════════════════════════════════════════════
 * 
 * Features:
 * - Three.js 3D rendering engine
 * - Three game modes: Endless, Story, Training
 * - Touch-optimized controls
 * - Enemy AI with multiple types
 * - Boss battles
 * - Wave system
 * - Scope mechanics
 * - Full HUD system
 * - Audio feedback
 */

import * as THREE from 'three';

// ═══════════════════════════════════════════════════
// DOM ELEMENT REFERENCES
// ═══════════════════════════════════════════════════
const $ = (id) => document.getElementById(id);

const domElements = {
    canvas: $('gameCanvas'),
    mainMenu: $('main-menu'),
    briefingScreen: $('briefing-screen'),
    briefingTitle: $('briefing-title'),
    briefingText: $('briefing-text'),
    briefingObjectives: $('briefing-objectives'),
    trainingOverlay: $('training-overlay'),
    trainingProgress: $('training-progress'),
    scopeOverlay: $('scope-overlay'),
    scopeRange: $('scope-range'),
    damageVignette: $('damage-vignette'),
    killFeed: $('kill-feed'),
    messageCenter: $('message-center'),
    hudTop: $('hud-top'),
    controlsBottom: $('controls-bottom'),
    joystickZone: $('joystick-zone'),
    joystickBase: $('joystick-base'),
    joystickThumb: $('joystick-thumb'),
    pauseMenu: $('pause-menu'),
    gameOverScreen: $('game-over-screen'),
    gameOverTitle: $('game-over-title'),
    gameOverStats: $('game-over-stats'),
    scoreDisplay: $('score-display'),
    healthDisplay: $('health-display'),
    healthFill: $('health-fill'),
    ammoDisplay: $('ammo-display'),
    waveDisplay: $('wave-display'),
    modeDisplay: $('mode-display'),
    bossHealthContainer: $('boss-health-container'),
    bossHealthFill: $('boss-health-fill'),
    btnShoot: $('btn-shoot'),
    btnScope: $('btn-scope'),
    btnReload: $('btn-reload'),
    btnPause: $('btn-pause'),
};

// ═══════════════════════════════════════════════════
// THREE.JS RENDERER SETUP
// ═══════════════════════════════════════════════════
const renderer = new THREE.WebGLRenderer({
    canvas: domElements.canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    stencil: false,
    depth: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;

// ═══════════════════════════════════════════════════
// SCENE SETUP
// ═══════════════════════════════════════════════════
const scene = new THREE.Scene();
scene.background = new THREE.Color('#1a1a2e');
scene.fog = new THREE.Fog('#1a1a2e', 35, 100);

// ═══════════════════════════════════════════════════
// CAMERA SETUP
// ═══════════════════════════════════════════════════
const camera = new THREE.PerspectiveCamera(
    75,                                         // FOV
    window.innerWidth / window.innerHeight,     // Aspect ratio
    0.3,                                        // Near clipping plane
    200                                         // Far clipping plane
);
camera.position.set(0, 1.7, 5);
camera.rotation.order = 'YXZ';                  // Yaw (Y), Pitch (X), Roll (Z)

// Add camera to scene for first-person view
scene.add(camera);

// ═══════════════════════════════════════════════════
// LIGHTING SYSTEM
// ═══════════════════════════════════════════════════

// Ambient light for base scene illumination
const ambientLight = new THREE.AmbientLight('#334466', 0.6);
scene.add(ambientLight);

// Main directional light (moonlight / tactical lighting)
const moonLight = new THREE.DirectionalLight('#8899cc', 1.5);
moonLight.position.set(30, 50, -20);
moonLight.castShadow = true;
moonLight.shadow.mapSize.width = 1024;
moonLight.shadow.mapSize.height = 1024;
moonLight.shadow.camera.near = 0.5;
moonLight.shadow.camera.far = 150;
moonLight.shadow.camera.left = -60;
moonLight.shadow.camera.right = 60;
moonLight.shadow.camera.top = 60;
moonLight.shadow.camera.bottom = -60;
moonLight.shadow.bias = -0.0001;
moonLight.shadow.normalBias = 0.02;
scene.add(moonLight);

// Hemisphere light for sky/ground color blending
const hemisphereLight = new THREE.HemisphereLight('#8899cc', '#3a4a3a', 0.4);
scene.add(hemisphereLight);

// ═══════════════════════════════════════════════════
// ENVIRONMENT BUILDING
// ═══════════════════════════════════════════════════

// Ground plane
const groundGeometry = new THREE.PlaneGeometry(200, 200);
const groundMaterial = new THREE.MeshStandardMaterial({
    color: '#3a4a3a',
    roughness: 0.9,
    metalness: 0.0,
});
const ground = new THREE.Mesh(groundGeometry, groundMaterial);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Grid helper for spatial reference
const gridHelper = new THREE.GridHelper(200, 40, '#555555', '#333333');
scene.add(gridHelper);

// Buildings array for potential future collision
const buildings = [];

/**
 * Create a building at specified position
 * @param {number} x - X position
 * @param {number} z - Z position
 * @param {number} width - Building width
 * @param {number} depth - Building depth
 * @param {number} height - Building height
 * @returns {THREE.Mesh} The building mesh
 */
function createBuilding(x, z, width = 3, depth = 3, height = 8) {
    const buildingGeometry = new THREE.BoxGeometry(width, height, depth);
    const buildingMaterial = new THREE.MeshStandardMaterial({
        color: '#555566',
        roughness: 0.6,
        metalness: 0.1,
    });
    const building = new THREE.Mesh(buildingGeometry, buildingMaterial);
    building.position.set(x, height / 2, z);
    building.castShadow = true;
    building.receiveShadow = true;
    scene.add(building);
    buildings.push(building);
    return building;
}

// Generate random buildings (avoid spawn area)
for (let i = 0; i < 20; i++) {
    const bx = (Math.random() - 0.5) * 70;
    const bz = (Math.random() - 0.5) * 70;
    
    // Skip if too close to spawn point
    if (Math.abs(bx) < 6 && Math.abs(bz) < 6) continue;
    
    const width = 2 + Math.random() * 3;
    const depth = 2 + Math.random() * 3;
    const height = 3 + Math.random() * 10;
    
    createBuilding(bx, bz, width, depth, height);
}

// Trees for cover and atmosphere
const treeTrunkGeometry = new THREE.CylinderGeometry(0.2, 0.3, 3, 8);
const treeTrunkMaterial = new THREE.MeshStandardMaterial({
    color: '#5D3A1C',
    roughness: 0.9,
});
const treeLeavesGeometry = new THREE.SphereGeometry(1.5, 8, 8);
const treeLeavesMaterial = new THREE.MeshStandardMaterial({
    color: '#2D5A1C',
    roughness: 0.8,
});

for (let i = 0; i < 35; i++) {
    const tx = (Math.random() - 0.5) * 80;
    const tz = (Math.random() - 0.5) * 80;
    
    // Skip spawn area
    if (Math.abs(tx) < 8 && Math.abs(tz) < 8) continue;
    
    const tree = new THREE.Group();
    
    const trunk = new THREE.Mesh(treeTrunkGeometry, treeTrunkMaterial);
    trunk.position.y = 1.5;
    trunk.castShadow = true;
    tree.add(trunk);
    
    const leaves = new THREE.Mesh(treeLeavesGeometry, treeLeavesMaterial);
    leaves.position.y = 3.5;
    leaves.castShadow = true;
    tree.add(leaves);
    
    tree.position.set(tx, 0, tz);
    scene.add(tree);
}

// ═══════════════════════════════════════════════════
// WEAPON MODEL (First-Person View)
// ═══════════════════════════════════════════════════
const weaponGroup = new THREE.Group();
camera.add(weaponGroup);

// Rifle barrel
const barrelGeometry = new THREE.CylinderGeometry(0.03, 0.04, 1.2, 8);
const barrelMaterial = new THREE.MeshStandardMaterial({
    color: '#222222',
    roughness: 0.3,
    metalness: 0.9,
});
const barrel = new THREE.Mesh(barrelGeometry, barrelMaterial);
barrel.rotation.x = Math.PI / 2;
barrel.position.set(0.15, -0.15, -0.7);
weaponGroup.add(barrel);

// Rifle body
const bodyGeometry = new THREE.BoxGeometry(0.08, 0.12, 0.5);
const bodyMaterial = new THREE.MeshStandardMaterial({
    color: '#333333',
    roughness: 0.4,
    metalness: 0.8,
});
const rifleBody = new THREE.Mesh(bodyGeometry, bodyMaterial);
rifleBody.position.set(0.15, -0.18, -0.5);
weaponGroup.add(rifleBody);

// Scope attachment
const scopeGeometry = new THREE.CylinderGeometry(0.04, 0.04, 0.2, 8);
const scopeMaterial = new THREE.MeshStandardMaterial({
    color: '#111111',
    roughness: 0.2,
    metalness: 0.9,
});
const scopeMesh = new THREE.Mesh(scopeGeometry, scopeMaterial);
scopeMesh.position.set(0.15, -0.05, -0.45);
weaponGroup.add(scopeMesh);

// Muzzle flash effect
const muzzleFlashGeometry = new THREE.SphereGeometry(0.08, 8, 8);
const muzzleFlashMaterial = new THREE.MeshBasicMaterial({
    color: '#ffaa00',
    transparent: true,
    opacity: 0,
});
const muzzleFlash = new THREE.Mesh(muzzleFlashGeometry, muzzleFlashMaterial);
muzzleFlash.position.set(0.15, -0.15, -1.3);
weaponGroup.add(muzzleFlash);

// ═══════════════════════════════════════════════════
// GAME STATE MANAGEMENT
// ═══════════════════════════════════════════════════

/**
 * Game mode enum
 */
const GAME_MODES = {
    MENU: 'menu',
    ENDLESS: 'endless',
    STORY: 'story',
    TRAINING: 'training',
};

let currentMode = GAME_MODES.MENU;
let gameRunning = false;
let gamePaused = false;

/**
 * Core game state object
 */
const gameState = {
    health: 100,
    maxHealth: 100,
    ammo: 5,
    maxAmmo: 5,
    score: 0,
    wave: 1,
    enemiesRemaining: 0,
    enemiesKilled: 0,
    isScoped: false,
    isReloading: false,
    reloadTimer: 0,
    reloadDuration: 2.0,
    shootCooldown: 0,
    shootCooldownTime: 0.8,
    muzzleFlashTimer: 0,
    storyMission: 1,
    bossSpawned: false,
    bossHealth: 500,
    bossMaxHealth: 500,
    trainingStep: 1,
    trainingKillsNeeded: 0,
    trainingTargetsSpawned: 0,
    headshotCount: 0,
    longestShot: 0,
    damageDealt: 0,
};

// ═══════════════════════════════════════════════════
// ENEMY SYSTEM
// ═══════════════════════════════════════════════════

/** Array of active enemies */
const enemies = [];

/** Shared geometry for all enemies */
const enemyGeometry = new THREE.CapsuleGeometry(0.4, 1.2, 4, 8);

/**
 * Enemy class with AI behavior
 */
class Enemy {
    /**
     * Create a new enemy
     * @param {number} x - Spawn X position
     * @param {number} z - Spawn Z position
     * @param {string} type - Enemy type: 'normal', 'runner', 'heavy', 'boss'
     */
    constructor(x, z, type = 'normal') {
        // Determine color based on type
        const colorMap = {
            normal: '#cc3333',
            runner: '#aa8833',
            heavy: '#883333',
            boss: '#440000',
        };
        
        // Create mesh
        this.mesh = new THREE.Mesh(
            enemyGeometry,
            new THREE.MeshStandardMaterial({
                color: colorMap[type] || '#cc3333',
                roughness: 0.5,
            })
        );
        this.mesh.position.set(x, 0.8, z);
        this.mesh.castShadow = true;
        this.mesh.receiveShadow = true;
        
        // Health bar background
        this.healthBarBg = new THREE.Mesh(
            new THREE.PlaneGeometry(0.8, 0.08),
            new THREE.MeshBasicMaterial({
                color: '#333333',
                side: THREE.DoubleSide,
            })
        );
        this.healthBarBg.position.y = 1.8;
        this.mesh.add(this.healthBarBg);
        
        // Health bar fill
        this.healthBarFill = new THREE.Mesh(
            new THREE.PlaneGeometry(0.76, 0.06),
            new THREE.MeshBasicMaterial({
                color: '#ff0000',
                side: THREE.DoubleSide,
            })
        );
        this.healthBarFill.position.y = 1.8;
        this.healthBarFill.position.z = -0.01;
        this.mesh.add(this.healthBarFill);
        
        // Set properties based on type
        this.type = type;
        this.alive = true;
        this.attackCooldown = 1.0;
        
        switch (type) {
            case 'heavy':
                this.mesh.scale.set(1.3, 1.3, 1.3);
                this.health = 200;
                this.maxHealth = 200;
                this.speed = 1.2;
                this.attackRange = 2.5;
                this.damage = 20;
                break;
                
            case 'runner':
                this.mesh.scale.set(0.8, 0.8, 0.8);
                this.health = 60;
                this.maxHealth = 60;
                this.speed = 4.0;
                this.attackRange = 1.8;
                this.damage = 10;
                break;
                
            case 'boss':
                this.mesh.scale.set(2.5, 2.5, 2.5);
                this.health = gameState.bossMaxHealth;
                this.maxHealth = gameState.bossMaxHealth;
                this.speed = 1.0;
                this.attackRange = 8.0;
                this.damage = 25;
                this.mesh.position.y = 1.5;
                break;
                
            default: // normal
                this.health = 100;
                this.maxHealth = 100;
                this.speed = 1.8;
                this.attackRange = 2.5;
                this.damage = 15;
        }
        
        scene.add(this.mesh);
    }
    
    /**
     * Update enemy AI each frame
     * @param {number} dt - Delta time in seconds
     * @param {THREE.Vector3} playerPos - Player position
     * @returns {number} Damage dealt to player this frame
     */
    update(dt, playerPos) {
        if (!this.alive) return 0;
        
        // Calculate distance to player
        const dx = playerPos.x - this.mesh.position.x;
        const dz = playerPos.z - this.mesh.position.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        
        if (dist > this.attackRange) {
            // Move toward player
            const speedMultiplier = (this.type === 'boss' && 
                gameState.bossHealth < gameState.bossMaxHealth * 0.5) ? 1.8 : 1.0;
            const moveSpeed = this.speed * speedMultiplier;
            
            this.mesh.position.x += (dx / dist) * moveSpeed * dt;
            this.mesh.position.z += (dz / dist) * moveSpeed * dt;
            
            // Face player
            this.mesh.lookAt(new THREE.Vector3(playerPos.x, 0.8, playerPos.z));
        } else {
            // Attack player
            this.attackCooldown -= dt;
            if (this.attackCooldown <= 0) {
                this.attackCooldown = this.type === 'boss' ? 0.8 : 1.5;
                return this.damage;
            }
        }
        
        // Health bar always faces camera
        this.healthBarBg.lookAt(camera.position);
        this.healthBarFill.lookAt(camera.position);
        
        return 0;
    }
    
    /**
     * Apply damage to enemy
     * @param {number} amount - Damage amount
     */
    takeDamage(amount) {
        this.health -= amount;
        gameState.damageDealt += amount;
        
        // Update health bar
        const healthPercent = Math.max(0, this.health / this.maxHealth);
        this.healthBarFill.scale.x = healthPercent;
        this.healthBarFill.position.x = -(0.76 * (1 - healthPercent)) / 2;
        
        // Flash red on hit
        this.mesh.material.emissive = new THREE.Color('#ff0000');
        this.mesh.material.emissiveIntensity = 0.5;
        setTimeout(() => {
            if (this.mesh.material) {
                this.mesh.material.emissive = new THREE.Color('#000000');
                this.mesh.material.emissiveIntensity = 0;
            }
        }, 100);
        
        // Check death
        if (this.health <= 0) {
            this.die();
        }
    }
    
    /**
     * Handle enemy death
     */
    die() {
        this.alive = false;
        this.mesh.visible = false;
        scene.remove(this.mesh);
        
        // Update game state
        gameState.enemiesRemaining--;
        gameState.enemiesKilled++;
        gameState.score += this.type === 'boss' ? 500 : 
                          this.type === 'heavy' ? 200 : 
                          this.type === 'runner' ? 100 : 100;
        
        // Handle boss death
        if (this.type === 'boss') {
            gameState.bossSpawned = false;
            domElements.bossHealthContainer.style.display = 'none';
            showKillFeed('👑 BOSS ELIMINATED!');
            gameState.score += 1000;
        }
    }
    
    /**
     * Clean up enemy resources
     */
    dispose() {
        if (this.mesh) {
            scene.remove(this.mesh);
            this.mesh.traverse((child) => {
                if (child.geometry && child.geometry !== enemyGeometry) {
                    child.geometry.dispose();
                }
                if (child.material) {
                    if (Array.isArray(child.material)) {
                        child.material.forEach((m) => m.dispose());
                    } else {
                        child.material.dispose();
                    }
                }
            });
        }
    }
}

// ═══════════════════════════════════════════════════
// ENEMY SPAWNING SYSTEM
// ═══════════════════════════════════════════════════

/**
 * Spawn a single enemy
 * @param {string} type - Enemy type
 * @param {number|null} x - Specific X position or null for random
 * @param {number|null} z - Specific Z position or null for random
 * @returns {Enemy} The spawned enemy
 */
function spawnEnemy(type = 'normal', x = null, z = null) {
    if (x === null || z === null) {
        const angle = Math.random() * Math.PI * 2;
        const distance = 18 + Math.random() * 25;
        x = camera.position.x + Math.cos(angle) * distance;
        z = camera.position.z + Math.sin(angle) * distance;
    }
    
    const enemy = new Enemy(x, z, type);
    enemies.push(enemy);
    return enemy;
}

/**
 * Get story mission configuration
 * @param {number} mission - Mission number (1-5)
 * @returns {Object} Mission data
 */
function getStoryMissionData(mission) {
    const missions = {
        1: {
            title: 'MISSION 1: FIRST CONTACT',
            text: 'Enemy forces have been spotted near the abandoned city perimeter. Intelligence reports suggest a small reconnaissance unit. Eliminate all hostiles to secure the area and gather intel on enemy movements.',
            objectives: [
                '🎯 Eliminate 5 enemy soldiers',
                '📏 Maintain distance (>20m recommended)',
                '💀 Complete without losing health',
                '🔍 Scout the perimeter',
            ],
            enemyCount: 5,
            enemyTypes: ['normal'],
            hasBoss: false,
        },
        2: {
            title: 'MISSION 2: URBAN WARFARE',
            text: 'Hostile forces have fortified positions in the downtown district. Fast-moving scout units have been reported flanking our positions. Stay alert and watch your six.',
            objectives: [
                '🎯 Eliminate 8 enemies',
                '⚠️ Watch for fast Runners',
                '💀 Survive the urban assault',
                '🏢 Use buildings for cover',
            ],
            enemyCount: 8,
            enemyTypes: ['normal', 'runner'],
            hasBoss: false,
        },
        3: {
            title: 'MISSION 3: HEAVY RESISTANCE',
            text: 'Armored units detected advancing on our position. Standard ammunition may prove ineffective against their reinforced plating. Aim for weak points and coordinate your shots carefully.',
            objectives: [
                '🎯 Eliminate 10 enemies',
                '🛡️ Destroy 2 Heavy armored units',
                '💀 Prioritize headshots',
                '⚠️ Conserve ammunition',
            ],
            enemyCount: 10,
            enemyTypes: ['normal', 'runner', 'heavy'],
            hasBoss: false,
        },
        4: {
            title: 'MISSION 4: THE GAUNTLET',
            text: 'The enemy is throwing everything they have at our position. Multiple waves of mixed units are converging on your location. Hold your ground until reinforcements arrive. No retreat.',
            objectives: [
                '🎯 Eliminate 12 enemies',
                '🌊 Survive the mixed assault',
                '💀 No retreat - hold position',
                '🏆 Achieve 3 headshots',
            ],
            enemyCount: 12,
            enemyTypes: ['normal', 'runner', 'heavy', 'runner'],
            hasBoss: false,
        },
        5: {
            title: 'MISSION 5: THE GENERAL',
            text: 'The enemy commander has personally taken the field. This is the final confrontation. The General is heavily armored and commands elite troops. Take him down and end this war once and for all.',
            objectives: [
                '🎯 Eliminate all enemy forces',
                '👑 Defeat the Enemy General',
                '💀 Survive the final battle',
                '🏆 Win the war',
            ],
            enemyCount: 8,
            enemyTypes: ['normal', 'heavy'],
            hasBoss: true,
        },
    };
    
    return missions[mission] || missions[1];
}

/**
 * Spawn a complete wave of enemies
 * @param {number} waveNum - Wave number
 * @param {string} mode - Game mode
 */
function spawnWave(waveNum, mode = GAME_MODES.ENDLESS) {
    // Clear existing enemies
    enemies.forEach((enemy) => enemy.dispose());
    enemies.length = 0;
    gameState.bossSpawned = false;
    domElements.bossHealthContainer.style.display = 'none';
    
    if (mode === GAME_MODES.STORY) {
        const missionData = getStoryMissionData(gameState.storyMission);
        gameState.enemiesRemaining = missionData.enemyCount;
        
        // Spawn mission enemies
        for (let i = 0; i < missionData.enemyCount; i++) {
            const type = missionData.enemyTypes[
                Math.floor(Math.random() * missionData.enemyTypes.length)
            ];
            spawnEnemy(type);
        }
        
        // Spawn boss if mission has one
        if (missionData.hasBoss) {
            const boss = spawnEnemy('boss', 
                camera.position.x + 20, 
                camera.position.z + 20
            );
            gameState.bossSpawned = true;
            gameState.bossHealth = boss.health;
            gameState.bossMaxHealth = boss.maxHealth;
            domElements.bossHealthContainer.style.display = 'block';
        }
    } else if (mode === GAME_MODES.TRAINING) {
        // Training spawns based on current step
        const enemyCount = gameState.trainingStep <= 3 ? 1 :
                          gameState.trainingStep <= 6 ? 2 : 3;
        gameState.enemiesRemaining = enemyCount;
        
        for (let i = 0; i < enemyCount; i++) {
            const ex = camera.position.x + (Math.random() - 0.5) * 20;
            const ez = camera.position.z - 10 - Math.random() * 10;
            spawnEnemy('normal', ex, ez);
        }
    } else {
        // Endless mode - difficulty scales with wave
        const enemyCount = 3 + waveNum * 2;
        gameState.enemiesRemaining = enemyCount;
        
        // Build type pool based on wave
        const typePool = ['normal'];
        if (waveNum >= 3) typePool.push('runner');
        if (waveNum >= 5) typePool.push('heavy');
        
        // Spawn enemies
        for (let i = 0; i < enemyCount; i++) {
            const type = typePool[Math.floor(Math.random() * typePool.length)];
            spawnEnemy(type);
        }
        
        // Boss spawns every 5 waves starting from wave 5
        if (waveNum >= 5 && waveNum % 5 === 0) {
            const boss = spawnEnemy('boss',
                camera.position.x + 25,
                camera.position.z + 25
            );
            gameState.bossSpawned = true;
            gameState.bossHealth = boss.health;
            gameState.bossMaxHealth = boss.maxHealth;
            domElements.bossHealthContainer.style.display = 'block';
        }
    }
    
    updateHUD();
}

// ═══════════════════════════════════════════════════
// AUDIO SYSTEM
// ═══════════════════════════════════════════════════

/** @type {AudioContext|null} */
let audioContext = null;

/**
 * Initialize audio context (must be called from user gesture)
 */
function initAudio() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
}

/**
 * Play a synthesized sound effect
 * @param {number} frequency - Sound frequency in Hz
 * @param {number} duration - Sound duration in seconds
 * @param {string} type - Oscillator type
 * @param {number} volume - Volume level (0-1)
 */
function playSound(frequency, duration, type = 'square', volume = 0.08) {
    if (!audioContext) return;
    
    try {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
        
        gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + duration
        );
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
    } catch (error) {
        // Silently fail if audio context is in bad state
        console.warn('Audio play failed:', error.message);
    }
}

/** Sound effect presets */
const sfx = {
    shoot: () => {
        playSound(80, 0.3, 'sawtooth', 0.12);
        playSound(40, 0.2, 'square', 0.08);
    },
    hit: () => playSound(200, 0.1, 'square', 0.06),
    kill: () => playSound(100, 0.5, 'sawtooth', 0.1),
    headshot: () => {
        playSound(500, 0.15, 'square', 0.08);
        playSound(1000, 0.1, 'sine', 0.06);
    },
    reload: () => {
        playSound(300, 0.1, 'square', 0.04);
        playSound(600, 0.15, 'square', 0.03);
    },
    damage: () => playSound(50, 0.3, 'sawtooth', 0.1),
    bossHit: () => playSound(30, 0.4, 'sawtooth', 0.15),
    bossKill: () => {
        playSound(20, 0.8, 'sawtooth', 0.2);
        playSound(40, 0.5, 'square', 0.15);
    },
    waveStart: () => {
        playSound(200, 0.2, 'sine', 0.05);
        setTimeout(() => playSound(300, 0.2, 'sine', 0.05), 200);
        setTimeout(() => playSound(400, 0.3, 'sine', 0.06), 400);
    },
};

// ═══════════════════════════════════════════════════
// HAPTIC FEEDBACK
// ═══════════════════════════════════════════════════

/**
 * Trigger device vibration if supported
 * @param {number|number[]} pattern - Vibration pattern in ms
 */
function vibrate(pattern = 10) {
    if (navigator.vibrate) {
        try {
            navigator.vibrate(pattern);
        } catch (error) {
            // Silently fail
        }
    }
}

// ═══════════════════════════════════════════════════
// UI FUNCTIONS
// ═══════════════════════════════════════════════════

/**
 * Show a temporary message in the center of the screen
 * @param {string} message - Message text
 * @param {number} duration - Display duration in ms
 */
function showMessage(message, duration = 1500) {
    domElements.messageCenter.textContent = message;
    domElements.messageCenter.classList.add('show');
    
    clearTimeout(domElements.messageCenter._timeout);
    domElements.messageCenter._timeout = setTimeout(() => {
        domElements.messageCenter.classList.remove('show');
    }, duration);
}

/**
 * Show a kill feed popup
 * @param {string} message - Kill feed text
 */
function showKillFeed(message) {
    domElements.killFeed.textContent = message;
    domElements.killFeed.classList.remove('show');
    
    // Force reflow for animation restart
    void domElements.killFeed.offsetWidth;
    domElements.killFeed.classList.add('show');
}

/**
 * Update all HUD elements with current game state
 */
function updateHUD() {
    // Score
    domElements.scoreDisplay.textContent = '🎯 ' + gameState.score;
    
    // Health
    const healthPercent = Math.max(0, gameState.health / gameState.maxHealth * 100);
    domElements.healthDisplay.textContent = '❤️ ' + Math.max(0, Math.ceil(gameState.health));
    domElements.healthFill.style.width = healthPercent + '%';
    
    // Health bar color changes when low
    if (healthPercent < 30) {
        domElements.healthDisplay.classList.add('critical');
    } else {
        domElements.healthDisplay.classList.remove('critical');
    }
    
    // Ammo
    if (gameState.isReloading) {
        domElements.ammoDisplay.textContent = '🔄 Reloading...';
        domElements.ammoDisplay.classList.add('reloading');
    } else {
        domElements.ammoDisplay.textContent = '🔫 ' + gameState.ammo + '/' + gameState.maxAmmo;
        domElements.ammoDisplay.classList.remove('reloading');
    }
    
    // Wave/Mission
    if (currentMode === GAME_MODES.STORY) {
        domElements.waveDisplay.textContent = '📖 Mission ' + gameState.storyMission;
    } else {
        domElements.waveDisplay.textContent = '🌊 Wave ' + gameState.wave;
    }
    
    // Mode indicator
    const modeLabels = {
        [GAME_MODES.ENDLESS]: '♾️ Endless',
        [GAME_MODES.STORY]: '📖 Story',
        [GAME_MODES.TRAINING]: '🎓 Training',
    };
    domElements.modeDisplay.textContent = modeLabels[currentMode] || '🎯 Sniper';
    
    // Boss health
    if (gameState.bossSpawned) {
        domElements.bossHealthContainer.style.display = 'block';
        const bossHealthPercent = Math.max(0, gameState.bossHealth / gameState.bossMaxHealth * 100);
        domElements.bossHealthFill.style.width = bossHealthPercent + '%';
    } else {
        domElements.bossHealthContainer.style.display = 'none';
    }
    
    // Reload button state
    if (gameState.isReloading) {
        domElements.btnReload.classList.add('reloading');
    } else {
        domElements.btnReload.classList.remove('reloading');
    }
    
    // Scope button state
    if (gameState.isScoped) {
        domElements.btnScope.classList.add('scoped');
    } else {
        domElements.btnScope.classList.remove('scoped');
    }
}

/**
 * Update training overlay tips based on current step
 */
function updateTrainingTips() {
    // Hide all tips first
    const allTips = document.querySelectorAll('.training-tip');
    allTips.forEach((tip) => (tip.style.display = 'none'));
    
    // Show relevant tip
    const tipMap = {
        1: 'tip-look',
        2: 'tip-move',
        3: 'tip-shoot',
        4: 'tip-scope',
        5: 'tip-shoot',
    };
    
    const tipId = tipMap[gameState.trainingStep];
    if (tipId) {
        const tipElement = document.getElementById(tipId);
        if (tipElement) {
            tipElement.style.display = 'block';
        }
    }
    
    // Update progress
    domElements.trainingProgress.textContent = 
        '🎓 Training: Step ' + gameState.trainingStep + '/8';
}

/**
 * Handle training step progression
 */
function advanceTraining() {
    gameState.trainingStep++;
    updateTrainingTips();
    
    const stepMessages = {
        2: '👆 Now try MOVING with the joystick',
        3: '🔫 Tap the RED button to SHOOT the enemy',
        4: '🔭 Try the SCOPE button for precision aiming',
        5: '🎯 Aim for HEADSHOTS! (+200 points)',
        6: '🔄 Reload when your magazine is empty',
        7: '⚠️ Watch your HEALTH! Avoid enemy attacks',
        8: '🏆 Final test: Survive the assault!',
    };
    
    const message = stepMessages[gameState.trainingStep];
    if (message) {
        showMessage(message, 2500);
    }
    
    // Training complete
    if (gameState.trainingStep > 8) {
        showMessage('🎓 Training Complete! You\'re ready for combat!', 3000);
        gameState.score += 500;
        updateHUD();
        setTimeout(() => returnToMenu(), 3500);
        return;
    }
    
    // Spawn training targets for combat steps
    if (gameState.trainingStep >= 3) {
        const killsNeeded = gameState.trainingStep <= 3 ? 1 :
                           gameState.trainingStep <= 5 ? 2 :
                           gameState.trainingStep <= 7 ? 3 : 5;
        gameState.trainingKillsNeeded = killsNeeded;
        spawnWave(1, GAME_MODES.TRAINING);
    }
}

// ═══════════════════════════════════════════════════
// GAME ACTIONS
// ═══════════════════════════════════════════════════

/**
 * Fire the weapon
 */
function shoot() {
    // Validation checks
    if (!gameRunning || gamePaused) return;
    if (gameState.isReloading) return;
    if (gameState.shootCooldown > 0) return;
    
    // Auto-reload if empty
    if (gameState.ammo <= 0) {
        reload();
        return;
    }
    
    // Consume ammo
    gameState.ammo--;
    gameState.shootCooldown = gameState.shootCooldownTime;
    
    // Audio and visual feedback
    sfx.shoot();
    vibrate(15);
    
    // Muzzle flash
    muzzleFlash.material.opacity = 1;
    gameState.muzzleFlashTimer = 0.06;
    
    // Raycast for hit detection
    const raycaster = new THREE.Raycaster();
    const direction = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    raycaster.set(camera.position, direction);
    
    // Check for enemy hits
    let hitEnemy = null;
    let hitDistance = Infinity;
    
    for (const enemy of enemies) {
        if (!enemy.alive) continue;
        
        const intersects = raycaster.intersectObject(enemy.mesh, true);
        if (intersects.length > 0 && intersects[0].distance < hitDistance) {
            hitEnemy = enemy;
            hitDistance = intersects[0].distance;
        }
    }
    
    // Process hit
    if (hitEnemy) {
        const distance = Math.floor(hitDistance);
        
        // Track longest shot
        if (distance > gameState.longestShot) {
            gameState.longestShot = distance;
        }
        
        // Calculate damage (headshot bonus)
        const isHeadshot = Math.random() < 0.3; // 30% headshot chance
        const baseDamage = 75;
        const damage = isHeadshot ? baseDamage * 2 : baseDamage;
        
        hitEnemy.takeDamage(damage);
        
        // Feedback
        if (isHeadshot) {
            sfx.headshot();
            showKillFeed('💀 HEADSHOT! ' + distance + 'm');
            gameState.score += 200;
            gameState.headshotCount++;
            vibrate([10, 50, 10]);
        } else {
            sfx.hit();
            showKillFeed('🎯 HIT! ' + distance + 'm');
            gameState.score += 100;
        }
        
        // Update boss health tracking
        if (hitEnemy.type === 'boss') {
            gameState.bossHealth = hitEnemy.health;
            gameState.bossMaxHealth = hitEnemy.maxHealth;
            sfx.bossHit();
        }
        
        // Handle kill
        if (!hitEnemy.alive) {
            sfx.kill();
            
            if (hitEnemy.type === 'boss') {
                sfx.bossKill();
                gameState.bossSpawned = false;
                domElements.bossHealthContainer.style.display = 'none';
            }
        }
        
        // Training mode progression
        if (currentMode === GAME_MODES.TRAINING && !hitEnemy.alive) {
            gameState.trainingKillsNeeded--;
            if (gameState.trainingKillsNeeded <= 0 && 
                enemies.filter((e) => e.alive).length <= 0) {
                advanceTraining();
            }
        }
    }
    
    // Update display
    updateHUD();
    
    // Check wave completion
    checkWaveComplete();
    
    // Auto-reload when empty
    if (gameState.ammo <= 0 && enemies.some((e) => e.alive)) {
        setTimeout(reload, 500);
    }
}

/**
 * Reload the weapon
 */
function reload() {
    if (gameState.isReloading) return;
    if (gameState.ammo === gameState.maxAmmo) return;
    
    gameState.isReloading = true;
    gameState.reloadTimer = gameState.reloadDuration;
    
    sfx.reload();
    vibrate(20);
    showMessage('🔄 Reloading...', 2000);
    updateHUD();
}

/**
 * Toggle scope zoom
 */
function toggleScope() {
    if (!gameRunning || gamePaused) return;
    
    gameState.isScoped = !gameState.isScoped;
    
    // Update scope overlay
    domElements.scopeOverlay.classList.toggle('active', gameState.isScoped);
    
    // Adjust camera FOV
    camera.fov = gameState.isScoped ? 25 : 75;
    camera.updateProjectionMatrix();
    
    // Update scope range display
    const range = Math.floor(Math.random() * 50 + 75);
    domElements.scopeRange.textContent = range + 'm';
    
    // Training progression
    if (currentMode === GAME_MODES.TRAINING && 
        gameState.trainingStep === 4 && 
        gameState.isScoped) {
        gameState.trainingStep = 5;
        updateTrainingTips();
        showMessage('🎯 Excellent! Now try HEADSHOTS!', 2500);
        spawnWave(1, GAME_MODES.TRAINING);
        gameState.trainingKillsNeeded = 2;
    }
    
    updateHUD();
}

/**
 * Apply damage to player
 * @param {number} amount - Damage amount
 */
function damagePlayer(amount) {
    gameState.health -= amount;
    
    // Visual feedback
    domElements.damageVignette.style.opacity = '0.6';
    setTimeout(() => {
        domElements.damageVignette.style.opacity = '0';
    }, 300);
    
    // Audio feedback
    sfx.damage();
    vibrate([30, 50, 30]);
    
    updateHUD();
    
    // Check death
    if (gameState.health <= 0) {
        gameState.health = 0;
        endGame(false);
    }
}

/**
 * Check if current wave is complete
 */
function checkWaveComplete() {
    const aliveEnemies = enemies.filter((e) => e.alive).length;
    
    if (aliveEnemies <= 0 && gameState.enemiesRemaining <= 0 && gameRunning) {
        if (currentMode === GAME_MODES.ENDLESS) {
            // Advance to next wave
            gameState.wave++;
            gameState.score += 100 * gameState.wave;
            sfx.waveStart();
            showMessage('🌊 Wave ' + gameState.wave + ' incoming!', 2000);
            setTimeout(() => {
                spawnWave(gameState.wave, GAME_MODES.ENDLESS);
                updateHUD();
            }, 2000);
        } else if (currentMode === GAME_MODES.STORY) {
            // Story mode progression
            if (gameState.storyMission >= 5 && !gameState.bossSpawned) {
                // Completed all missions
                endGame(true);
            } else if (!gameState.bossSpawned) {
                // Advance to next mission
                gameState.storyMission++;
                gameState.score += 300;
                showMessage('✅ Mission Complete!', 2000);
                setTimeout(() => {
                    showBriefing(gameState.storyMission);
                    spawnWave(gameState.wave, GAME_MODES.STORY);
                }, 2500);
            }
        }
        updateHUD();
    }
}

/**
 * End the game (victory or defeat)
 * @param {boolean} victory - Whether player won
 */
function endGame(victory) {
    gameRunning = false;
    
    // Show game over screen
    domElements.gameOverScreen.classList.add('active');
    
    if (victory) {
        domElements.gameOverTitle.textContent = '🏆 VICTORY!';
        domElements.gameOverTitle.className = 'victory';
        domElements.gameOverTitle.style.color = '#ffd700';
        gameState.score += 1000;
    } else {
        domElements.gameOverTitle.textContent = '💀 MISSION FAILED';
        domElements.gameOverTitle.className = 'defeat';
        domElements.gameOverTitle.style.color = '#ff4444';
    }
    
    // Display stats
    domElements.gameOverStats.innerHTML = `
        Score: ${gameState.score}<br>
        Kills: ${gameState.enemiesKilled}<br>
        Headshots: ${gameState.headshotCount}<br>
        Longest Shot: ${gameState.longestShot}m<br>
        ${currentMode === GAME_MODES.ENDLESS ? 'Wave Reached: ' + gameState.wave : ''}
        ${currentMode === GAME_MODES.STORY ? 'Missions Complete: ' + (gameState.storyMission - (victory ? 0 : 1)) : ''}
        ${currentMode === GAME_MODES.TRAINING ? 'Training Steps: ' + Math.min(gameState.trainingStep, 8) + '/8' : ''}
    `;
}

/**
 * Restart the current game
 */
function restartGame() {
    // Clear enemies
    enemies.forEach((enemy) => enemy.dispose());
    enemies.length = 0;
    
    // Reset game state
    gameState.health = 100;
    gameState.ammo = 5;
    gameState.score = 0;
    gameState.wave = 1;
    gameState.enemiesRemaining = 0;
    gameState.enemiesKilled = 0;
    gameState.isScoped = false;
    gameState.isReloading = false;
    gameState.reloadTimer = 0;
    gameState.shootCooldown = 0;
    gameState.bossSpawned = false;
    gameState.bossHealth = 500;
    gameState.bossMaxHealth = 500;
    gameState.muzzleFlashTimer = 0;
    gameState.headshotCount = 0;
    gameState.longestShot = 0;
    gameState.damageDealt = 0;
    gameState.trainingStep = 1;
    gameState.trainingKillsNeeded = 0;
    
    // Reset camera
    camera.position.set(0, 1.7, 5);
    camera.rotation.set(0, 0, 0);
    camera.fov = 75;
    camera.updateProjectionMatrix();
    
    // Reset UI
    domElements.scopeOverlay.classList.remove('active');
    domElements.damageVignette.style.opacity = '0';
    domElements.gameOverScreen.classList.remove('active');
    domElements.pauseMenu.classList.remove('active');
    domElements.bossHealthContainer.style.display = 'none';
    
    gamePaused = false;
    gameRunning = true;
    
    updateHUD();
    
    // Training mode setup
    if (currentMode === GAME_MODES.TRAINING) {
        updateTrainingTips();
        domElements.trainingOverlay.classList.add('active');
        showMessage('🎓 Training Mode - Follow the instructions', 3000);
    }
    
    spawnWave(gameState.wave, currentMode);
}

/**
 * Return to main menu
 */
function returnToMenu() {
    gameRunning = false;
    gamePaused = false;
    
    // Clear enemies
    enemies.forEach((enemy) => enemy.dispose());
    enemies.length = 0;
    
    // Reset state
    currentMode = GAME_MODES.MENU;
    gameState.storyMission = 1;
    gameState.trainingStep = 1;
    
    // Hide all game screens
    domElements.mainMenu.classList.remove('hidden');
    domElements.briefingScreen.classList.remove('active');
    domElements.trainingOverlay.classList.remove('active');
    domElements.scopeOverlay.classList.remove('active');
    domElements.hudTop.classList.remove('active');
    domElements.controlsBottom.classList.remove('active');
    domElements.joystickZone.classList.remove('active');
    domElements.pauseMenu.classList.remove('active');
    domElements.gameOverScreen.classList.remove('active');
    domElements.damageVignette.style.opacity = '0';
    domElements.bossHealthContainer.style.display = 'none';
    
    // Reset camera
    camera.fov = 75;
    camera.updateProjectionMatrix();
    
    // Hide training tips
    document.querySelectorAll('.training-tip').forEach((tip) => {
        tip.style.display = 'none';
    });
    
    updateHUD();
}

/**
 * Show story mission briefing
 * @param {number} missionNum - Mission number
 */
function showBriefing(missionNum) {
    const data = getStoryMissionData(missionNum);
    
    domElements.briefingTitle.textContent = data.title;
    domElements.briefingText.textContent = data.text;
    domElements.briefingObjectives.innerHTML = data.objectives
        .map((obj) => '<div>' + obj + '</div>')
        .join('');
    
    domElements.briefingScreen.classList.add('active');
    gameRunning = false;
}

/**
 * Start a new game in specified mode
 * @param {string} mode - Game mode
 */
function startGame(mode) {
    initAudio();
    
    currentMode = mode;
    
    // Reset game state
    gameState.health = 100;
    gameState.ammo = 5;
    gameState.score = 0;
    gameState.wave = 1;
    gameState.enemiesKilled = 0;
    gameState.storyMission = 1;
    gameState.trainingStep = 1;
    gameState.isScoped = false;
    gameState.isReloading = false;
    gameState.bossSpawned = false;
    gameState.headshotCount = 0;
    gameState.longestShot = 0;
    gameState.damageDealt = 0;
    
    // Reset camera
    camera.position.set(0, 1.7, 5);
    camera.rotation.set(0, 0, 0);
    camera.fov = 75;
    camera.updateProjectionMatrix();
    
    // Show game UI
    domElements.mainMenu.classList.add('hidden');
    domElements.briefingScreen.classList.remove('active');
    domElements.gameOverScreen.classList.remove('active');
    domElements.scopeOverlay.classList.remove('active');
    domElements.hudTop.classList.add('active');
    domElements.controlsBottom.classList.add('active');
    domElements.joystickZone.classList.add('active');
    domElements.damageVignette.style.opacity = '0';
    domElements.bossHealthContainer.style.display = 'none';
    
    gamePaused = false;
    gameRunning = true;
    
    updateHUD();
    
    // Mode-specific setup
    switch (mode) {
        case GAME_MODES.TRAINING:
            domElements.trainingOverlay.classList.add('active');
            updateTrainingTips();
            showMessage('🎓 Welcome to Training! Drag to look around.', 3000);
            break;
            
        case GAME_MODES.STORY:
            showBriefing(1);
            break;
            
        case GAME_MODES.ENDLESS:
            spawnWave(1, GAME_MODES.ENDLESS);
            showMessage('♾️ Endless Mode - Survive as long as you can!', 2500);
            break;
    }
}

// ═══════════════════════════════════════════════════
// TOUCH INPUT SYSTEM
// ═══════════════════════════════════════════════════

/** Look/turn touch tracking */
let lookTouchId = null;
let lastLookX = 0;
let lastLookY = 0;

/** Joystick touch tracking */
let joystickTouchId = null;
let joystickBaseX = 0;
let joystickBaseY = 0;
const joystickInput = { x: 0, y: 0 };

/**
 * Update joystick UI position based on screen layout
 */
function updateJoystickUI() {
    const rect = domElements.joystickZone.getBoundingClientRect();
    joystickBaseX = rect.left + rect.width / 2;
    joystickBaseY = rect.bottom - 50;
    
    domElements.joystickBase.style.left = '50%';
    domElements.joystickBase.style.bottom = '50px';
    domElements.joystickThumb.style.left = '50%';
    domElements.joystickThumb.style.bottom = '50px';
    domElements.joystickThumb.style.transform = 'translate(-50%, -50%)';
}

/**
 * Check if a point is within a rectangle
 * @param {number} x - Point X
 * @param {number} y - Point Y
 * @param {DOMRect} rect - Rectangle
 * @param {number} padding - Extra padding
 * @returns {boolean} Whether point is inside
 */
function isInsideRect(x, y, rect, padding = 0) {
    return x >= rect.left - padding &&
           x <= rect.right + padding &&
           y >= rect.top - padding &&
           y <= rect.bottom + padding;
}

// Initialize joystick position
updateJoystickUI();
window.addEventListener('resize', updateJoystickUI);
window.addEventListener('orientationchange', () => {
    setTimeout(updateJoystickUI, 300);
});

// ═══════════════════════════════════════════════════
// TOUCH EVENT HANDLERS
// ═══════════════════════════════════════════════════

document.addEventListener('touchstart', (event) => {
    initAudio();
    
    for (const touch of event.changedTouches) {
        const touchX = touch.clientX;
        const touchY = touch.clientY;
        
        // Check joystick zone
        const joystickRect = domElements.joystickZone.getBoundingClientRect();
        if (isInsideRect(touchX, touchY, joystickRect) && 
            joystickTouchId === null && 
            domElements.joystickZone.classList.contains('active')) {
            joystickTouchId = touch.identifier;
            joystickBaseX = touchX;
            joystickBaseY = touchY;
            
            domElements.joystickBase.style.left = (touchX - joystickRect.left) + 'px';
            domElements.joystickBase.style.bottom = (joystickRect.bottom - touchY) + 'px';
            domElements.joystickBase.style.opacity = '0.8';
            domElements.joystickThumb.style.left = (touchX - joystickRect.left) + 'px';
            domElements.joystickThumb.style.bottom = (joystickRect.bottom - touchY) + 'px';
            domElements.joystickThumb.style.opacity = '0.8';
            continue;
        }
        
        // Check shoot button
        const shootRect = domElements.btnShoot.getBoundingClientRect();
        if (isInsideRect(touchX, touchY, shootRect, 15)) {
            shoot();
            continue;
        }
        
        // Check scope button
        const scopeRect = domElements.btnScope.getBoundingClientRect();
        if (isInsideRect(touchX, touchY, scopeRect, 15)) {
            toggleScope();
            continue;
        }
        
        // Check reload button
        const reloadRect = domElements.btnReload.getBoundingClientRect();
        if (isInsideRect(touchX, touchY, reloadRect, 15)) {
            reload();
            continue;
        }
        
        // Check pause button
        const pauseRect = domElements.btnPause.getBoundingClientRect();
        if (isInsideRect(touchX, touchY, pauseRect, 15) && gameRunning) {
            gamePaused = !gamePaused;
            domElements.pauseMenu.classList.toggle('active', gamePaused);
            continue;
        }
        
        // Handle pause menu buttons
        if (domElements.pauseMenu.classList.contains('active')) {
            const resumeBtn = document.getElementById('btn-resume');
            const restartBtn = document.getElementById('btn-restart-mission');
            const quitBtn = document.getElementById('btn-quit-menu');
            
            if (resumeBtn) {
                const resumeRect = resumeBtn.getBoundingClientRect();
                if (isInsideRect(touchX, touchY, resumeRect, 10)) {
                    gamePaused = false;
                    domElements.pauseMenu.classList.remove('active');
                    continue;
                }
            }
            if (restartBtn) {
                const restartRect = restartBtn.getBoundingClientRect();
                if (isInsideRect(touchX, touchY, restartRect, 10)) {
                    restartGame();
                    continue;
                }
            }
            if (quitBtn) {
                const quitRect = quitBtn.getBoundingClientRect();
                if (isInsideRect(touchX, touchY, quitRect, 10)) {
                    returnToMenu();
                    continue;
                }
            }
        }
        
        // Handle game over screen buttons
        if (domElements.gameOverScreen.classList.contains('active')) {
            const retryBtn = document.getElementById('btn-retry');
            const menuBtn = document.getElementById('btn-main-menu');
            
            if (retryBtn) {
                const retryRect = retryBtn.getBoundingClientRect();
                if (isInsideRect(touchX, touchY, retryRect, 10)) {
                    restartGame();
                    continue;
                }
            }
            if (menuBtn) {
                const menuRect = menuBtn.getBoundingClientRect();
                if (isInsideRect(touchX, touchY, menuRect, 10)) {
                    returnToMenu();
                    continue;
                }
            }
        }
        
        // Handle briefing start button
        const startBtn = document.getElementById('btn-start-mission');
        if (startBtn && domElements.briefingScreen.classList.contains('active')) {
            const startRect = startBtn.getBoundingClientRect();
            if (isInsideRect(touchX, touchY, startRect, 10)) {
                domElements.briefingScreen.classList.remove('active');
                gameRunning = true;
                spawnWave(1, GAME_MODES.STORY);
                showMessage('📖 Mission ' + gameState.storyMission + ' - Good luck!', 2500);
                continue;
            }
        }
        
        // Start look touch (upper portion of screen)
        if (lookTouchId === null && touchY < window.innerHeight - 140) {
            lookTouchId = touch.identifier;
            lastLookX = touchX;
            lastLookY = touchY;
        }
    }
    
    event.preventDefault();
}, { passive: false });

document.addEventListener('touchmove', (event) => {
    for (const touch of event.changedTouches) {
        // Handle joystick movement
        if (touch.identifier === joystickTouchId) {
            const joystickRect = domElements.joystickZone.getBoundingClientRect();
            const dx = touch.clientX - joystickBaseX;
            const dy = touch.clientY - joystickBaseY;
            const maxDistance = 40;
            const distance = Math.sqrt(dx * dx + dy * dy);
            const clampedDistance = Math.min(distance, maxDistance);
            
            if (distance > 1) {
                joystickInput.x = (dx / distance) * (clampedDistance / maxDistance);
                joystickInput.y = -(dy / distance) * (clampedDistance / maxDistance);
            } else {
                joystickInput.x = 0;
                joystickInput.y = 0;
            }
            
            const clampedDx = distance > 0 ? (dx / distance) * clampedDistance : 0;
            const clampedDy = distance > 0 ? (dy / distance) * clampedDistance : 0;
            
            domElements.joystickThumb.style.left = 
                (joystickBaseX - joystickRect.left + clampedDx) + 'px';
            domElements.joystickThumb.style.bottom = 
                (joystickRect.bottom - joystickBaseY - clampedDy) + 'px';
            
            // Training step 2: detect movement
            if (currentMode === GAME_MODES.TRAINING && 
                gameState.trainingStep === 2 && 
                (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
                gameState.trainingStep = 3;
                updateTrainingTips();
                showMessage('🔫 Great! Now tap the RED button to SHOOT', 2500);
                spawnWave(1, GAME_MODES.TRAINING);
                gameState.trainingKillsNeeded = 1;
            }
            
            continue;
        }
        
        // Handle look movement
        if (touch.identifier === lookTouchId && gameRunning && !gamePaused) {
            const dx = touch.clientX - lastLookX;
            const dy = touch.clientY - lastLookY;
            const sensitivity = gameState.isScoped ? 0.001 : 0.004;
            
            const euler = new THREE.Euler().setFromQuaternion(camera.quaternion);
            euler.y -= dx * sensitivity;
            euler.x -= dy * sensitivity;
            
            // Clamp vertical look
            euler.x = Math.max(-Math.PI / 2 + 0.1, Math.min(Math.PI / 2 - 0.1, euler.x));
            
            camera.quaternion.setFromEuler(euler);
            
            lastLookX = touch.clientX;
            lastLookY = touch.clientY;
            
            // Training step 1: detect looking around
            if (currentMode === GAME_MODES.TRAINING && 
                gameState.trainingStep === 1 && 
                (Math.abs(dx) > 5 || Math.abs(dy) > 5)) {
                gameState.trainingStep = 2;
                updateTrainingTips();
                showMessage('✅ Good! Now use the JOYSTICK to move', 2500);
            }
        }
    }
    
    event.preventDefault();
}, { passive: false });

document.addEventListener('touchend', (event) => {
    for (const touch of event.changedTouches) {
        // Reset joystick
        if (touch.identifier === joystickTouchId) {
            joystickTouchId = null;
            joystickInput.x = 0;
            joystickInput.y = 0;
            domElements.joystickBase.style.opacity = '0.4';
            domElements.joystickThumb.style.opacity = '0.4';
        }
        
        // Reset look
        if (touch.identifier === lookTouchId) {
            lookTouchId = null;
        }
    }
});

document.addEventListener('touchcancel', () => {
    joystickTouchId = null;
    lookTouchId = null;
    joystickInput.x = 0;
    joystickInput.y = 0;
    domElements.joystickBase.style.opacity = '0.4';
    domElements.joystickThumb.style.opacity = '0.4';
});

// ═══════════════════════════════════════════════════
// MENU BUTTON HANDLERS
// ═══════════════════════════════════════════════════
document.getElementById('btn-endless').addEventListener('click', () => {
    startGame(GAME_MODES.ENDLESS);
});

document.getElementById('btn-story').addEventListener('click', () => {
    startGame(GAME_MODES.STORY);
});

document.getElementById('btn-training').addEventListener('click', () => {
    startGame(GAME_MODES.TRAINING);
});

// ═══════════════════════════════════════════════════
// GAME LOOP
// ═══════════════════════════════════════════════════
const clock = new THREE.Clock();

/**
 * Main animation loop
 */
function animate() {
    requestAnimationFrame(animate);
    
    const deltaTime = Math.min(clock.getDelta(), 0.1);
    
    if (gameRunning && !gamePaused) {
        // ─── Update cooldowns ───
        gameState.shootCooldown = Math.max(0, gameState.shootCooldown - deltaTime);
        gameState.muzzleFlashTimer = Math.max(0, gameState.muzzleFlashTimer - deltaTime);
        
        // Muzzle flash fade
        if (gameState.muzzleFlashTimer <= 0) {
            muzzleFlash.material.opacity = 0;
        }
        
        // ─── Handle reload ───
        if (gameState.isReloading) {
            gameState.reloadTimer -= deltaTime;
            if (gameState.reloadTimer <= 0) {
                gameState.isReloading = false;
                gameState.ammo = gameState.maxAmmo;
                showMessage('✅ Reloaded!', 1000);
                updateHUD();
            }
        }
        
        // ─── Player movement ───
        const forward = new THREE.Vector3(0, 0, -1)
            .applyQuaternion(camera.quaternion);
        forward.y = 0;
        forward.normalize();
        
        const right = new THREE.Vector3(1, 0, 0)
            .applyQuaternion(camera.quaternion);
        right.y = 0;
        right.normalize();
        
        const moveSpeed = 7;
        const moveX = joystickInput.x * right.x + joystickInput.y * forward.x;
        const moveZ = joystickInput.x * right.z + joystickInput.y * forward.z;
        
        const horizontalLength = Math.sqrt(moveX * moveX + moveZ * moveZ);
        if (horizontalLength > 1) {
            camera.position.x += (moveX / horizontalLength) * moveSpeed * deltaTime;
            camera.position.z += (moveZ / horizontalLength) * moveSpeed * deltaTime;
        } else {
            camera.position.x += moveX * moveSpeed * deltaTime;
            camera.position.z += moveZ * moveSpeed * deltaTime;
        }
        
        // Clamp player to world bounds
        camera.position.x = Math.max(-40, Math.min(40, camera.position.x));
        camera.position.z = Math.max(-40, Math.min(40, camera.position.z));
        
        // ─── Update enemies ───
        let totalDamage = 0;
        for (const enemy of enemies) {
            totalDamage += enemy.update(deltaTime, camera.position);
        }
        
        // Apply accumulated damage
        if (totalDamage > 0) {
            damagePlayer(totalDamage);
        }
        
        // ─── Check wave completion ───
        checkWaveComplete();
        
        // ─── Update HUD ───
        updateHUD();
    }
    
    // ─── Update lighting ───
    moonLight.position.x = camera.position.x + 30;
    moonLight.position.z = camera.position.z - 20;
    
    // ─── Render frame ───
    renderer.render(scene, camera);
}

// ═══════════════════════════════════════════════════
// WINDOW RESIZE HANDLER
// ═══════════════════════════════════════════════════
window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    updateJoystickUI();
});

// ═══════════════════════════════════════════════════
// INITIALIZATION
// ═══════════════════════════════════════════════════
function init() {
    // Set initial joystick appearance
    domElements.joystickBase.style.opacity = '0.4';
    domElements.joystickThumb.style.opacity = '0.4';
    
    // Hide training tips initially
    document.querySelectorAll('.training-tip').forEach((tip) => {
        tip.style.display = 'none';
    });
    
    // Set initial HUD state
    updateHUD();
    
    // Start game loop
    animate();
    
    // Log startup information
    console.log('╔═══════════════════════════════════╗');
    console.log('║   🔫 SNIPER ELITE MOBILE        ║');
    console.log('║   Touch-Optimized 3D FPS       ║');
    console.log('╚═══════════════════════════════════╝');
    console.log('Game Modes:');
    console.log('  ♾️  Endless - Infinite waves');
    console.log('  📖 Story - 5 missions + Boss');
    console.log('  🎓 Training - Guided tutorial');
    console.log('');
    console.log('Controls:');
    console.log('  👆 Drag screen - Look around');
    console.log('  🕹️  Left joystick - Move');
    console.log('  🔫 Bottom-left - Shoot');
    console.log('  🔭 Bottom-center - Scope');
    console.log('  🔄 Bottom-right - Reload');
    console.log('  ⏸ Top-right - Pause');
}

// Start the game
init();