/**
 * Omnium Geometry Visualizer - Main Application
 */

class OmniumVisualizer {
    constructor() {
        this.renderer = new BikeRenderer(document.getElementById('bikeCanvas'), {
            scale: 0.45,
            groundY: 500,
            offsetX: 300
        });

        this.state = {
            showCargo: true,
            showMinimax: true,
            cargoSize: 'M',
            minimaxSize: 'M',
            rearTyreSize: 55,
            frontTyreSize: 55,
            crankLength: 170,
            riderInseam: 820,
            showMeasurements: true,
            alignMode: 'bb'
        };

        this.init();
    }

    init() {
        this.bindEvents();
        this.update();
    }

    bindEvents() {
        // Model toggles
        document.getElementById('showCargo').addEventListener('change', (e) => {
            this.state.showCargo = e.target.checked;
            this.update();
        });

        document.getElementById('showMinimax').addEventListener('change', (e) => {
            this.state.showMinimax = e.target.checked;
            this.update();
        });

        // Size selectors
        document.getElementById('cargoSize').addEventListener('change', (e) => {
            this.state.cargoSize = e.target.value;
            this.update();
        });

        document.getElementById('minimaxSize').addEventListener('change', (e) => {
            this.state.minimaxSize = e.target.value;
            this.update();
        });

        // Component inputs
        document.getElementById('rearTyreSize').addEventListener('input', (e) => {
            this.state.rearTyreSize = parseInt(e.target.value) || 55;
            this.update();
        });

        document.getElementById('frontTyreSize').addEventListener('input', (e) => {
            this.state.frontTyreSize = parseInt(e.target.value) || 55;
            this.update();
        });

        document.getElementById('crankLength').addEventListener('input', (e) => {
            this.state.crankLength = parseFloat(e.target.value) || 170;
            this.update();
        });

        document.getElementById('riderInseam').addEventListener('input', (e) => {
            this.state.riderInseam = parseInt(e.target.value) || 820;
            this.update();
        });

        // View controls
        document.getElementById('resetView').addEventListener('click', () => {
            this.state.alignMode = 'bb';
            this.renderer.setAlignMode('bb');
            this.update();
            this.updateAlignButtons();
        });

        document.getElementById('toggleMeasurements').addEventListener('click', (e) => {
            this.state.showMeasurements = !this.state.showMeasurements;
            e.target.classList.toggle('active', this.state.showMeasurements);
            this.renderer.toggleMeasurements(this.state.showMeasurements);
            this.update();
        });

        document.getElementById('alignBB').addEventListener('click', () => {
            this.state.alignMode = 'bb';
            this.renderer.setAlignMode('bb');
            this.update();
            this.updateAlignButtons();
        });

        document.getElementById('alignFront').addEventListener('click', () => {
            this.state.alignMode = 'front';
            this.renderer.setAlignMode('front');
            this.update();
            this.updateAlignButtons();
        });
    }

    updateAlignButtons() {
        document.getElementById('alignBB').classList.toggle('active', this.state.alignMode === 'bb');
        document.getElementById('alignFront').classList.toggle('active', this.state.alignMode === 'front');
    }

    update() {
        // Calculate geometry for both models
        const cargoGeometry = calculateDynamicGeometry(
            'cargo',
            this.state.cargoSize,
            this.state.rearTyreSize,
            this.state.frontTyreSize,
            this.state.crankLength
        );

        const minimaxGeometry = calculateDynamicGeometry(
            'minimax',
            this.state.minimaxSize,
            this.state.rearTyreSize,
            this.state.frontTyreSize,
            this.state.crankLength
        );

        // Clear and render bikes
        this.renderer.clearGroup('cargoGroup');
        this.renderer.clearGroup('minimaxGroup');

        // Calculate offsets for alignment
        let cargoOffset = 0;
        let minimaxOffset = 0;

        if (this.state.showCargo && this.state.showMinimax) {
            if (this.state.alignMode === 'front') {
                // Align at front wheel - offset based on wheelbase difference
                const wheelbaseDiff = cargoGeometry.wheelbase - minimaxGeometry.wheelbase;
                minimaxOffset = wheelbaseDiff * this.renderer.scale;
            }
            // For 'bb' alignment, both offsets stay at 0
        }

        // Render bikes
        if (this.state.showCargo) {
            this.renderer.renderBike('cargoGroup', cargoGeometry, 'cargo',
                                     GEOMETRY_DATA.cargo, cargoOffset);
        }

        if (this.state.showMinimax) {
            this.renderer.renderBike('minimaxGroup', minimaxGeometry, 'minimax',
                                     GEOMETRY_DATA.minimax, minimaxOffset);
        }

        // Update data panels
        this.updateDataPanel('cargo', cargoGeometry);
        this.updateDataPanel('minimax', minimaxGeometry);
        this.updateComparison(cargoGeometry, minimaxGeometry);

        // Update size labels
        document.getElementById('cargoSizeLabel').textContent = this.state.cargoSize;
        document.getElementById('minimaxSizeLabel').textContent = this.state.minimaxSize;
    }

    updateDataPanel(model, geometry) {
        const geometryTable = document.getElementById(`${model}Geometry`);
        const clearanceInfo = document.getElementById(`${model}Clearance`);

        // Geometry measurements
        geometryTable.innerHTML = `
            <div class="row"><span class="label">Stack</span><span class="value">${Math.round(geometry.adjustedStack)} mm</span></div>
            <div class="row"><span class="label">Reach</span><span class="value">${geometry.reach} mm</span></div>
            <div class="row"><span class="label">Top Tube (eff)</span><span class="value">${geometry.topTubeEffective} mm</span></div>
            <div class="row"><span class="label">Seat Tube</span><span class="value">${geometry.seatTube} mm</span></div>
            <div class="row"><span class="label">Head Tube</span><span class="value">${geometry.headTubeLength} mm</span></div>
            <div class="row"><span class="label">Head Angle</span><span class="value">${geometry.headTubeAngle}°</span></div>
            <div class="row"><span class="label">Seat Angle</span><span class="value">${geometry.seatTubeAngle}°</span></div>
            <div class="row"><span class="label">Chainstay</span><span class="value">${geometry.chainstay} mm</span></div>
            <div class="row"><span class="label">Wheelbase</span><span class="value">${geometry.wheelbase} mm</span></div>
            <div class="row"><span class="label">BB Drop</span><span class="value">${geometry.bbDrop} mm</span></div>
        `;

        // Clearance information
        const standoverCheck = checkStandoverClearance(geometry.adjustedStandover, this.state.riderInseam);
        const pedalCheck = checkPedalClearance(geometry.pedalClearance);

        clearanceInfo.innerHTML = `
            <h4>Clearances (with current settings)</h4>
            <div class="clearance-item">
                <span class="label">BB Height</span>
                <span class="value">${Math.round(geometry.adjustedBBHeight)} mm</span>
            </div>
            <div class="clearance-item">
                <span class="label">Standover Height</span>
                <span class="value">${Math.round(geometry.adjustedStandover)} mm</span>
            </div>
            <div class="clearance-item">
                <span class="label">Standover Clearance</span>
                <span class="value ${standoverCheck.status}">${Math.round(standoverCheck.clearance)} mm</span>
            </div>
            <div class="clearance-item">
                <span class="label">Pedal Clearance</span>
                <span class="value ${pedalCheck.status}">${Math.round(geometry.pedalClearance)} mm</span>
            </div>
            <div class="clearance-item">
                <span class="label">Max Lean Angle</span>
                <span class="value ${geometry.maxLeanAngle > 30 ? 'good' : geometry.maxLeanAngle > 20 ? 'warning' : 'danger'}">${geometry.maxLeanAngle.toFixed(1)}°</span>
            </div>
            ${geometry.heightChangeFromStock !== 0 ? `
            <div class="clearance-item">
                <span class="label">Height vs Stock</span>
                <span class="value">${geometry.heightChangeFromStock > 0 ? '+' : ''}${Math.round(geometry.heightChangeFromStock)} mm</span>
            </div>
            ` : ''}
        `;
    }

    updateComparison(cargoGeo, minimaxGeo) {
        const comparisonTable = document.getElementById('comparisonTable');

        if (!this.state.showCargo || !this.state.showMinimax) {
            comparisonTable.innerHTML = '<p style="color: #666; text-align: center; padding: 20px;">Enable both models to compare</p>';
            return;
        }

        const diff = (a, b) => {
            const d = a - b;
            if (Math.abs(d) < 0.5) return '<span class="diff">—</span>';
            const cls = d > 0 ? 'positive' : 'negative';
            return `<span class="diff ${cls}">${d > 0 ? '+' : ''}${Math.round(d)}</span>`;
        };

        comparisonTable.innerHTML = `
            <div class="row header">
                <span>Measurement</span>
                <span style="color: var(--cargo-color)">Cargo ${this.state.cargoSize}</span>
                <span style="color: var(--minimax-color)">Mini-Max ${this.state.minimaxSize}</span>
            </div>
            <div class="row">
                <span>Stack</span>
                <span>${Math.round(cargoGeo.adjustedStack)} mm</span>
                <span>${Math.round(minimaxGeo.adjustedStack)} mm ${diff(minimaxGeo.adjustedStack, cargoGeo.adjustedStack)}</span>
            </div>
            <div class="row">
                <span>Reach</span>
                <span>${cargoGeo.reach} mm</span>
                <span>${minimaxGeo.reach} mm ${diff(minimaxGeo.reach, cargoGeo.reach)}</span>
            </div>
            <div class="row">
                <span>Top Tube</span>
                <span>${cargoGeo.topTubeEffective} mm</span>
                <span>${minimaxGeo.topTubeEffective} mm ${diff(minimaxGeo.topTubeEffective, cargoGeo.topTubeEffective)}</span>
            </div>
            <div class="row">
                <span>Wheelbase</span>
                <span>${cargoGeo.wheelbase} mm</span>
                <span>${minimaxGeo.wheelbase} mm ${diff(minimaxGeo.wheelbase, cargoGeo.wheelbase)}</span>
            </div>
            <div class="row">
                <span>BB Height</span>
                <span>${Math.round(cargoGeo.adjustedBBHeight)} mm</span>
                <span>${Math.round(minimaxGeo.adjustedBBHeight)} mm ${diff(minimaxGeo.adjustedBBHeight, cargoGeo.adjustedBBHeight)}</span>
            </div>
            <div class="row">
                <span>Standover</span>
                <span>${Math.round(cargoGeo.adjustedStandover)} mm</span>
                <span>${Math.round(minimaxGeo.adjustedStandover)} mm ${diff(minimaxGeo.adjustedStandover, cargoGeo.adjustedStandover)}</span>
            </div>
            <div class="row">
                <span>Pedal Clear.</span>
                <span>${Math.round(cargoGeo.pedalClearance)} mm</span>
                <span>${Math.round(minimaxGeo.pedalClearance)} mm ${diff(minimaxGeo.pedalClearance, cargoGeo.pedalClearance)}</span>
            </div>
            <div class="row">
                <span>Max Lean</span>
                <span>${cargoGeo.maxLeanAngle.toFixed(1)}°</span>
                <span>${minimaxGeo.maxLeanAngle.toFixed(1)}° ${diff(minimaxGeo.maxLeanAngle, cargoGeo.maxLeanAngle)}</span>
            </div>
        `;
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new OmniumVisualizer();
});
