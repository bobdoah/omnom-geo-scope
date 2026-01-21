/**
 * Omnium Bike Geometry Data
 *
 * Sources:
 * - https://omniumcargo.com/cargo-wifi-geometry/
 * - https://geometrygeeks.bike/bike/omnium-cargo-wifi-2020/
 * - https://geometrygeeks.bike/bike/omnium-mini-max-wifi-2020/
 *
 * Note: Some values are calculated/estimated based on available data
 * and standard bicycle geometry principles.
 */

const GEOMETRY_DATA = {
    cargo: {
        name: "Cargo WiFi V3",
        description: "Full-size cargo bike with longer wheelbase",
        rearWheel: 622, // 700c ISO diameter
        frontWheel: 406, // 20" ISO diameter
        stockTyreWidth: 55, // mm
        maxTyreWidth: 55, // mm with mudguards
        sizes: {
            XS: {
                stack: 544,
                reach: 349,
                seatTube: 495,  // Seat tube length (c-t)
                topTubeEffective: 540,
                headTubeLength: 150,
                headTubeAngle: 71.5,
                seatTubeAngle: 74,
                chainstay: 435,
                bbDrop: 70,     // BB drop from axle line
                bbHeight: 315,  // From ground (with stock tyres)
                wheelbase: 1180,
                forkRake: 45,
                standover: 720, // Estimated
                riderHeightMin: 155,
                riderHeightMax: 165
            },
            S: {
                stack: 568,
                reach: 356,
                seatTube: 520,
                topTubeEffective: 575,
                headTubeLength: 170,
                headTubeAngle: 71.5,
                seatTubeAngle: 74,
                chainstay: 435,
                bbDrop: 70,
                bbHeight: 315,
                wheelbase: 1210,
                forkRake: 45,
                standover: 760,
                riderHeightMin: 165,
                riderHeightMax: 175
            },
            M: {
                stack: 592,
                reach: 373,
                seatTube: 545,
                topTubeEffective: 600,
                headTubeLength: 190,
                headTubeAngle: 72,
                seatTubeAngle: 73.5,
                chainstay: 435,
                bbDrop: 56.5,
                bbHeight: 328.5,
                wheelbase: 1235,
                forkRake: 45,
                standover: 800,
                riderHeightMin: 175,
                riderHeightMax: 185
            },
            L: {
                stack: 618,
                reach: 393,
                seatTube: 570,
                topTubeEffective: 645,
                headTubeLength: 210,
                headTubeAngle: 72,
                seatTubeAngle: 73.5,
                chainstay: 435,
                bbDrop: 56.5,
                bbHeight: 328.5,
                wheelbase: 1280,
                forkRake: 45,
                standover: 840,
                riderHeightMin: 185,
                riderHeightMax: 195
            },
            XL: {
                stack: 628,
                reach: 414,
                seatTube: 600,
                topTubeEffective: 670,
                headTubeLength: 230,
                headTubeAngle: 72,
                seatTubeAngle: 73,
                chainstay: 435,
                bbDrop: 56.5,
                bbHeight: 328.5,
                wheelbase: 1310,
                forkRake: 45,
                standover: 870,
                riderHeightMin: 195,
                riderHeightMax: 205
            }
        }
    },
    minimax: {
        name: "Mini-Max WiFi V3",
        description: "Compact cargo bike with shorter wheelbase",
        rearWheel: 622, // 700c ISO diameter
        frontWheel: 406, // 20" ISO diameter
        stockTyreWidth: 55, // mm
        maxTyreWidth: 55, // mm with mudguards
        sizes: {
            XS: {
                stack: 544,
                reach: 349,
                seatTube: 495,
                topTubeEffective: 530,
                headTubeLength: 145,
                headTubeAngle: 71,
                seatTubeAngle: 74.5,
                chainstay: 430,
                bbDrop: 70,
                bbHeight: 315,
                wheelbase: 1050,
                forkRake: 45,
                standover: 710,
                riderHeightMin: 155,
                riderHeightMax: 165
            },
            S: {
                stack: 568,
                reach: 356,
                seatTube: 520,
                topTubeEffective: 560,
                headTubeLength: 165,
                headTubeAngle: 71,
                seatTubeAngle: 74.5,
                chainstay: 430,
                bbDrop: 70,
                bbHeight: 315,
                wheelbase: 1080,
                forkRake: 45,
                standover: 750,
                riderHeightMin: 165,
                riderHeightMax: 175
            },
            M: {
                stack: 582,
                reach: 375,
                seatTube: 545,
                topTubeEffective: 585,
                headTubeLength: 180,
                headTubeAngle: 71.5,
                seatTubeAngle: 74,
                chainstay: 430,
                bbDrop: 60,
                bbHeight: 325,
                wheelbase: 1105,
                forkRake: 45,
                standover: 785,
                riderHeightMin: 175,
                riderHeightMax: 185
            },
            L: {
                stack: 607,
                reach: 393,
                seatTube: 570,
                topTubeEffective: 625,
                headTubeLength: 200,
                headTubeAngle: 71.5,
                seatTubeAngle: 74,
                chainstay: 430,
                bbDrop: 60,
                bbHeight: 325,
                wheelbase: 1145,
                forkRake: 45,
                standover: 825,
                riderHeightMin: 185,
                riderHeightMax: 195
            },
            XL: {
                stack: 648,
                reach: 413,
                seatTube: 600,
                topTubeEffective: 660,
                headTubeLength: 225,
                headTubeAngle: 71.5,
                seatTubeAngle: 73.5,
                chainstay: 430,
                bbDrop: 60,
                bbHeight: 325,
                wheelbase: 1180,
                forkRake: 45,
                standover: 860,
                riderHeightMin: 195,
                riderHeightMax: 205
            }
        }
    }
};

/**
 * Standard component data for calculations
 */
const COMPONENT_DATA = {
    // Common tyre sizes (width in mm)
    tyres: {
        '700x28': { width: 28, radius: 339 },
        '700x32': { width: 32, radius: 341 },
        '700x35': { width: 35, radius: 343 },
        '700x38': { width: 38, radius: 345 },
        '700x40': { width: 40, radius: 346 },
        '700x42': { width: 42, radius: 347 },
        '700x45': { width: 45, radius: 349 },
        '700x50': { width: 50, radius: 352 },
        '700x55': { width: 55, radius: 355 }, // Stock
        '700x60': { width: 60, radius: 358 },
        '20x1.5': { width: 38, radius: 228 },
        '20x2.0': { width: 50, radius: 234 },
        '20x2.15': { width: 55, radius: 237 }, // Stock front
        '20x2.35': { width: 60, radius: 242 }
    },

    // Common crank lengths
    crankLengths: [150, 155, 160, 165, 167.5, 170, 172.5, 175, 177.5, 180],

    // Q-factor (stance width) - Omnium uses 145mm
    qFactor: 145
};

/**
 * Calculate dynamic geometry values based on component choices
 */
function calculateDynamicGeometry(model, size, rearTyreWidth, frontTyreWidth, crankLength) {
    const baseGeometry = GEOMETRY_DATA[model].sizes[size];
    const modelData = GEOMETRY_DATA[model];

    // Calculate actual tyre radii based on ISO bead diameter + tyre width
    // Radius = (ISO diameter / 2) + tyre width
    const rearTyreRadius = (modelData.rearWheel / 2) + rearTyreWidth;
    const frontTyreRadius = (modelData.frontWheel / 2) + frontTyreWidth;

    // Stock tyre radii for comparison
    const stockRearRadius = (modelData.rearWheel / 2) + modelData.stockTyreWidth;
    const stockFrontRadius = (modelData.frontWheel / 2) + modelData.stockTyreWidth;

    // Height difference from stock
    const rearHeightDiff = rearTyreRadius - stockRearRadius;
    const frontHeightDiff = frontTyreRadius - stockFrontRadius;

    // Adjusted BB height (changes with tyre size)
    const adjustedBBHeight = baseGeometry.bbHeight + rearHeightDiff;

    // Ground clearance at pedal (BB height - crank length)
    const pedalClearance = adjustedBBHeight - crankLength;

    // Lean angle before pedal strike (approximate)
    // Using simplified calculation: arcsin(pedal_clearance / (crank_length + pedal_width/2))
    const pedalWidth = 100; // Approximate pedal platform width
    const effectiveRadius = crankLength + pedalWidth / 2;
    const maxLeanAngle = Math.asin(pedalClearance / effectiveRadius) * (180 / Math.PI);

    // Standover (adjusted for tyre size changes)
    // Standover changes roughly proportionally to rear axle height change
    const adjustedStandover = baseGeometry.standover + rearHeightDiff;

    // Stack adjustment (changes with tyre height difference between front and rear)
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

/**
 * Check standover clearance for a given rider inseam
 */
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

/**
 * Check pedal/ground clearance
 */
function checkPedalClearance(pedalClearance) {
    return {
        clearance: pedalClearance,
        status: pedalClearance >= 100 ? 'good' : pedalClearance >= 70 ? 'warning' : 'danger',
        message: pedalClearance >= 100 ? 'Good clearance' :
                 pedalClearance >= 70 ? 'Low - careful on corners' :
                 'Very low - risk of pedal strike'
    };
}
