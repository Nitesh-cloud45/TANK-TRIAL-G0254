/**
 * TANK TRIAL (G0254)
 * Global game configuration and default settings.
 */

const GAME_CONFIG = Object.freeze({
    GAME_TITLE: 'TANK TRIAL',
    GAME_ID: 'G0254',
    PHASE_LABEL: 'PHASE 9 // COLLISION DETECTION',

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
            steelDark: '#343934'
        }),
        LAYOUT: Object.freeze([
            Object.freeze({ id: 'barrier-west-1', type: 'rect', x: 185, y: 270, width: 96, height: 34 }),
            Object.freeze({ id: 'barrier-east-1', type: 'rect', x: 615, y: 210, width: 96, height: 34 }),
            Object.freeze({ id: 'block-north-west', type: 'rect', x: 315, y: 120, width: 64, height: 42 }),
            Object.freeze({ id: 'boulder-north-east', type: 'circle', x: 565, y: 145, radius: 26 }),
            Object.freeze({ id: 'boulder-west-2', type: 'circle', x: 255, y: 425, radius: 24 }),
            Object.freeze({ id: 'crate-east-2', type: 'rect', x: 625, y: 375, width: 54, height: 54 }),
            Object.freeze({ id: 'boulder-east-2', type: 'circle', x: 715, y: 405, radius: 22 })
        ])
    }),

    DEFAULT_SETTINGS: Object.freeze({
        soundEnabled: true,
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
