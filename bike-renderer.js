/**
 * Bike Geometry SVG Renderer
 * Creates accurate visual representations of cargo bike geometry
 */

class BikeRenderer {
    constructor(svgElement, options = {}) {
        this.svg = svgElement;
        this.scale = options.scale || 0.38; // mm to pixels
        this.groundY = options.groundY || 500;
        this.baseX = options.baseX || 300;
        this.showMeasurements = true;
    }

    mm(val) { return val * this.scale; }
    degToRad(deg) { return deg * Math.PI / 180; }

    clearGroup(groupId) {
        const group = document.getElementById(groupId);
        if (group) group.innerHTML = '';
    }

    /**
     * Calculate all frame reference points from geometry data
     */
    calculatePoints(geo, modelData, offsetX = 0) {
        const g = this.groundY;
        const s = this.scale;

        // Rear wheel touches ground - this is our anchor point
        const rearWheelX = this.baseX + offsetX;
        const rearWheelY = g - this.mm(geo.rearTyreRadius);
        const rearGroundX = rearWheelX;

        // BB position: chainstay forward and up from rear axle
        const csHoriz = Math.sqrt(geo.chainstay ** 2 - geo.bbDrop ** 2);
        const bbX = rearWheelX + this.mm(csHoriz);
        const bbY = g - this.mm(geo.adjustedBBHeight);

        // Seat tube: extends up and back from BB
        const stAngle = this.degToRad(geo.seatTubeAngle);
        const seatTopX = bbX - this.mm(geo.seatTube) * Math.cos(stAngle);
        const seatTopY = bbY - this.mm(geo.seatTube) * Math.sin(stAngle);

        // Head tube top: defined by stack and reach from BB
        const htTopX = bbX + this.mm(geo.reach);
        const htTopY = g - this.mm(geo.adjustedBBHeight + geo.adjustedStack);

        // Head tube bottom
        const htAngle = this.degToRad(geo.headTubeAngle);
        const htBottomX = htTopX + this.mm(geo.headTubeLength) * Math.cos(htAngle);
        const htBottomY = htTopY + this.mm(geo.headTubeLength) * Math.sin(htAngle);

        // Front wheel: calculate from wheelbase
        const frontWheelX = rearWheelX + this.mm(geo.wheelbase);
        const frontWheelY = g - this.mm(geo.frontTyreRadius);

        // Backbone midpoint (the distinctive Omnium curve)
        // This creates the swooping down tube that characterizes the Omnium
        const backboneMidX = bbX + this.mm(geo.reach * 0.4);
        const backboneMidY = bbY - this.mm(geo.adjustedStack * 0.15);

        // Seat stay junction (where seat stays meet seat tube)
        const seatStayX = seatTopX + (bbX - seatTopX) * 0.35;
        const seatStayY = seatTopY + (bbY - seatTopY) * 0.35;

        // Top tube start (slightly below seat tube top)
        const topTubeStartX = seatTopX + (bbX - seatTopX) * 0.08;
        const topTubeStartY = seatTopY + (bbY - seatTopY) * 0.08;

        return {
            rearWheel: { x: rearWheelX, y: rearWheelY },
            frontWheel: { x: frontWheelX, y: frontWheelY },
            bb: { x: bbX, y: bbY },
            seatTop: { x: seatTopX, y: seatTopY },
            seatStay: { x: seatStayX, y: seatStayY },
            topTubeStart: { x: topTubeStartX, y: topTubeStartY },
            htTop: { x: htTopX, y: htTopY },
            htBottom: { x: htBottomX, y: htBottomY },
            backboneMid: { x: backboneMidX, y: backboneMidY },
            ground: g,
            rearTyreRadius: this.mm(geo.rearTyreRadius),
            frontTyreRadius: this.mm(geo.frontTyreRadius),
            rearRimRadius: this.mm(modelData.rearWheel / 2),
            frontRimRadius: this.mm(modelData.frontWheel / 2)
        };
    }

    /**
     * Render complete bike
     */
    renderBike(groupId, geo, model, modelData, color, label, offsetX = 0) {
        const group = document.getElementById(groupId);
        if (!group) return null;

        group.innerHTML = '';
        const p = this.calculatePoints(geo, modelData, offsetX);

        // Create a group for the bike with slight transparency for overlap
        const bikeGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        bikeGroup.setAttribute('opacity', '0.85');

        // Draw order matters for visual layering
        this.drawWheels(bikeGroup, p, color, modelData);
        this.drawOmniumFrame(bikeGroup, p, geo, color, model);
        this.drawCargoPlatform(bikeGroup, p, color, model);
        this.drawComponents(bikeGroup, p, geo, color);

        if (this.showMeasurements) {
            this.drawMeasurements(bikeGroup, p, geo, color, label);
        }

        this.drawLabel(bikeGroup, p.bb.x, this.groundY + 25, label, color);
        group.appendChild(bikeGroup);

        return p;
    }

    /**
     * Draw wheels with proper tyre representation
     */
    drawWheels(group, p, color, modelData) {
        // Rear wheel
        this.drawWheel(group, p.rearWheel.x, p.rearWheel.y,
            p.rearRimRadius, p.rearTyreRadius, color, '700c');

        // Front wheel (smaller)
        this.drawWheel(group, p.frontWheel.x, p.frontWheel.y,
            p.frontRimRadius, p.frontTyreRadius, color, '20"');
    }

    drawWheel(group, cx, cy, rimR, tyreR, color, label) {
        // Tyre (outer ring)
        const tyre = this.createCircle(cx, cy, tyreR, 'none', color, 4);
        tyre.setAttribute('opacity', '0.25');
        group.appendChild(tyre);

        // Rim
        group.appendChild(this.createCircle(cx, cy, rimR, 'none', color, 2));

        // Hub
        group.appendChild(this.createCircle(cx, cy, 5, color, 'none', 0, 0.6));

        // Spokes (8 spokes)
        for (let i = 0; i < 8; i++) {
            const angle = (i * Math.PI / 4) + Math.PI / 8;
            const spoke = this.createLine(
                cx + 8 * Math.cos(angle), cy + 8 * Math.sin(angle),
                cx + rimR * 0.92 * Math.cos(angle), cy + rimR * 0.92 * Math.sin(angle),
                color, 0.5, 0.3
            );
            group.appendChild(spoke);
        }

        // Size label
        const text = this.createText(cx, cy + 3, label, color, 8, 'middle', 'bold');
        group.appendChild(text);
    }

    /**
     * Draw the distinctive Omnium frame shape
     */
    drawOmniumFrame(group, p, geo, color, model) {
        // The Omnium has a distinctive frame design:
        // - Curved backbone/down tube extending forward
        // - Long head tube
        // - Standard rear triangle

        // === Rear Triangle ===
        // Chainstays
        group.appendChild(this.createLine(
            p.rearWheel.x, p.rearWheel.y, p.bb.x, p.bb.y, color, 3
        ));

        // Seat stays
        group.appendChild(this.createLine(
            p.rearWheel.x, p.rearWheel.y, p.seatStay.x, p.seatStay.y, color, 2.5
        ));

        // Seat tube
        group.appendChild(this.createLine(
            p.bb.x, p.bb.y, p.seatTop.x, p.seatTop.y, color, 3
        ));

        // === Main Frame (Omnium specific) ===
        // The distinctive curved backbone - this is what makes an Omnium look like an Omnium
        // It curves from the BB forward and slightly up to the head tube area

        const backbone = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        // Quadratic bezier curve from BB through midpoint to head tube bottom
        const backbonePath = `
            M ${p.bb.x} ${p.bb.y}
            Q ${p.backboneMid.x} ${p.backboneMid.y + 20} ${p.htBottom.x} ${p.htBottom.y}
        `;
        backbone.setAttribute('d', backbonePath);
        backbone.setAttribute('fill', 'none');
        backbone.setAttribute('stroke', color);
        backbone.setAttribute('stroke-width', '5');
        backbone.setAttribute('stroke-linecap', 'round');
        group.appendChild(backbone);

        // Top tube (slightly curved on Omnium)
        const topTube = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        const ttMidX = (p.topTubeStart.x + p.htTop.x) / 2;
        const ttMidY = Math.min(p.topTubeStart.y, p.htTop.y) - 5; // Slight upward curve
        const ttPath = `
            M ${p.topTubeStart.x} ${p.topTubeStart.y}
            Q ${ttMidX} ${ttMidY} ${p.htTop.x} ${p.htTop.y}
        `;
        topTube.setAttribute('d', ttPath);
        topTube.setAttribute('fill', 'none');
        topTube.setAttribute('stroke', color);
        topTube.setAttribute('stroke-width', '3');
        topTube.setAttribute('stroke-linecap', 'round');
        group.appendChild(topTube);

        // === Head Tube ===
        // Omnium has a notably long head tube
        group.appendChild(this.createLine(
            p.htTop.x, p.htTop.y, p.htBottom.x, p.htBottom.y, color, 6
        ));

        // === Fork ===
        // The fork connects head tube bottom to front wheel
        // Omnium WiFi fork has a distinctive shape
        const forkPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        const forkMidX = p.htBottom.x + (p.frontWheel.x - p.htBottom.x) * 0.5;
        const forkMidY = p.htBottom.y + (p.frontWheel.y - p.htBottom.y) * 0.6;

        const fork = `
            M ${p.htBottom.x} ${p.htBottom.y}
            Q ${forkMidX - 10} ${forkMidY} ${p.frontWheel.x} ${p.frontWheel.y}
        `;
        forkPath.setAttribute('d', fork);
        forkPath.setAttribute('fill', 'none');
        forkPath.setAttribute('stroke', color);
        forkPath.setAttribute('stroke-width', '3');
        forkPath.setAttribute('stroke-linecap', 'round');
        group.appendChild(forkPath);

        // BB shell (circle at BB)
        group.appendChild(this.createCircle(p.bb.x, p.bb.y, 8, color, 'none', 0, 0.8));
    }

    /**
     * Draw cargo platform
     */
    drawCargoPlatform(group, p, color, model) {
        // The cargo platform sits above the front wheel area
        // It's supported by the backbone and struts to the fork/front area

        const platformLength = model === 'cargo' ? 180 : 140;
        const platformStartX = p.htBottom.x + 15;
        const platformEndX = platformStartX + platformLength * this.scale * 2;
        const platformY = p.htBottom.y - 10;

        // Main platform
        const platform = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        platform.setAttribute('x', platformStartX);
        platform.setAttribute('y', platformY);
        platform.setAttribute('width', platformEndX - platformStartX);
        platform.setAttribute('height', 8);
        platform.setAttribute('fill', color);
        platform.setAttribute('opacity', '0.3');
        platform.setAttribute('rx', '2');
        group.appendChild(platform);

        // Platform supports (struts going down toward front wheel)
        const strutEndY = p.frontWheel.y - p.frontTyreRadius - 10;
        const strutMidX = (platformStartX + p.frontWheel.x) / 2;

        // Front strut
        group.appendChild(this.createLine(
            platformStartX + 30, platformY + 8,
            strutMidX, strutEndY,
            color, 1.5, 0.6
        ));

        // Rear strut
        group.appendChild(this.createLine(
            platformEndX - 30, platformY + 8,
            strutMidX + 20, strutEndY,
            color, 1.5, 0.6
        ));
    }

    /**
     * Draw components (saddle, handlebars, cranks)
     */
    drawComponents(group, p, geo, color) {
        // Seat post and saddle
        const stAngle = Math.atan2(p.bb.y - p.seatTop.y, p.bb.x - p.seatTop.x);
        const postLen = 30;
        const saddleX = p.seatTop.x - postLen * Math.cos(stAngle);
        const saddleY = p.seatTop.y - postLen * Math.sin(stAngle);

        // Seat post
        group.appendChild(this.createLine(
            p.seatTop.x, p.seatTop.y, saddleX, saddleY, color, 2.5
        ));

        // Saddle
        const saddle = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
        saddle.setAttribute('cx', saddleX - 5);
        saddle.setAttribute('cy', saddleY - 4);
        saddle.setAttribute('rx', 18);
        saddle.setAttribute('ry', 5);
        saddle.setAttribute('fill', color);
        saddle.setAttribute('opacity', '0.5');
        group.appendChild(saddle);

        // Stem and handlebar
        const stemEndX = p.htTop.x + 20;
        const stemEndY = p.htTop.y - 25;
        group.appendChild(this.createLine(
            p.htTop.x, p.htTop.y - 5, stemEndX, stemEndY, color, 2.5
        ));

        // Handlebar
        const hb = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        hb.setAttribute('d', `
            M ${stemEndX - 20} ${stemEndY + 8}
            Q ${stemEndX} ${stemEndY - 12} ${stemEndX + 20} ${stemEndY + 8}
        `);
        hb.setAttribute('fill', 'none');
        hb.setAttribute('stroke', color);
        hb.setAttribute('stroke-width', '3');
        hb.setAttribute('stroke-linecap', 'round');
        group.appendChild(hb);

        // Cranks - show at 6 o'clock position for ground clearance visualization
        const crankLen = this.mm(geo.crankLength);

        // Right crank (down - for clearance viz)
        group.appendChild(this.createLine(
            p.bb.x, p.bb.y, p.bb.x, p.bb.y + crankLen, color, 4
        ));

        // Pedal at bottom
        const pedal = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        pedal.setAttribute('x', p.bb.x - 10);
        pedal.setAttribute('y', p.bb.y + crankLen - 3);
        pedal.setAttribute('width', 20);
        pedal.setAttribute('height', 6);
        pedal.setAttribute('fill', color);
        pedal.setAttribute('rx', '2');
        group.appendChild(pedal);

        // Left crank (up, faded)
        const leftCrank = this.createLine(
            p.bb.x, p.bb.y, p.bb.x, p.bb.y - crankLen, color, 4, 0.35
        );
        group.appendChild(leftCrank);
    }

    /**
     * Draw measurement annotations
     */
    drawMeasurements(group, p, geo, color, label) {
        const isA = label.includes('A)');
        const xOff = isA ? -35 : 35;

        // BB height
        this.drawDimension(group, p.bb.x + xOff, this.groundY, p.bb.x + xOff, p.bb.y,
            `BB ${Math.round(geo.adjustedBBHeight)}`, color);

        // Standover
        const soY = this.groundY - this.mm(geo.adjustedStandover);
        const soX = (p.seatTop.x + p.htTop.x) / 2;
        this.drawDimension(group, soX + xOff, this.groundY, soX + xOff, soY,
            `SO ${Math.round(geo.adjustedStandover)}`, color);

        // Pedal clearance indicator
        const pedalBottom = p.bb.y + this.mm(geo.crankLength);
        const clearLine = this.createLine(
            p.bb.x - 25, pedalBottom, p.bb.x + 25, pedalBottom, color, 1, 0.5
        );
        clearLine.setAttribute('stroke-dasharray', '3,2');
        group.appendChild(clearLine);

        // Clearance value
        const clearText = this.createText(
            p.bb.x + xOff, (pedalBottom + this.groundY) / 2,
            `${Math.round(geo.pedalClearance)}mm`, color, 8, 'middle', 'bold'
        );
        group.appendChild(clearText);
    }

    drawDimension(group, x1, y1, x2, y2, label, color) {
        // Dimension line
        const line = this.createLine(x1, y1, x2, y2, color, 1, 0.8);
        line.setAttribute('stroke-dasharray', '4,2');
        group.appendChild(line);

        // Ticks
        group.appendChild(this.createLine(x1 - 4, y1, x1 + 4, y1, color, 1.5));
        group.appendChild(this.createLine(x2 - 4, y2, x2 + 4, y2, color, 1.5));

        // Label
        const text = this.createText(x1, (y1 + y2) / 2, label, color, 8, 'middle', 'bold');
        text.setAttribute('transform', `rotate(-90, ${x1}, ${(y1 + y2) / 2})`);
        group.appendChild(text);
    }

    drawLabel(group, x, y, label, color) {
        group.appendChild(this.createText(x, y, label, color, 11, 'middle', 'bold'));
    }

    // Helper methods
    createCircle(cx, cy, r, fill, stroke, strokeWidth, opacity = 1) {
        const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        c.setAttribute('cx', cx);
        c.setAttribute('cy', cy);
        c.setAttribute('r', r);
        c.setAttribute('fill', fill);
        if (stroke) c.setAttribute('stroke', stroke);
        if (strokeWidth) c.setAttribute('stroke-width', strokeWidth);
        if (opacity !== 1) c.setAttribute('opacity', opacity);
        return c;
    }

    createLine(x1, y1, x2, y2, stroke, width, opacity = 1) {
        const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        l.setAttribute('x1', x1);
        l.setAttribute('y1', y1);
        l.setAttribute('x2', x2);
        l.setAttribute('y2', y2);
        l.setAttribute('stroke', stroke);
        l.setAttribute('stroke-width', width);
        l.setAttribute('stroke-linecap', 'round');
        if (opacity !== 1) l.setAttribute('opacity', opacity);
        return l;
    }

    createText(x, y, text, fill, size, anchor, weight) {
        const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        t.setAttribute('x', x);
        t.setAttribute('y', y);
        t.setAttribute('fill', fill);
        t.setAttribute('font-size', size);
        t.setAttribute('text-anchor', anchor);
        t.setAttribute('font-weight', weight);
        t.textContent = text;
        return t;
    }

    toggleMeasurements(show) {
        this.showMeasurements = show;
    }
}
