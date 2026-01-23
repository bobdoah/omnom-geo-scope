/**
 * Bike Definitions
 *
 * Each bike has SVG path data that represents its silhouette,
 * along with reference points for alignment and scaling.
 *
 * The coordinate system uses the rear wheel contact point as origin (0,0)
 * with Y increasing upward and X increasing forward (toward front of bike).
 * All measurements in mm.
 */

const BIKE_SILHOUETTES = {
    // Omnium Mini-Max - compact cargo bike
    'omnium-minimax': {
        name: 'Omnium Mini-Max',
        manufacturer: 'Omnium',
        type: 'cargo',
        // Reference dimensions for the silhouette (from size M)
        refWheelbase: 1105,
        refBBHeight: 325,
        refRearWheel: 622,  // ISO diameter
        refFrontWheel: 406, // ISO diameter
        refTyreWidth: 55,
        // The SVG path is drawn at 1:1 scale (mm) with rear axle at origin
        // This is a detailed silhouette of the Mini-Max frame
        framePath: `
            M 0 0
            L -30 60
            L -50 180
            Q -45 280 -20 350
            L 20 430
            Q 60 480 100 500
            L 200 520
            L 280 540
            Q 350 560 400 570
            L 500 570
            L 580 560
            L 650 530
            L 700 480
            L 750 420
            L 780 350
            L 800 280
            L 810 200
            L 800 120
            L 780 60
            L 750 20
            L 720 0
        `,
        // Simplified frame tubes for geometric rendering
        frameGeometry: {
            // All points relative to rear axle at (0, rearWheelRadius)
            // Positive X = forward, Positive Y = up
            tubes: [
                // Chainstay
                { from: 'rearAxle', to: 'bb', width: 3 },
                // Seat tube
                { from: 'bb', to: 'seatTop', width: 3 },
                // Seat stays
                { from: 'seatStayJunction', to: 'rearAxle', width: 2 },
                // Down tube / backbone (distinctive curved Omnium shape)
                { from: 'bb', to: 'backboneMid', width: 4, curve: true },
                { from: 'backboneMid', to: 'htBottom', width: 4 },
                // Top tube
                { from: 'topTubeStart', to: 'htTop', width: 3 },
                // Head tube
                { from: 'htTop', to: 'htBottom', width: 5 },
                // Fork
                { from: 'htBottom', to: 'frontAxle', width: 3 }
            ]
        },
        // Color theme
        defaultColor: '#1a1a1a'
    },

    // Omnium Cargo - full size cargo bike
    'omnium-cargo': {
        name: 'Omnium Cargo',
        manufacturer: 'Omnium',
        type: 'cargo',
        refWheelbase: 1235,
        refBBHeight: 328.5,
        refRearWheel: 622,
        refFrontWheel: 406,
        refTyreWidth: 55,
        frameGeometry: {
            tubes: [
                { from: 'rearAxle', to: 'bb', width: 3 },
                { from: 'bb', to: 'seatTop', width: 3 },
                { from: 'seatStayJunction', to: 'rearAxle', width: 2 },
                { from: 'bb', to: 'backboneMid', width: 4, curve: true },
                { from: 'backboneMid', to: 'htBottom', width: 4 },
                { from: 'topTubeStart', to: 'htTop', width: 3 },
                { from: 'htTop', to: 'htBottom', width: 5 },
                { from: 'htBottom', to: 'frontAxle', width: 3 }
            ]
        },
        defaultColor: '#1a1a1a'
    }
};

/**
 * Omnium Bike Geometry Data
 * Sourced from official specs and geometry databases
 */
const GEOMETRY_DATA = {
    minimax: {
        id: 'omnium-minimax',
        name: "Mini-Max WiFi V3",
        manufacturer: 'Omnium',
        description: "Compact cargo bike with shorter wheelbase",
        category: 'cargo',
        rearWheel: 622,
        frontWheel: 406,
        stockTyreWidth: 55,
        maxTyreWidth: 55,
        sizes: {
            XS: {
                stack: 544, reach: 349, seatTube: 495,
                topTubeEffective: 530, headTubeLength: 145,
                headTubeAngle: 71, seatTubeAngle: 74.5,
                chainstay: 430, bbDrop: 70, bbHeight: 315,
                wheelbase: 1050, forkRake: 45, standover: 710,
                riderHeightMin: 155, riderHeightMax: 165
            },
            S: {
                stack: 568, reach: 356, seatTube: 520,
                topTubeEffective: 560, headTubeLength: 165,
                headTubeAngle: 71, seatTubeAngle: 74.5,
                chainstay: 430, bbDrop: 70, bbHeight: 315,
                wheelbase: 1080, forkRake: 45, standover: 750,
                riderHeightMin: 165, riderHeightMax: 175
            },
            M: {
                stack: 582, reach: 375, seatTube: 545,
                topTubeEffective: 585, headTubeLength: 180,
                headTubeAngle: 71.5, seatTubeAngle: 74,
                chainstay: 430, bbDrop: 60, bbHeight: 325,
                wheelbase: 1105, forkRake: 45, standover: 785,
                riderHeightMin: 175, riderHeightMax: 185
            },
            L: {
                stack: 607, reach: 393, seatTube: 570,
                topTubeEffective: 625, headTubeLength: 200,
                headTubeAngle: 71.5, seatTubeAngle: 74,
                chainstay: 430, bbDrop: 60, bbHeight: 325,
                wheelbase: 1145, forkRake: 45, standover: 825,
                riderHeightMin: 185, riderHeightMax: 195
            },
            XL: {
                stack: 648, reach: 413, seatTube: 600,
                topTubeEffective: 660, headTubeLength: 225,
                headTubeAngle: 71.5, seatTubeAngle: 73.5,
                chainstay: 430, bbDrop: 60, bbHeight: 325,
                wheelbase: 1180, forkRake: 45, standover: 860,
                riderHeightMin: 195, riderHeightMax: 205
            }
        }
    },
    cargo: {
        id: 'omnium-cargo',
        name: "Cargo WiFi V3",
        manufacturer: 'Omnium',
        description: "Full-size cargo bike with longer wheelbase",
        category: 'cargo',
        rearWheel: 622,
        frontWheel: 406,
        stockTyreWidth: 55,
        maxTyreWidth: 55,
        sizes: {
            XS: {
                stack: 544, reach: 349, seatTube: 495,
                topTubeEffective: 540, headTubeLength: 150,
                headTubeAngle: 71.5, seatTubeAngle: 74,
                chainstay: 435, bbDrop: 70, bbHeight: 315,
                wheelbase: 1180, forkRake: 45, standover: 720,
                riderHeightMin: 155, riderHeightMax: 165
            },
            S: {
                stack: 568, reach: 356, seatTube: 520,
                topTubeEffective: 575, headTubeLength: 170,
                headTubeAngle: 71.5, seatTubeAngle: 74,
                chainstay: 435, bbDrop: 70, bbHeight: 315,
                wheelbase: 1210, forkRake: 45, standover: 760,
                riderHeightMin: 165, riderHeightMax: 175
            },
            M: {
                stack: 592, reach: 373, seatTube: 545,
                topTubeEffective: 600, headTubeLength: 190,
                headTubeAngle: 72, seatTubeAngle: 73.5,
                chainstay: 435, bbDrop: 56.5, bbHeight: 328.5,
                wheelbase: 1235, forkRake: 45, standover: 800,
                riderHeightMin: 175, riderHeightMax: 185
            },
            L: {
                stack: 618, reach: 393, seatTube: 570,
                topTubeEffective: 645, headTubeLength: 210,
                headTubeAngle: 72, seatTubeAngle: 73.5,
                chainstay: 435, bbDrop: 56.5, bbHeight: 328.5,
                wheelbase: 1280, forkRake: 45, standover: 840,
                riderHeightMin: 185, riderHeightMax: 195
            },
            XL: {
                stack: 628, reach: 414, seatTube: 600,
                topTubeEffective: 670, headTubeLength: 230,
                headTubeAngle: 72, seatTubeAngle: 73,
                chainstay: 435, bbDrop: 56.5, bbHeight: 328.5,
                wheelbase: 1310, forkRake: 45, standover: 870,
                riderHeightMin: 195, riderHeightMax: 205
            }
        }
    }
};

/**
 * Future bikes can be added here following the same structure
 * Example structure for a different bike:
 *
 * 'urban-arrow-family': {
 *     id: 'urban-arrow-family',
 *     name: 'Urban Arrow Family',
 *     manufacturer: 'Urban Arrow',
 *     category: 'cargo',
 *     rearWheel: 622,
 *     frontWheel: 507,  // 24"
 *     ...
 * }
 */

/**
 * Calculate dynamic geometry based on component choices
 */
function calculateDynamicGeometry(model, size, rearTyreWidth, frontTyreWidth, crankLength) {
    const baseGeometry = GEOMETRY_DATA[model].sizes[size];
    const modelData = GEOMETRY_DATA[model];

    const rearTyreRadius = (modelData.rearWheel / 2) + rearTyreWidth;
    const frontTyreRadius = (modelData.frontWheel / 2) + frontTyreWidth;

    const stockRearRadius = (modelData.rearWheel / 2) + modelData.stockTyreWidth;
    const stockFrontRadius = (modelData.frontWheel / 2) + modelData.stockTyreWidth;

    const rearHeightDiff = rearTyreRadius - stockRearRadius;
    const frontHeightDiff = frontTyreRadius - stockFrontRadius;

    const adjustedBBHeight = baseGeometry.bbHeight + rearHeightDiff;
    const pedalClearance = adjustedBBHeight - crankLength;

    const pedalWidth = 100;
    const effectiveRadius = crankLength + pedalWidth / 2;
    const maxLeanAngle = Math.asin(Math.min(1, pedalClearance / effectiveRadius)) * (180 / Math.PI);

    const adjustedStandover = baseGeometry.standover + rearHeightDiff;
    const stackAdjustment = frontHeightDiff - rearHeightDiff;
    const adjustedStack = baseGeometry.stack + stackAdjustment;

    return {
        ...baseGeometry,
        rearTyreRadius,
        frontTyreRadius,
        rearTyreWidth,
        frontTyreWidth,
        crankLength,
        adjustedBBHeight,
        pedalClearance,
        maxLeanAngle: Math.max(0, maxLeanAngle),
        adjustedStandover,
        adjustedStack,
        heightChangeFromStock: rearHeightDiff
    };
}

function checkStandoverClearance(standover, riderInseam) {
    const clearance = riderInseam - standover;
    return {
        clearance,
        status: clearance >= 50 ? 'good' : clearance >= 20 ? 'warning' : 'danger',
        message: clearance >= 50 ? 'Good clearance' :
                 clearance >= 20 ? 'Tight clearance' :
                 clearance >= 0 ? 'Very tight!' : 'Insufficient clearance'
    };
}

function checkPedalClearance(pedalClearance) {
    return {
        clearance: pedalClearance,
        status: pedalClearance >= 100 ? 'good' : pedalClearance >= 70 ? 'warning' : 'danger',
        message: pedalClearance >= 100 ? 'Good clearance' :
                 pedalClearance >= 70 ? 'Low - careful on corners' :
                 'Very low - risk of pedal strike'
    };
}

/**
 * Get list of available bikes for the UI
 */
function getAvailableBikes() {
    return Object.entries(GEOMETRY_DATA).map(([key, data]) => ({
        id: key,
        name: data.name,
        manufacturer: data.manufacturer,
        sizes: Object.keys(data.sizes)
    }));
}
