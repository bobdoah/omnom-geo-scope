/**
 * Bike Geometry Renderer
 * Supports both image-based and SVG-based rendering
 */

class BikeRenderer {
    constructor(svgElement, options = {}) {
        this.svg = svgElement;
        this.scale = options.scale || 0.38;  // cm to pixels for images
        this.groundY = options.groundY || 500;
        this.baseX = options.baseX || 300;
        this.showMeasurements = true;
        this.bikeImages = {};  // Cache for loaded images
        this.imageData = null; // Bike image positioning data
        this.useImages = true; // Try to use images when available
    }

    /**
     * Load bike images data from JSON
     */
    async loadImageData() {
        try {
            const response = await fetch('images/bike-images.json');
            const data = await response.json();
            this.imageData = {};
            data.bikes.forEach(bike => {
                this.imageData[bike.id] = bike;
            });
            return true;
        } catch (e) {
            console.log('No bike images data found, using SVG rendering');
            return false;
        }
    }

    /**
     * Check if an image exists for this bike
     */
    async checkImageExists(bikeId) {
        if (!this.imageData || !this.imageData[bikeId]) return false;

        const imgData = this.imageData[bikeId];
        const imgPath = `images/bikes/${imgData.src}`;

        try {
            const response = await fetch(imgPath, { method: 'HEAD' });
            return response.ok;
        } catch {
            return false;
        }
    }

    /**
     * Load a bike image
     */
    loadImage(src) {
        return new Promise((resolve, reject) => {
            if (this.bikeImages[src]) {
                resolve(this.bikeImages[src]);
                return;
            }

            const img = new Image();
            img.onload = () => {
                this.bikeImages[src] = img;
                resolve(img);
            };
            img.onerror = () => reject(new Error(`Failed to load ${src}`));
            img.src = `images/bikes/${src}`;
        });
    }

    mm(val) { return val * this.scale; }
    cm(val) { return val * this.scale * 10; }
    degToRad(deg) { return deg * Math.PI / 180; }

    clearGroup(groupId) {
        const group = document.getElementById(groupId);
        if (group) group.innerHTML = '';
    }

    /**
     * Main render function - tries image first, falls back to SVG
     */
    async renderBike(groupId, geo, model, modelData, color, label, offsetX = 0) {
        const group = document.getElementById(groupId);
        if (!group) return null;

        group.innerHTML = '';

        const bikeId = modelData.id;

        // Try image-based rendering first
        if (this.useImages && this.imageData && this.imageData[bikeId]) {
            try {
                const rendered = await this.renderBikeImage(group, geo, modelData, color, label, offsetX);
                if (rendered) return rendered;
            } catch (e) {
                console.log(`Image rendering failed for ${bikeId}, using SVG`);
            }
        }

        // Fall back to SVG rendering
        return this.renderBikeSVG(group, geo, model, modelData, color, label, offsetX);
    }

    /**
     * Render bike using image
     */
    async renderBikeImage(group, geo, modelData, color, label, offsetX) {
        const bikeId = modelData.id;
        const imgData = this.imageData[bikeId];

        try {
            const img = await this.loadImage(imgData.src);

            // Calculate positioning
            // The image needs to be scaled so the bike length matches the geometry
            const actualLengthCm = imgData.bike_length_cm;
            const displayLengthPx = this.cm(actualLengthCm);

            // Image dimensions at display scale
            const imgAspect = img.width / img.height;
            const displayWidth = displayLengthPx / (1 - imgData.left_margin_percent * 2); // Approximate
            const displayHeight = displayWidth / imgAspect;

            // Position: rear wheel contact point should be at baseX + offsetX
            const rearWheelX = this.baseX + offsetX;
            const imgX = rearWheelX - (displayWidth * imgData.left_margin_percent);
            const imgY = this.groundY - displayHeight + (displayHeight * imgData.bottom_margin_percent);

            // Create SVG image element
            const svgImg = document.createElementNS('http://www.w3.org/2000/svg', 'image');
            svgImg.setAttribute('href', `images/bikes/${imgData.src}`);
            svgImg.setAttribute('x', imgX);
            svgImg.setAttribute('y', imgY);
            svgImg.setAttribute('width', displayWidth);
            svgImg.setAttribute('height', displayHeight);
            svgImg.setAttribute('opacity', '0.9');

            // Apply color tint using CSS filter if not black
            if (color !== '#000000' && color !== '#1a1a1a') {
                // Create a colored overlay effect
                svgImg.style.filter = `drop-shadow(0 0 1px ${color})`;
            }

            group.appendChild(svgImg);

            // Calculate reference points for measurements
            const p = this.calculatePointsFromImage(geo, modelData, imgData, rearWheelX, displayWidth, displayHeight);

            // Draw measurements
            if (this.showMeasurements) {
                this.drawMeasurements(group, p, geo, color, label);
            }

            // Draw label
            this.drawLabel(group, rearWheelX + this.cm(50), this.groundY + 25, label, color);

            return p;
        } catch (e) {
            console.error('Image render error:', e);
            return null;
        }
    }

    /**
     * Calculate reference points based on image positioning
     */
    calculatePointsFromImage(geo, modelData, imgData, rearWheelX, displayWidth, displayHeight) {
        // Estimate key points based on geometry data
        const bbX = rearWheelX + this.mm(Math.sqrt(geo.chainstay ** 2 - geo.bbDrop ** 2));
        const bbY = this.groundY - this.mm(geo.adjustedBBHeight);

        const stAngle = this.degToRad(geo.seatTubeAngle);
        const seatTopX = bbX - this.mm(geo.seatTube) * Math.cos(stAngle);
        const seatTopY = bbY - this.mm(geo.seatTube) * Math.sin(stAngle);

        const htTopX = bbX + this.mm(geo.reach);
        const htTopY = this.groundY - this.mm(geo.adjustedBBHeight + geo.adjustedStack);

        return {
            rearWheel: { x: rearWheelX, y: this.groundY - this.mm(geo.rearTyreRadius) },
            frontWheel: { x: rearWheelX + this.mm(geo.wheelbase), y: this.groundY - this.mm(geo.frontTyreRadius) },
            bb: { x: bbX, y: bbY },
            seatTop: { x: seatTopX, y: seatTopY },
            htTop: { x: htTopX, y: htTopY },
            ground: this.groundY
        };
    }

    /**
     * Render bike using SVG paths (fallback)
     */
    renderBikeSVG(group, geo, model, modelData, color, label, offsetX) {
        const p = this.calculatePoints(geo, modelData, offsetX);

        const bikeGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        bikeGroup.setAttribute('opacity', '0.9');

        this.drawWheels(bikeGroup, p, color);
        this.drawOmniumFrame(bikeGroup, p, geo, color, model);
        this.drawComponents(bikeGroup, p, geo, color);

        if (this.showMeasurements) {
            this.drawMeasurements(bikeGroup, p, geo, color, label);
        }

        this.drawLabel(bikeGroup, p.bb.x, this.groundY + 25, label, color);
        group.appendChild(bikeGroup);

        return p;
    }

    /**
     * Calculate frame reference points for SVG rendering
     */
    calculatePoints(geo, modelData, offsetX = 0) {
        const g = this.groundY;

        const rearWheelX = this.baseX + offsetX;
        const rearWheelY = g - this.mm(geo.rearTyreRadius);

        const csHoriz = Math.sqrt(geo.chainstay ** 2 - geo.bbDrop ** 2);
        const bbX = rearWheelX + this.mm(csHoriz);
        const bbY = g - this.mm(geo.adjustedBBHeight);

        const frontWheelX = rearWheelX + this.mm(geo.wheelbase);
        const frontWheelY = g - this.mm(geo.frontTyreRadius);

        const stAngle = this.degToRad(geo.seatTubeAngle);
        const seatTopX = bbX - this.mm(geo.seatTube) * Math.cos(stAngle);
        const seatTopY = bbY - this.mm(geo.seatTube) * Math.sin(stAngle);

        const htTopX = bbX + this.mm(geo.reach);
        const htTopY = g - this.mm(geo.adjustedBBHeight + geo.adjustedStack);

        const htAngle = this.degToRad(geo.headTubeAngle);
        const htBottomX = htTopX + this.mm(geo.headTubeLength) * Math.cos(htAngle);
        const htBottomY = htTopY + this.mm(geo.headTubeLength) * Math.sin(htAngle);

        const backboneEndX = htBottomX - this.mm(50);
        const backboneEndY = bbY - this.mm(30);

        const seatStayX = seatTopX + (bbX - seatTopX) * 0.4;
        const seatStayY = seatTopY + (bbY - seatTopY) * 0.4;

        const topTubeStartX = seatTopX + (bbX - seatTopX) * 0.05;
        const topTubeStartY = seatTopY + (bbY - seatTopY) * 0.05;

        const platformY = backboneEndY - this.mm(20);
        const platformStartX = bbX + this.mm(geo.reach * 0.3);
        const platformEndX = frontWheelX + this.mm(30);

        return {
            rearWheel: { x: rearWheelX, y: rearWheelY },
            frontWheel: { x: frontWheelX, y: frontWheelY },
            bb: { x: bbX, y: bbY },
            seatTop: { x: seatTopX, y: seatTopY },
            seatStay: { x: seatStayX, y: seatStayY },
            topTubeStart: { x: topTubeStartX, y: topTubeStartY },
            htTop: { x: htTopX, y: htTopY },
            htBottom: { x: htBottomX, y: htBottomY },
            backboneEnd: { x: backboneEndX, y: backboneEndY },
            platform: { y: platformY, startX: platformStartX, endX: platformEndX },
            ground: g,
            rearTyreRadius: this.mm(geo.rearTyreRadius),
            frontTyreRadius: this.mm(geo.frontTyreRadius),
            rearRimRadius: this.mm(modelData.rearWheel / 2),
            frontRimRadius: this.mm(modelData.frontWheel / 2)
        };
    }

    // ============ SVG Drawing Methods ============

    drawWheels(group, p, color) {
        this.drawWheel(group, p.rearWheel.x, p.rearWheel.y, p.rearRimRadius, p.rearTyreRadius, color, '700c');
        this.drawWheel(group, p.frontWheel.x, p.frontWheel.y, p.frontRimRadius, p.frontTyreRadius, color, '20"');
    }

    drawWheel(group, cx, cy, rimR, tyreR, color, label) {
        const tyre = this.createCircle(cx, cy, tyreR, 'none', color, 4);
        tyre.setAttribute('opacity', '0.2');
        group.appendChild(tyre);

        group.appendChild(this.createCircle(cx, cy, rimR, 'none', color, 2));
        group.appendChild(this.createCircle(cx, cy, 5, color, 'none', 0, 0.6));

        for (let i = 0; i < 12; i++) {
            const angle = (i * Math.PI / 6);
            group.appendChild(this.createLine(
                cx + 8 * Math.cos(angle), cy + 8 * Math.sin(angle),
                cx + rimR * 0.9 * Math.cos(angle), cy + rimR * 0.9 * Math.sin(angle),
                color, 0.5, 0.25
            ));
        }

        group.appendChild(this.createText(cx, cy + 3, label, color, 8, 'middle', 'bold'));
    }

    drawOmniumFrame(group, p, geo, color, model) {
        // Rear triangle
        group.appendChild(this.createLine(p.bb.x, p.bb.y, p.rearWheel.x, p.rearWheel.y, color, 3));
        group.appendChild(this.createLine(p.bb.x, p.bb.y, p.seatTop.x, p.seatTop.y, color, 3.5));
        group.appendChild(this.createLine(p.seatStay.x, p.seatStay.y, p.rearWheel.x, p.rearWheel.y, color, 2.5));

        // Backbone
        group.appendChild(this.createLine(p.bb.x, p.bb.y, p.backboneEnd.x, p.backboneEnd.y, color, 5));

        // Down tube
        group.appendChild(this.createLine(p.backboneEnd.x, p.backboneEnd.y, p.htBottom.x, p.htBottom.y, color, 3.5));

        // Top tube
        group.appendChild(this.createLine(p.topTubeStart.x, p.topTubeStart.y, p.htTop.x, p.htTop.y, color, 3));

        // Head tube
        group.appendChild(this.createLine(p.htTop.x, p.htTop.y, p.htBottom.x, p.htBottom.y, color, 6));

        // Fork
        group.appendChild(this.createLine(p.htBottom.x, p.htBottom.y, p.frontWheel.x, p.frontWheel.y, color, 3));

        // BB shell
        group.appendChild(this.createCircle(p.bb.x, p.bb.y, 8, color, 'none', 0, 0.8));

        // Platform
        const platformHeight = 6;
        const platform = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        platform.setAttribute('x', p.platform.startX);
        platform.setAttribute('y', p.platform.y);
        platform.setAttribute('width', p.platform.endX - p.platform.startX);
        platform.setAttribute('height', platformHeight);
        platform.setAttribute('fill', color);
        platform.setAttribute('opacity', '0.4');
        platform.setAttribute('rx', '2');
        group.appendChild(platform);

        // Platform struts
        const numStruts = model === 'cargo' ? 4 : 3;
        const strutSpacing = (p.platform.endX - p.platform.startX) / (numStruts + 1);

        for (let i = 1; i <= numStruts; i++) {
            const strutX = p.platform.startX + strutSpacing * i;
            let strutEndY = strutX < p.htBottom.x ?
                p.backboneEnd.y + 5 :
                p.htBottom.y + (p.frontWheel.y - p.htBottom.y) * ((strutX - p.htBottom.x) / (p.frontWheel.x - p.htBottom.x)) * 0.4;

            group.appendChild(this.createLine(strutX, p.platform.y + platformHeight, strutX, strutEndY, color, 1.5, 0.5));
        }

        group.appendChild(this.createLine(
            p.platform.endX, p.platform.y + platformHeight,
            p.frontWheel.x, p.frontWheel.y - p.frontTyreRadius - 10,
            color, 2, 0.5
        ));
    }

    drawComponents(group, p, geo, color) {
        // Seat post and saddle
        const stAngle = Math.atan2(p.bb.y - p.seatTop.y, p.bb.x - p.seatTop.x);
        const postLen = 35;
        const saddleX = p.seatTop.x - postLen * Math.cos(stAngle);
        const saddleY = p.seatTop.y - postLen * Math.sin(stAngle);

        group.appendChild(this.createLine(p.seatTop.x, p.seatTop.y, saddleX, saddleY, color, 2.5));

        const saddle = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
        saddle.setAttribute('cx', saddleX - 5);
        saddle.setAttribute('cy', saddleY - 3);
        saddle.setAttribute('rx', 20);
        saddle.setAttribute('ry', 5);
        saddle.setAttribute('fill', color);
        saddle.setAttribute('opacity', '0.5');
        group.appendChild(saddle);

        // Handlebar
        const stemEndX = p.htTop.x + 15;
        const stemEndY = p.htTop.y - 30;
        group.appendChild(this.createLine(p.htTop.x, p.htTop.y - 5, stemEndX, stemEndY, color, 2.5));

        const hb = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        hb.setAttribute('d', `M ${stemEndX - 18} ${stemEndY + 5} Q ${stemEndX} ${stemEndY - 10} ${stemEndX + 18} ${stemEndY + 5}`);
        hb.setAttribute('fill', 'none');
        hb.setAttribute('stroke', color);
        hb.setAttribute('stroke-width', '3');
        hb.setAttribute('stroke-linecap', 'round');
        group.appendChild(hb);

        // Cranks
        const crankLen = this.mm(geo.crankLength);
        group.appendChild(this.createLine(p.bb.x, p.bb.y, p.bb.x, p.bb.y + crankLen, color, 4));

        const pedal = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        pedal.setAttribute('x', p.bb.x - 10);
        pedal.setAttribute('y', p.bb.y + crankLen - 3);
        pedal.setAttribute('width', 20);
        pedal.setAttribute('height', 6);
        pedal.setAttribute('fill', color);
        pedal.setAttribute('rx', '2');
        group.appendChild(pedal);

        group.appendChild(this.createLine(p.bb.x, p.bb.y, p.bb.x, p.bb.y - crankLen, color, 4, 0.3));
    }

    // ============ Measurement Drawing ============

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

        // Pedal clearance
        const pedalBottom = p.bb.y + this.mm(geo.crankLength);
        const clearLine = this.createLine(p.bb.x - 20, pedalBottom, p.bb.x + 20, pedalBottom, color, 1, 0.4);
        clearLine.setAttribute('stroke-dasharray', '3,2');
        group.appendChild(clearLine);

        group.appendChild(this.createText(
            p.bb.x + xOff, (pedalBottom + this.groundY) / 2,
            `${Math.round(geo.pedalClearance)}mm`, color, 8, 'middle', 'bold'
        ));
    }

    drawDimension(group, x1, y1, x2, y2, label, color) {
        const line = this.createLine(x1, y1, x2, y2, color, 1, 0.7);
        line.setAttribute('stroke-dasharray', '4,2');
        group.appendChild(line);

        group.appendChild(this.createLine(x1 - 4, y1, x1 + 4, y1, color, 1.5));
        group.appendChild(this.createLine(x2 - 4, y2, x2 + 4, y2, color, 1.5));

        const text = this.createText(x1, (y1 + y2) / 2, label, color, 8, 'middle', 'bold');
        text.setAttribute('transform', `rotate(-90, ${x1}, ${(y1 + y2) / 2})`);
        group.appendChild(text);
    }

    drawLabel(group, x, y, label, color) {
        group.appendChild(this.createText(x, y, label, color, 11, 'middle', 'bold'));
    }

    // ============ Helper Methods ============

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

    setUseImages(use) {
        this.useImages = use;
    }
}
