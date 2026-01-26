/**
 * Omnium Geometry Visualizer - Main Application
 */

const COLORS = {
    bikeA: '#2563eb', // Blue
    bikeB: '#dc2626'  // Red
};

class OmniumVisualizer {
    constructor() {
        this.renderer = new BikeRenderer(document.getElementById('bikeCanvas'), {
            scale: 0.45,
            groundY: 500,
            baseX: 280
        });

        this.state = {
            bikeA: { model: 'minimax', size: 'M', show: true },
            bikeB: { model: 'minimax', size: 'S', show: true },
            rearTyreSize: 55,
            frontTyreSize: 55,
            crankLength: 170,
            riderInseam: 820,
            showMeasurements: true
        };

        this.init();
    }

    async init() {
        // Try to load bike image data
        await this.renderer.loadImageData();

        this.bindEvents();
        await this.update();
    }

    bindEvents() {
        // Bike A controls
        document.getElementById('bikeAModel').addEventListener('change', (e) => {
            this.state.bikeA.model = e.target.value;
            this.update();
        });
        document.getElementById('bikeASize').addEventListener('change', (e) => {
            this.state.bikeA.size = e.target.value;
            this.update();
        });
        document.getElementById('showBikeA').addEventListener('change', (e) => {
            this.state.bikeA.show = e.target.checked;
            this.update();
        });

        // Bike B controls
        document.getElementById('bikeBModel').addEventListener('change', (e) => {
            this.state.bikeB.model = e.target.value;
            this.update();
        });
        document.getElementById('bikeBSize').addEventListener('change', (e) => {
            this.state.bikeB.size = e.target.value;
            this.update();
        });
        document.getElementById('showBikeB').addEventListener('change', (e) => {
            this.state.bikeB.show = e.target.checked;
            this.update();
        });

        // Component inputs
        const componentInputs = ['rearTyreSize', 'frontTyreSize', 'crankLength', 'riderInseam'];
        componentInputs.forEach(id => {
            document.getElementById(id).addEventListener('input', (e) => {
                this.state[id] = parseFloat(e.target.value) || this.state[id];
                this.update();
            });
        });

        // View controls
        document.getElementById('toggleMeasurements').addEventListener('click', (e) => {
            this.state.showMeasurements = !this.state.showMeasurements;
            e.target.classList.toggle('active', this.state.showMeasurements);
            this.renderer.toggleMeasurements(this.state.showMeasurements);
            this.update();
        });

        document.getElementById('swapBikes').addEventListener('click', () => {
            this.swapBikes();
        });
    }

    swapBikes() {
        const tempModel = this.state.bikeA.model;
        const tempSize = this.state.bikeA.size;
        const tempShow = this.state.bikeA.show;

        this.state.bikeA.model = this.state.bikeB.model;
        this.state.bikeA.size = this.state.bikeB.size;
        this.state.bikeA.show = this.state.bikeB.show;

        this.state.bikeB.model = tempModel;
        this.state.bikeB.size = tempSize;
        this.state.bikeB.show = tempShow;

        document.getElementById('bikeAModel').value = this.state.bikeA.model;
        document.getElementById('bikeASize').value = this.state.bikeA.size;
        document.getElementById('showBikeA').checked = this.state.bikeA.show;

        document.getElementById('bikeBModel').value = this.state.bikeB.model;
        document.getElementById('bikeBSize').value = this.state.bikeB.size;
        document.getElementById('showBikeB').checked = this.state.bikeB.show;

        this.update();
    }

    getModelName(model) {
        return model === 'cargo' ? 'Cargo' : 'Mini-Max';
    }

    getBikeLabel(bike, prefix) {
        return `${prefix}) ${this.getModelName(bike.model)} ${bike.size}`;
    }

    async update() {
        const geoA = calculateDynamicGeometry(
            this.state.bikeA.model,
            this.state.bikeA.size,
            this.state.rearTyreSize,
            this.state.frontTyreSize,
            this.state.crankLength
        );

        const geoB = calculateDynamicGeometry(
            this.state.bikeB.model,
            this.state.bikeB.size,
            this.state.rearTyreSize,
            this.state.frontTyreSize,
            this.state.crankLength
        );

        // Clear SVG groups
        this.renderer.clearGroup('bikeAGroup');
        this.renderer.clearGroup('bikeBGroup');

        // Render bikes (async for image loading)
        if (this.state.bikeA.show) {
            const labelA = this.getBikeLabel(this.state.bikeA, 'A');
            await this.renderer.renderBike(
                'bikeAGroup',
                geoA,
                this.state.bikeA.model,
                GEOMETRY_DATA[this.state.bikeA.model],
                COLORS.bikeA,
                labelA,
                0
            );
        }

        if (this.state.bikeB.show) {
            const labelB = this.getBikeLabel(this.state.bikeB, 'B');
            await this.renderer.renderBike(
                'bikeBGroup',
                geoB,
                this.state.bikeB.model,
                GEOMETRY_DATA[this.state.bikeB.model],
                COLORS.bikeB,
                labelB,
                0
            );
        }

        // Update data panels
        this.updateDataPanel('bikeA', geoA, this.state.bikeA);
        this.updateDataPanel('bikeB', geoB, this.state.bikeB);
        this.updateComparison(geoA, geoB);

        // Update labels
        document.getElementById('bikeALabel').textContent =
            `${this.getModelName(this.state.bikeA.model)} ${this.state.bikeA.size}`;
        document.getElementById('bikeBLabel').textContent =
            `${this.getModelName(this.state.bikeB.model)} ${this.state.bikeB.size}`;
    }

    updateDataPanel(bikeId, geometry, bikeConfig) {
        const geoTable = document.getElementById(`${bikeId}Geometry`);
        const clearanceDiv = document.getElementById(`${bikeId}Clearance`);

        geoTable.innerHTML = `
            <div class="row"><span class="label">Stack</span><span class="value">${Math.round(geometry.adjustedStack)} mm</span></div>
            <div class="row"><span class="label">Reach</span><span class="value">${geometry.reach} mm</span></div>
            <div class="row"><span class="label">Top Tube (eff)</span><span class="value">${geometry.topTubeEffective} mm</span></div>
            <div class="row"><span class="label">Seat Tube</span><span class="value">${geometry.seatTube} mm</span></div>
            <div class="row"><span class="label">Head Tube</span><span class="value">${geometry.headTubeLength} mm</span></div>
            <div class="row"><span class="label">Head Angle</span><span class="value">${geometry.headTubeAngle}°</span></div>
            <div class="row"><span class="label">Seat Angle</span><span class="value">${geometry.seatTubeAngle}°</span></div>
            <div class="row"><span class="label">Chainstay</span><span class="value">${geometry.chainstay} mm</span></div>
            <div class="row"><span class="label">Wheelbase</span><span class="value">${geometry.wheelbase} mm</span></div>
        `;

        const standoverCheck = checkStandoverClearance(geometry.adjustedStandover, this.state.riderInseam);
        const pedalCheck = checkPedalClearance(geometry.pedalClearance);

        clearanceDiv.innerHTML = `
            <h4>Clearances</h4>
            <div class="clearance-item">
                <span class="label">BB Height</span>
                <span class="value">${Math.round(geometry.adjustedBBHeight)} mm</span>
            </div>
            <div class="clearance-item">
                <span class="label">Standover</span>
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
        `;
    }

    updateComparison(geoA, geoB) {
        const table = document.getElementById('comparisonTable');

        if (!this.state.bikeA.show || !this.state.bikeB.show) {
            table.innerHTML = '<p style="color: #94a3b8; text-align: center; padding: 20px; font-size: 0.85rem;">Show both bikes to compare</p>';
            return;
        }

        const formatDiff = (valB, valA) => {
            const diff = valB - valA;
            if (Math.abs(diff) < 0.5) return '<span class="diff neutral">—</span>';
            const sign = diff > 0 ? '+' : '';
            const cls = diff > 0 ? 'positive' : 'negative';
            return `<span class="diff ${cls}">${sign}${Math.round(diff)}</span>`;
        };

        table.innerHTML = `
            <div class="row header">
                <span>Metric</span>
                <span>B value</span>
                <span>Diff</span>
            </div>
            <div class="row">
                <span class="metric">Stack</span>
                <span class="value">${Math.round(geoB.adjustedStack)}</span>
                ${formatDiff(geoB.adjustedStack, geoA.adjustedStack)}
            </div>
            <div class="row">
                <span class="metric">Reach</span>
                <span class="value">${geoB.reach}</span>
                ${formatDiff(geoB.reach, geoA.reach)}
            </div>
            <div class="row">
                <span class="metric">Top Tube</span>
                <span class="value">${geoB.topTubeEffective}</span>
                ${formatDiff(geoB.topTubeEffective, geoA.topTubeEffective)}
            </div>
            <div class="row">
                <span class="metric">Wheelbase</span>
                <span class="value">${geoB.wheelbase}</span>
                ${formatDiff(geoB.wheelbase, geoA.wheelbase)}
            </div>
            <div class="row">
                <span class="metric">BB Height</span>
                <span class="value">${Math.round(geoB.adjustedBBHeight)}</span>
                ${formatDiff(geoB.adjustedBBHeight, geoA.adjustedBBHeight)}
            </div>
            <div class="row">
                <span class="metric">Standover</span>
                <span class="value">${Math.round(geoB.adjustedStandover)}</span>
                ${formatDiff(geoB.adjustedStandover, geoA.adjustedStandover)}
            </div>
            <div class="row">
                <span class="metric">Pedal Clear.</span>
                <span class="value">${Math.round(geoB.pedalClearance)}</span>
                ${formatDiff(geoB.pedalClearance, geoA.pedalClearance)}
            </div>
        `;
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new OmniumVisualizer();
});
