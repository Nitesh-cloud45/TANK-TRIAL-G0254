/**
 * TANK TRIAL (G0254)
 * Global game configuration and default settings.
 */

const GAME_CONFIG = Object.freeze({
    GAME_TITLE: 'TANK TRIAL',
    GAME_ID: 'G0254',
    PHASE_LABEL: 'CAMPAIGN // FINAL BUILD',

    CANVAS_WIDTH: 900,
    CANVAS_HEIGHT: 600,

    TOTAL_LEVELS: 5,

    PLAYER_MOVEMENT_SPEED: 180,
    INITIAL_PLAYER_HEALTH: 100,

    LOOP: Object.freeze({
        TARGET_FPS: 60,
        MAX_DELTA_TIME: 0.05,
        GRID_CELL_SIZE: 45
    }),

    BACKGROUND_COLORS: Object.freeze({
        primary: '#2b3a24',
        secondary: '#1e2a19',
        charcoal: '#141714',
        gridLine: 'rgba(184, 194, 166, 0.055)',
        gridMajor: 'rgba(184, 194, 166, 0.10)',
        sectorTint: 'rgba(43, 56, 39, 0.32)',
        border: '#4a5c42',
        accent: '#d4a72c',
        textPrimary: '#e6eadf',
        textMuted: '#9aa692'
    }),

    TERRAIN: Object.freeze({
        SEED: 20260254,
        ROAD: Object.freeze({
            x: 370,
            width: 160,
            shoulderWidth: 16,
            surfaceBase: '#5b4c36',
            surfaceCenter: '#65553d',
            shoulderColor: '#3f3827',
            borderColor: '#30281c',
            trackColor: 'rgba(42, 33, 21, 0.42)',
            trackHighlight: 'rgba(122, 105, 78, 0.24)'
        }),
        START_ZONE: Object.freeze({
            x: 400,
            y: 498,
            width: 100,
            height: 74
        }),
        COLORS: Object.freeze({
            grassBase: '#2c3b24',
            grassDark: '#212e1b',
            grassDeep: '#1a2515',
            grassLight: '#374a2e',
            grassTuft: '#455b38',
            dirtPatch: '#423a29',
            dirtPatchEdge: 'rgba(54, 46, 32, 0.55)',
            stoneDark: '#4f534d',
            stoneMid: '#686d65',
            stoneLight: '#82877e',
            bushShadow: 'rgba(12, 18, 10, 0.45)',
            bushOuter: '#1c2b16',
            bushMid: '#2a3e20',
            bushHighlight: '#3b542d',
            markingYellow: 'rgba(212, 167, 44, 0.65)',
            markingYellowSoft: 'rgba(212, 167, 44, 0.34)'
        })
    }),

    TANK: Object.freeze({
        START_X: 450,
        START_Y: 536,
        WIDTH: 42,
        HEIGHT: 52,
        CANNON_TIP_OFFSET: 39,
        CANNON_HALF_WIDTH: 3.6,
        INITIAL_ROTATION: -Math.PI / 2,
        INITIAL_TURRET_ANGLE: 0,
        MOVE_SPEED: 180,
        MAX_FORWARD_SPEED: 180,
        MAX_REVERSE_SPEED: 135,
        ACCELERATION: 420,
        REVERSE_ACCELERATION: 340,
        DECELERATION: 520,
        FRICTION: 280,
        ROTATION_SPEED: 2.8,
        MAX_ANGULAR_SPEED: 2.8,
        ANGULAR_ACCELERATION: 14.0,
        ANGULAR_FRICTION: 12.0,
        TURRET_ROTATION_SPEED: 3.2,
        COLORS: Object.freeze({
            shadow: 'rgba(10, 14, 9, 0.42)',
            trackBase: '#1d211d',
            trackBorder: '#101210',
            trackSegment: '#343a33',
            trackHighlight: '#4e554c',
            hullDark: '#2d3b25',
            hullBase: '#3f5234',
            hullLight: '#506642',
            hullEdge: 'rgba(208, 222, 190, 0.24)',
            hullSeam: 'rgba(18, 24, 15, 0.55)',
            engineVent: '#1f261c',
            turretBase: '#495e3c',
            turretDark: '#334329',
            turretLight: '#5e764e',
            cannonBase: '#394236',
            cannonLight: '#566152',
            cannonDark: '#222820',
            hatchBase: '#36462d',
            hatchRim: '#5a6e4d',
            headlight: '#e8d48b',
            accentStripe: 'rgba(212, 167, 44, 0.72)'
        })
    }),

    BATTLEFIELD_BOUNDS: Object.freeze({
        MIN_X: 0,
        MIN_Y: 0,
        MAX_X: 900,
        MAX_Y: 600
    }),

    OBSTACLES: Object.freeze({
        COLORS: Object.freeze({
            shadow: 'rgba(10, 14, 9, 0.45)',
            concreteLight: '#6b7166',
            concreteBase: '#53584f',
            concreteDark: '#3b3f38',
            border: '#1c201b',
            bevel: 'rgba(224, 232, 214, 0.22)',
            hazardStripe: 'rgba(212, 167, 44, 0.78)',
            steelLight: '#6e756f',
            steelDark: '#343934',
            rockLight: '#777b72',
            rockBase: '#575b53',
            rockDark: '#393c36',
            containerBase: '#3c4c3a',
            containerDark: '#293528',
            containerLight: '#50644d',
            sandbagBase: '#8a7957',
            sandbagDark: '#63563c',
            wreckBase: '#453e38',
            wreckRust: '#78462c',
            dangerRed: '#e24a3b',
            dangerGlow: 'rgba(226, 74, 59, 0.35)',
            mineBody: '#343833',
            barrelBase: '#8f3026',
            barrelBand: '#d4a72c',
            trapBase: '#493c2c',
            moverBody: '#4d5846',
            moverHazard: '#5a3632'
        }),
        LAYOUT: Object.freeze([
            Object.freeze({ id: 'barrier-west-1', type: 'rect', kind: 'concrete', x: 185, y: 270, width: 96, height: 34 }),
            Object.freeze({ id: 'barrier-east-1', type: 'rect', kind: 'container', x: 615, y: 210, width: 96, height: 34 }),
            Object.freeze({ id: 'block-north-west', type: 'rect', kind: 'sandbag', x: 315, y: 120, width: 64, height: 42 }),
            Object.freeze({ id: 'boulder-north-east', type: 'circle', kind: 'rock', x: 565, y: 145, radius: 26 }),
            Object.freeze({ id: 'boulder-west-2', type: 'circle', kind: 'rock', x: 255, y: 425, radius: 24 }),
            Object.freeze({ id: 'crate-east-2', type: 'rect', kind: 'wreck', x: 625, y: 375, width: 54, height: 54 }),
            Object.freeze({ id: 'boulder-east-2', type: 'circle', kind: 'rock', x: 715, y: 405, radius: 22 })
        ])
    }),

    ENEMY_TYPES: Object.freeze({
        SCOUT: Object.freeze({
            speedMultiplier: 1.18,
            health: 75,
            detectionRange: 210,
            attackRange: 180,
            attackDamage: 10,
            attackCooldown: 1.35,
            projectileSpeed: 260,
            fovRadians: Math.PI * 0.64
        }),
        GUARD: Object.freeze({
            speedMultiplier: 1,
            health: 100,
            detectionRange: 250,
            attackRange: 220,
            attackDamage: 14,
            attackCooldown: 1.7,
            projectileSpeed: 230,
            fovRadians: Math.PI * 0.72
        }),
        HEAVY: Object.freeze({
            speedMultiplier: 0.82,
            health: 160,
            detectionRange: 290,
            attackRange: 275,
            attackDamage: 22,
            attackCooldown: 2.2,
            projectileSpeed: 205,
            fovRadians: Math.PI * 0.58
        })
    }),

    ENEMY_NAVIGATION: Object.freeze({
        CELL_SIZE: 30,
        REPATH_INTERVAL: 0.65,
        STUCK_SAMPLE_INTERVAL: 0.7,
        STUCK_MIN_DISTANCE: 20,
        STUCK_PROGRESS_RATIO: 0.2,
        RECOVERY_DURATION: 0.45,
        RECOVERY_REVERSE_SPEED: 32,
        COLLISION_CLEARANCE: 27
    }),

    PLAYER_WEAPON: Object.freeze({
        DAMAGE: 20,
        HEAVY_DAMAGE_MULTIPLIER: 0.75,
        PROJECTILE_SPEED: 460,
        PROJECTILE_RADIUS: 4,
        PROJECTILE_LIFETIME: 2.2,
        FIRE_COOLDOWN: 0.38,
        MAX_PROJECTILES: 12
    }),

    ENEMY_AI: Object.freeze({
        STATES: Object.freeze({
            PATROL: 'PATROL',
            SUSPICIOUS: 'SUSPICIOUS',
            PURSUIT: 'PURSUIT'
        }),
        INDICATOR_COLORS: Object.freeze({
            PATROL: '#3ecf5e',
            SUSPICIOUS: '#f0b429',
            PURSUIT: '#e84848'
        }),
        DEFAULT_WIDTH: 40,
        DEFAULT_HEIGHT: 50,
        DEFAULT_SPEED: 88,
        DEFAULT_PURSUIT_MULTIPLIER: 1.25,
        DEFAULT_ROTATION_SPEED: 2.4,
        DEFAULT_DETECTION_RANGE: 210,
        DEFAULT_SUSPICION_RANGE: 260,
        DEFAULT_FOV_RADIANS: Math.PI * 0.56,
        SUSPICION_TO_PURSUIT_TIME: 0.45,
        LOST_SIGHT_GRACE_TIME: 1.4,
        ATTACK_RANGE: 98,
        ATTACK_DAMAGE: 25,
        ATTACK_COOLDOWN: 1.1,
        ATTACK_FOV_RADIANS: 0.7,
        STANDOFF_DISTANCE: 56,
        COLORS: Object.freeze({
            shadow: 'rgba(10, 14, 9, 0.42)',
            trackBase: '#1b1d1b',
            trackBorder: '#0f100f',
            trackSegment: '#363331',
            hullDark: '#4a2b27',
            hullBase: '#633a34',
            hullLight: '#7b4942',
            hullEdge: 'rgba(235, 196, 188, 0.22)',
            turretBase: '#72443d',
            turretDark: '#4d2d28',
            turretLight: '#8a554c',
            cannonBase: '#3c3736',
            cannonDark: '#23201f'
        })
    }),

    GAME_STATES: Object.freeze({
        PLAYING: 'PLAYING',
        PAUSED: 'PAUSED',
        LEVEL_FAILED: 'LEVEL_FAILED',
        LEVEL_COMPLETED: 'LEVEL_COMPLETED'
    }),

    LEVELS: Object.freeze([
        Object.freeze({
            levelNumber: 1,
            name: 'SECTOR 01 // TRAINING GROUND',
            displayName: 'Military Training Ground',
            difficulty: 'Easy',
            playerStart: Object.freeze({ x: 450, y: 536, angle: -Math.PI / 2 }),
            checkpoints: Object.freeze([
                Object.freeze({
                    id: 'l1-cp-1',
                    x: 450,
                    y: 395,
                    radius: 30,
                    label: 'CP-1',
                    respawnX: 450,
                    respawnY: 395,
                    respawnAngle: -Math.PI / 2,
                    activated: false
                }),
                Object.freeze({
                    id: 'l1-cp-2',
                    x: 450,
                    y: 132,
                    radius: 30,
                    label: 'CP-2',
                    respawnX: 450,
                    respawnY: 132,
                    respawnAngle: -Math.PI / 2,
                    activated: false
                })
            ]),
            finishZone: Object.freeze({ x: 376, y: 42, width: 148, height: 34 }),
            staticObstacles: Object.freeze([
                Object.freeze({ id: 'l1-concrete-w', type: 'rect', kind: 'concrete', x: 185, y: 270, width: 96, height: 34 }),
                Object.freeze({ id: 'l1-container-e', type: 'rect', kind: 'container', x: 615, y: 210, width: 96, height: 34 }),
                Object.freeze({ id: 'l1-sandbag-nw', type: 'rect', kind: 'sandbag', x: 312, y: 132, width: 62, height: 38 }),
                Object.freeze({ id: 'l1-rock-ne', type: 'circle', kind: 'rock', x: 565, y: 145, radius: 26 }),
                Object.freeze({ id: 'l1-rock-w2', type: 'circle', kind: 'rock', x: 245, y: 425, radius: 24 }),
                Object.freeze({ id: 'l1-wreck-e2', type: 'rect', kind: 'wreck', x: 625, y: 375, width: 54, height: 54 }),
                Object.freeze({ id: 'l1-rock-e2', type: 'circle', kind: 'rock', x: 715, y: 405, radius: 22 })
            ]),
            dangerousObstacles: Object.freeze([
                Object.freeze({ id: 'l1-mine-1', type: 'circle', kind: 'landmine', x: 392, y: 335, radius: 14 }),
                Object.freeze({ id: 'l1-barrel-1', type: 'circle', kind: 'barrel', x: 512, y: 268, radius: 16 }),
                Object.freeze({ id: 'l1-trap-1', type: 'rect', kind: 'trap', x: 120, y: 365, width: 38, height: 32 }),
                Object.freeze({ id: 'l1-hazard-1', type: 'rect', kind: 'hazard_barrier', x: 735, y: 295, width: 72, height: 22 })
            ]),
            movingObstacles: Object.freeze([
                Object.freeze({
                    id: 'l1-mover-truck',
                    type: 'rect',
                    kind: 'armored_truck',
                    width: 66,
                    height: 30,
                    startX: 395,
                    startY: 205,
                    endX: 525,
                    endY: 205,
                    speed: 65,
                    lethal: false
                }),
                Object.freeze({
                    id: 'l1-mover-hazard',
                    type: 'circle',
                    kind: 'patrol_hazard',
                    radius: 17,
                    startX: 155,
                    startY: 160,
                    endX: 155,
                    endY: 245,
                    speed: 55,
                    lethal: true
                })
            ]),
            enemies: Object.freeze([])
        }),
        Object.freeze({
            levelNumber: 2,
            name: 'SECTOR 02 // ROCKY OUTPOST',
            displayName: 'Rocky Military Outpost',
            difficulty: 'Easy-Medium',
            terrainTheme: 'arid_canyon',
            seed: 20260255,
            startZone: Object.freeze({ x: 90, y: 496, width: 100, height: 74 }),
            roadWaypoints: Object.freeze([
                Object.freeze({ x: 140, y: 600 }),
                Object.freeze({ x: 140, y: 305 }),
                Object.freeze({ x: 764, y: 305 }),
                Object.freeze({ x: 764, y: 0 })
            ]),
            playerStart: Object.freeze({ x: 140, y: 534, angle: -Math.PI / 2 }),
            checkpoints: Object.freeze([
                Object.freeze({
                    id: 'l2-cp-1',
                    x: 140,
                    y: 175,
                    radius: 30,
                    label: 'CP-1',
                    respawnX: 140,
                    respawnY: 175,
                    respawnAngle: Math.PI / 2,
                    activated: false
                }),
                Object.freeze({
                    id: 'l2-cp-2',
                    x: 455,
                    y: 305,
                    radius: 30,
                    label: 'CP-2',
                    respawnX: 455,
                    respawnY: 305,
                    respawnAngle: 0,
                    activated: false
                }),
                Object.freeze({
                    id: 'l2-cp-3',
                    x: 765,
                    y: 240,
                    radius: 30,
                    label: 'CP-3',
                    respawnX: 765,
                    respawnY: 240,
                    respawnAngle: -Math.PI / 2,
                    activated: false
                })
            ]),
            finishZone: Object.freeze({ x: 690, y: 44, width: 148, height: 34 }),
            staticObstacles: Object.freeze([
                Object.freeze({ id: 'l2-concrete-1', type: 'rect', kind: 'concrete', x: 215, y: 405, width: 92, height: 32 }),
                Object.freeze({ id: 'l2-rock-1', type: 'circle', kind: 'rock', x: 88, y: 315, radius: 24 }),
                Object.freeze({ id: 'l2-sandbag-1', type: 'rect', kind: 'sandbag', x: 225, y: 120, width: 88, height: 34 }),
                Object.freeze({ id: 'l2-container-1', type: 'rect', kind: 'container', x: 355, y: 195, width: 96, height: 34 }),
                Object.freeze({ id: 'l2-wreck-1', type: 'rect', kind: 'wreck', x: 525, y: 165, width: 56, height: 46 }),
                Object.freeze({ id: 'l2-concrete-2', type: 'rect', kind: 'concrete', x: 375, y: 390, width: 96, height: 32 }),
                Object.freeze({ id: 'l2-rock-2', type: 'circle', kind: 'rock', x: 605, y: 385, radius: 26 }),
                Object.freeze({ id: 'l2-sandbag-2', type: 'rect', kind: 'sandbag', x: 645, y: 120, width: 74, height: 32 })
            ]),
            dangerousObstacles: Object.freeze([
                Object.freeze({ id: 'l2-mine-1', type: 'circle', kind: 'landmine', x: 180, y: 295, radius: 14 }),
                Object.freeze({ id: 'l2-barrel-1', type: 'circle', kind: 'barrel', x: 315, y: 270, radius: 16 }),
                Object.freeze({ id: 'l2-trap-1', type: 'rect', kind: 'trap', x: 535, y: 300, width: 38, height: 32 }),
                Object.freeze({ id: 'l2-mine-2', type: 'circle', kind: 'landmine', x: 675, y: 275, radius: 14 }),
                Object.freeze({ id: 'l2-hazard-1', type: 'rect', kind: 'hazard_barrier', x: 755, y: 375, width: 72, height: 22 })
            ]),
            movingObstacles: Object.freeze([
                Object.freeze({ id: 'l2-mover-truck', type: 'rect', kind: 'armored_truck', width: 64, height: 30, startX: 255, startY: 348, endX: 525, endY: 348, speed: 78, lethal: false }),
                Object.freeze({ id: 'l2-mover-saw-v', type: 'circle', kind: 'patrol_hazard', radius: 17, startX: 112, startY: 235, endX: 112, endY: 425, speed: 68, lethal: true }),
                Object.freeze({ id: 'l2-mover-saw-h', type: 'circle', kind: 'patrol_hazard', radius: 17, startX: 430, startY: 110, endX: 605, endY: 110, speed: 75, lethal: true })
            ]),
            enemies: Object.freeze([
                Object.freeze({
                    id: 'l2-enemy-1',
                    enemyType: 'SCOUT',
                    patrolPath: Object.freeze([
                        Object.freeze({ x: 635, y: 205 }),
                        Object.freeze({ x: 810, y: 205 }),
                        Object.freeze({ x: 810, y: 125 })
                    ]),
                    speed: 86,
                    rotationSpeed: 2.4,
                    detectionRange: 215,
                    suspicionRange: 265,
                    fovRadians: Math.PI * 0.56,
                    initialAngle: Math.PI
                })
            ])
        }),
        Object.freeze({
            levelNumber: 3,
            name: 'SECTOR 03 // DESERT COMBAT ZONE',
            displayName: 'Desert Combat Zone',
            difficulty: 'Medium',
            playerStart: Object.freeze({ x: 450, y: 536, angle: -Math.PI / 2 }),
            checkpoints: Object.freeze([
                Object.freeze({ id: 'l3-cp-1', x: 450, y: 390, radius: 30, label: 'CP-1', respawnX: 450, respawnY: 390, respawnAngle: -Math.PI / 2, activated: false }),
                Object.freeze({ id: 'l3-cp-2', x: 450, y: 180, radius: 30, label: 'CP-2', respawnX: 450, respawnY: 180, respawnAngle: -Math.PI / 2, activated: false })
            ]),
            finishZone: Object.freeze({ x: 376, y: 42, width: 148, height: 34 }),
            staticObstacles: Object.freeze([
                Object.freeze({ id: 'l3-container-w', type: 'rect', kind: 'container', x: 170, y: 255, width: 92, height: 38 }),
                Object.freeze({ id: 'l3-container-e', type: 'rect', kind: 'container', x: 638, y: 255, width: 92, height: 38 }),
                Object.freeze({ id: 'l3-concrete-c', type: 'rect', kind: 'concrete', x: 402, y: 310, width: 96, height: 32 }),
                Object.freeze({ id: 'l3-rock-nw', type: 'circle', kind: 'rock', x: 300, y: 165, radius: 26 }),
                Object.freeze({ id: 'l3-rock-ne', type: 'circle', kind: 'rock', x: 600, y: 165, radius: 26 }),
                Object.freeze({ id: 'l3-wreck-s', type: 'rect', kind: 'wreck', x: 260, y: 415, width: 58, height: 42 })
            ]),
            dangerousObstacles: Object.freeze([
                Object.freeze({ id: 'l3-mine-1', type: 'circle', kind: 'landmine', x: 355, y: 390, radius: 14 }),
                Object.freeze({ id: 'l3-mine-2', type: 'circle', kind: 'landmine', x: 545, y: 390, radius: 14 }),
                Object.freeze({ id: 'l3-barrel-1', type: 'circle', kind: 'barrel', x: 450, y: 235, radius: 16 }),
                Object.freeze({ id: 'l3-hazard-w', type: 'rect', kind: 'hazard_barrier', x: 115, y: 345, width: 70, height: 22 }),
                Object.freeze({ id: 'l3-hazard-e', type: 'rect', kind: 'hazard_barrier', x: 715, y: 345, width: 70, height: 22 }),
                Object.freeze({ id: 'l3-trap-1', type: 'rect', kind: 'trap', x: 620, y: 430, width: 42, height: 32 })
            ]),
            movingObstacles: Object.freeze([
                Object.freeze({ id: 'l3-mover-1', type: 'rect', kind: 'armored_truck', width: 66, height: 30, startX: 250, startY: 205, endX: 650, endY: 205, speed: 95, lethal: false }),
                Object.freeze({ id: 'l3-mover-2', type: 'circle', kind: 'patrol_hazard', radius: 18, startX: 320, startY: 360, endX: 580, endY: 360, speed: 85, lethal: true }),
                Object.freeze({ id: 'l3-mover-3', type: 'circle', kind: 'patrol_hazard', radius: 17, startX: 760, startY: 160, endX: 760, endY: 290, speed: 75, lethal: true })
            ]),
            enemies: Object.freeze([
                Object.freeze({ id: 'l3-enemy-1', enemyType: 'GUARD', patrolPath: Object.freeze([{ x: 150, y: 92 }, { x: 410, y: 92 }]), speed: 95, rotationSpeed: 2.6, detectionRange: 235, suspicionRange: 280, fovRadians: Math.PI * 0.6, initialAngle: 0 }),
                Object.freeze({ id: 'l3-enemy-2', enemyType: 'SCOUT', patrolPath: Object.freeze([{ x: 490, y: 92 }, { x: 750, y: 92 }]), speed: 95, rotationSpeed: 2.6, detectionRange: 235, suspicionRange: 280, fovRadians: Math.PI * 0.6, initialAngle: Math.PI })
            ])
        }),
        Object.freeze({
            levelNumber: 4,
            name: 'SECTOR 04 // INDUSTRIAL BASE',
            displayName: 'Industrial Military Base',
            difficulty: 'Hard',
            playerStart: Object.freeze({ x: 450, y: 536, angle: -Math.PI / 2 }),
            checkpoints: Object.freeze([
                Object.freeze({ id: 'l4-cp-1', x: 330, y: 470, radius: 30, label: 'CP-1', respawnX: 330, respawnY: 470, respawnAngle: -Math.PI / 2, activated: false }),
                Object.freeze({ id: 'l4-cp-2', x: 760, y: 280, radius: 30, label: 'CP-2', respawnX: 760, respawnY: 280, respawnAngle: -Math.PI / 2, activated: false })
            ]),
            finishZone: Object.freeze({ x: 376, y: 42, width: 148, height: 34 }),
            staticObstacles: Object.freeze([
                Object.freeze({ id: 'l4-concrete-1', type: 'rect', kind: 'concrete', x: 200, y: 385, width: 96, height: 34 }),
                Object.freeze({ id: 'l4-concrete-2', type: 'rect', kind: 'concrete', x: 604, y: 385, width: 96, height: 34 }),
                Object.freeze({ id: 'l4-sandbag-1', type: 'rect', kind: 'sandbag', x: 375, y: 270, width: 150, height: 32 }),
                Object.freeze({ id: 'l4-container-w', type: 'rect', kind: 'container', x: 145, y: 185, width: 88, height: 38 }),
                Object.freeze({ id: 'l4-container-e', type: 'rect', kind: 'container', x: 667, y: 185, width: 88, height: 38 }),
                Object.freeze({ id: 'l4-rock-1', type: 'circle', kind: 'rock', x: 450, y: 165, radius: 26 })
            ]),
            dangerousObstacles: Object.freeze([
                Object.freeze({ id: 'l4-mine-1', type: 'circle', kind: 'landmine', x: 335, y: 345, radius: 14 }),
                Object.freeze({ id: 'l4-mine-2', type: 'circle', kind: 'landmine', x: 565, y: 345, radius: 14 }),
                Object.freeze({ id: 'l4-mine-3', type: 'circle', kind: 'landmine', x: 450, y: 420, radius: 14 }),
                Object.freeze({ id: 'l4-barrel-1', type: 'circle', kind: 'barrel', x: 275, y: 235, radius: 16 }),
                Object.freeze({ id: 'l4-barrel-2', type: 'circle', kind: 'barrel', x: 625, y: 235, radius: 16 }),
                Object.freeze({ id: 'l4-trap-1', type: 'rect', kind: 'trap', x: 130, y: 455, width: 42, height: 32 }),
                Object.freeze({ id: 'l4-hazard-1', type: 'rect', kind: 'hazard_barrier', x: 715, y: 455, width: 72, height: 22 })
            ]),
            movingObstacles: Object.freeze([
                Object.freeze({ id: 'l4-mover-1', type: 'rect', kind: 'armored_truck', width: 66, height: 30, startX: 220, startY: 325, endX: 680, endY: 325, speed: 105, lethal: false }),
                Object.freeze({ id: 'l4-mover-2', type: 'circle', kind: 'patrol_hazard', radius: 18, startX: 250, startY: 135, endX: 650, endY: 135, speed: 95, lethal: true }),
                Object.freeze({ id: 'l4-mover-3', type: 'circle', kind: 'patrol_hazard', radius: 17, startX: 120, startY: 250, endX: 120, endY: 365, speed: 80, lethal: true })
            ]),
            enemies: Object.freeze([
                Object.freeze({ id: 'l4-enemy-1', enemyType: 'GUARD', patrolPath: Object.freeze([{ x: 150, y: 86 }, { x: 400, y: 86 }]), speed: 102, rotationSpeed: 2.7, detectionRange: 250, suspicionRange: 295, fovRadians: Math.PI * 0.62, initialAngle: 0 }),
                Object.freeze({ id: 'l4-enemy-2', enemyType: 'HEAVY', patrolPath: Object.freeze([{ x: 500, y: 86 }, { x: 750, y: 86 }]), speed: 102, rotationSpeed: 2.7, detectionRange: 250, suspicionRange: 295, fovRadians: Math.PI * 0.62, initialAngle: Math.PI }),
                Object.freeze({ id: 'l4-enemy-3', enemyType: 'SCOUT', patrolPath: Object.freeze([{ x: 260, y: 245 }, { x: 260, y: 360 }]), speed: 96, rotationSpeed: 2.6, detectionRange: 235, suspicionRange: 280, fovRadians: Math.PI * 0.6, initialAngle: Math.PI / 2 })
            ])
        }),
        Object.freeze({
            levelNumber: 5,
            name: 'SECTOR 05 // IRON CITADEL',
            displayName: 'Fortified Enemy Stronghold',
            difficulty: 'Very Hard',
            playerStart: Object.freeze({ x: 450, y: 536, angle: -Math.PI / 2 }),
            checkpoints: Object.freeze([
                Object.freeze({ id: 'l5-cp-1', x: 450, y: 455, radius: 30, label: 'CP-1', respawnX: 450, respawnY: 455, respawnAngle: -Math.PI / 2, activated: false }),
                Object.freeze({ id: 'l5-cp-2', x: 450, y: 320, radius: 30, label: 'CP-2', respawnX: 450, respawnY: 320, respawnAngle: -Math.PI / 2, activated: false }),
                Object.freeze({ id: 'l5-cp-3', x: 450, y: 145, radius: 30, label: 'CP-3', respawnX: 450, respawnY: 145, respawnAngle: -Math.PI / 2, activated: false })
            ]),
            finishZone: Object.freeze({ x: 376, y: 42, width: 148, height: 34 }),
            staticObstacles: Object.freeze([
                Object.freeze({ id: 'l5-concrete-1', type: 'rect', kind: 'concrete', x: 220, y: 390, width: 92, height: 32 }),
                Object.freeze({ id: 'l5-concrete-2', type: 'rect', kind: 'concrete', x: 588, y: 390, width: 92, height: 32 }),
                Object.freeze({ id: 'l5-container-1', type: 'rect', kind: 'container', x: 150, y: 220, width: 96, height: 36 }),
                Object.freeze({ id: 'l5-container-2', type: 'rect', kind: 'container', x: 654, y: 220, width: 96, height: 36 }),
                Object.freeze({ id: 'l5-sandbag-c', type: 'rect', kind: 'sandbag', x: 392, y: 265, width: 116, height: 34 }),
                Object.freeze({ id: 'l5-wreck-1', type: 'rect', kind: 'wreck', x: 315, y: 155, width: 54, height: 42 }),
                Object.freeze({ id: 'l5-rock-1', type: 'circle', kind: 'rock', x: 560, y: 175, radius: 26 })
            ]),
            dangerousObstacles: Object.freeze([
                Object.freeze({ id: 'l5-mine-1', type: 'circle', kind: 'landmine', x: 360, y: 345, radius: 14 }),
                Object.freeze({ id: 'l5-mine-2', type: 'circle', kind: 'landmine', x: 540, y: 345, radius: 14 }),
                Object.freeze({ id: 'l5-mine-3', type: 'circle', kind: 'landmine', x: 450, y: 375, radius: 14 }),
                Object.freeze({ id: 'l5-barrel-1', type: 'circle', kind: 'barrel', x: 295, y: 280, radius: 16 }),
                Object.freeze({ id: 'l5-barrel-2', type: 'circle', kind: 'barrel', x: 605, y: 280, radius: 16 }),
                Object.freeze({ id: 'l5-trap-1', type: 'rect', kind: 'trap', x: 145, y: 455, width: 44, height: 32 }),
                Object.freeze({ id: 'l5-trap-2', type: 'rect', kind: 'trap', x: 710, y: 455, width: 44, height: 32 }),
                Object.freeze({ id: 'l5-hazard-1', type: 'rect', kind: 'hazard_barrier', x: 412, y: 195, width: 76, height: 22 })
            ]),
            movingObstacles: Object.freeze([
                Object.freeze({ id: 'l5-mover-1', type: 'rect', kind: 'armored_truck', width: 66, height: 30, startX: 200, startY: 325, endX: 700, endY: 325, speed: 118, lethal: false }),
                Object.freeze({ id: 'l5-mover-2', type: 'circle', kind: 'patrol_hazard', radius: 18, startX: 195, startY: 130, endX: 705, endY: 130, speed: 110, lethal: true }),
                Object.freeze({ id: 'l5-mover-3', type: 'circle', kind: 'patrol_hazard', radius: 17, startX: 120, startY: 270, endX: 120, endY: 370, speed: 90, lethal: true }),
                Object.freeze({ id: 'l5-mover-4', type: 'circle', kind: 'patrol_hazard', radius: 17, startX: 780, startY: 270, endX: 780, endY: 370, speed: 90, lethal: true })
            ]),
            enemies: Object.freeze([
                Object.freeze({ id: 'l5-enemy-1', enemyType: 'HEAVY', patrolPath: Object.freeze([{ x: 135, y: 84 }, { x: 390, y: 84 }]), speed: 110, rotationSpeed: 2.8, detectionRange: 265, suspicionRange: 310, fovRadians: Math.PI * 0.65, initialAngle: 0 }),
                Object.freeze({ id: 'l5-enemy-2', enemyType: 'HEAVY', patrolPath: Object.freeze([{ x: 510, y: 84 }, { x: 765, y: 84 }]), speed: 110, rotationSpeed: 2.8, detectionRange: 265, suspicionRange: 310, fovRadians: Math.PI * 0.65, initialAngle: Math.PI }),
                Object.freeze({ id: 'l5-enemy-3', enemyType: 'GUARD', patrolPath: Object.freeze([{ x: 255, y: 230 }, { x: 255, y: 360 }]), speed: 105, rotationSpeed: 2.7, detectionRange: 245, suspicionRange: 290, fovRadians: Math.PI * 0.62, initialAngle: Math.PI / 2 }),
                Object.freeze({ id: 'l5-enemy-4', enemyType: 'SCOUT', patrolPath: Object.freeze([{ x: 645, y: 230 }, { x: 645, y: 360 }]), speed: 105, rotationSpeed: 2.7, detectionRange: 245, suspicionRange: 290, fovRadians: Math.PI * 0.62, initialAngle: Math.PI / 2 })
            ])
        })
    ]),

    DEFAULT_SETTINGS: Object.freeze({
        soundEnabled: true,
        muted: false,
        masterVolume: 0.8,
        effectsVolume: 0.9,
        musicVolume: 0.28,
        musicEnabled: true,
        showGrid: true,
        targetFps: 60,
        difficulty: 'standard'
    }),

    INPUT: Object.freeze({
        CONTROLS: Object.freeze({
            FORWARD: Object.freeze(['KeyW', 'ArrowUp']),
            BACKWARD: Object.freeze(['KeyS', 'ArrowDown']),
            TURN_LEFT: Object.freeze(['KeyA', 'ArrowLeft']),
            TURN_RIGHT: Object.freeze(['KeyD', 'ArrowRight']),
            ACTION: Object.freeze(['Space'])
        }),
        PREVENT_DEFAULT_CODES: Object.freeze([
            'ArrowUp',
            'ArrowDown',
            'ArrowLeft',
            'ArrowRight',
            'Space'
        ])
    })
});
