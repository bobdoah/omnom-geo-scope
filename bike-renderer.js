/**
 * Bike Geometry SVG Renderer
 * Renders scaled bike profiles based on geometry data
 */

class BikeRenderer {
    constructor(svgElement, options = {}) {
        this.svg = svgElement;
        this.scale = options.scale || 0.5; // mm to pixels
        this.groundY = options.groundY || 500;
        this.offsetX = options.offsetX || 200;
        this.showMeasurements = true;
        this.alignMode = 'bb'; // 'bb' or 'front'
    }

    /**
     * Convert mm to scaled pixels
     */
    toPixels(mm) {
        return mm * this.scale;
    }

    /**
     * Convert angle from horizontal to SVG coordinate system
     */
    angleToRadians(degrees) {
        return degrees * Math.PI / 180;
    }

    /**
     * Clear a specific group
     */
    clearGroup(groupId) {
        const group = document.getElementById(groupId);
        if (group) {
            group.innerHTML = '';
        }
    }

    /**
     * Render a bike profile
     */
    renderBike(groupId, geometry, model, modelData, offsetX = 0) {
        const group = document.getElementById(groupId);
        if (!group) return;

        group.innerHTML = '';

        const colorClass = model === 'cargo' ? 'cargo' : 'minimax';

        // Calculate key points
        // BB (Bottom Bracket) is our reference point
        const bbX = this.offsetX + offsetX;
        const bbY = this.groundY - this.toPixels(geometry.adjustedBBHeight);

        // Rear wheel center
        const rearWheelX = bbX - this.toPixels(Math.sqrt(
            Math.pow(geometry.chainstay, 2) -
            Math.pow(geometry.bbDrop, 2)
        ));
        const rearWheelY = this.groundY - this.toPixels(geometry.rearTyreRadius);

        // Head tube bottom (using stack/reach from BB)
        const htBottomX = bbX + this.toPixels(geometry.reach);
        const htBottomY = bbY - this.toPixels(geometry.stack - geometry.bbHeight + geometry.adjustedBBHeight);

        // Actually, let's calculate head tube position from stack and reach
        // Stack is vertical distance from BB to top of head tube
        // Reach is horizontal distance from BB to top of head tube
        const htTopX = bbX + this.toPixels(geometry.reach);
        const htTopY = this.groundY - this.toPixels(geometry.adjustedBBHeight) -
                       this.toPixels(geometry.adjustedStack);

        // Head tube bottom (using head tube length and angle)
        const htAngleRad = this.angleToRadians(geometry.headTubeAngle);
        const htLength = this.toPixels(geometry.headTubeLength);
        const htBottomXCalc = htTopX + htLength * Math.cos(Math.PI/2 - htAngleRad);
        const htBottomYCalc = htTopY + htLength * Math.sin(Math.PI/2 - htAngleRad);

        // Front wheel center (from head tube bottom, along fork)
        // Fork length approximation based on front wheel size and head tube angle
        const forkLength = this.toPixels(geometry.frontTyreRadius / Math.sin(htAngleRad) +
                          geometry.forkRake / Math.tan(htAngleRad));
        const frontWheelX = htBottomXCalc + forkLength * Math.cos(Math.PI/2 - htAngleRad) +
                           this.toPixels(geometry.forkRake);
        const frontWheelY = this.groundY - this.toPixels(geometry.frontTyreRadius);

        // Seat tube top (from BB, using seat tube angle and length)
        const stAngleRad = this.angleToRadians(geometry.seatTubeAngle);
        const stLength = this.toPixels(geometry.seatTube);
        const seatTopX = bbX - stLength * Math.cos(Math.PI/2 - stAngleRad);
        const seatTopY = bbY - stLength * Math.sin(Math.PI/2 - stAngleRad);

        // Standover point (approximate - at middle of top tube)
        const standoverX = (seatTopX + htTopX) / 2;
        const standoverY = (seatTopY + htTopY) / 2;

        // Draw components
        this.drawWheel(group, rearWheelX, rearWheelY,
                       this.toPixels(modelData.rearWheel / 2),
                       this.toPixels(geometry.rearTyreRadius),
                       colorClass, 'rear');

        this.drawWheel(group, frontWheelX, frontWheelY,
                       this.toPixels(modelData.frontWheel / 2),
                       this.toPixels(geometry.frontTyreRadius),
                       colorClass, 'front');

        // Draw frame
        this.drawFrame(group, {
            bb: { x: bbX, y: bbY },
            rearWheel: { x: rearWheelX, y: rearWheelY },
            seatTop: { x: seatTopX, y: seatTopY },
            htTop: { x: htTopX, y: htTopY },
            htBottom: { x: htBottomXCalc, y: htBottomYCalc },
            frontWheel: { x: frontWheelX, y: frontWheelY }
        }, colorClass, model);

        // Draw cranks
        this.drawCranks(group, bbX, bbY, this.toPixels(geometry.crankLength), colorClass);

        // Draw measurements if enabled
        if (this.showMeasurements) {
            this.drawMeasurements(group, {
                bb: { x: bbX, y: bbY },
                standover: { x: standoverX, y: standoverY },
                bbHeight: geometry.adjustedBBHeight,
                standoverHeight: geometry.adjustedStandover,
                pedalClearance: geometry.pedalClearance,
                groundY: this.groundY
            }, colorClass);
        }

        return {
            bbX, bbY,
            frontWheelX, frontWheelY,
            rearWheelX, rearWheelY
        };
    }

    /**
     * Draw a wheel (rim + tyre)
     */
    drawWheel(group, cx, cy, rimRadius, tyreRadius, colorClass, wheelType) {
        // Tyre
        const tyre = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        tyre.setAttribute('cx', cx);
        tyre.setAttribute('cy', cy);
        tyre.setAttribute('r', tyreRadius);
        tyre.setAttribute('class', `tyre ${colorClass}-wheel`);
        tyre.setAttribute('stroke-opacity', '0.3');
        group.appendChild(tyre);

        // Rim
        const rim = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        rim.setAttribute('cx', cx);
        rim.setAttribute('cy', cy);
        rim.setAttribute('r', rimRadius);
        rim.setAttribute('class', `wheel ${colorClass}-wheel`);
        group.appendChild(rim);

        // Hub
        const hub = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        hub.setAttribute('cx', cx);
        hub.setAttribute('cy', cy);
        hub.setAttribute('r', 8);
        hub.setAttribute('fill', colorClass === 'cargo' ? '#e74c3c' : '#3498db');
        hub.setAttribute('opacity', '0.7');
        group.appendChild(hub);

        // Wheel size label
        const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        label.setAttribute('x', cx);
        label.setAttribute('y', cy + 4);
        label.setAttribute('text-anchor', 'middle');
        label.setAttribute('class', 'measurement-text');
        label.setAttribute('font-size', '10');
        label.setAttribute('fill', colorClass === 'cargo' ? '#e74c3c' : '#3498db');
        label.textContent = wheelType === 'rear' ? '700c' : '20"';
        group.appendChild(label);
    }

    /**
     * Draw the frame
     */
    drawFrame(group, points, colorClass, model) {
        const { bb, rearWheel, seatTop, htTop, htBottom, frontWheel } = points;

        // Create frame path
        const framePath = document.createElementNS('http://www.w3.org/2000/svg', 'path');

        // Chainstay (BB to rear dropout)
        // Down tube (BB to head tube bottom)
        // Seat tube (BB to seat top)
        // Top tube (seat top to head tube top)
        // Head tube (top to bottom)
        // Fork (head tube bottom to front wheel)

        const pathData = `
            M ${bb.x} ${bb.y}
            L ${rearWheel.x} ${rearWheel.y}
            M ${bb.x} ${bb.y}
            L ${seatTop.x} ${seatTop.y}
            L ${htTop.x} ${htTop.y}
            L ${htBottom.x} ${htBottom.y}
            L ${bb.x} ${bb.y}
            M ${htTop.x} ${htTop.y}
            L ${htBottom.x} ${htBottom.y}
            M ${htBottom.x} ${htBottom.y}
            L ${frontWheel.x} ${frontWheel.y}
        `;

        framePath.setAttribute('d', pathData);
        framePath.setAttribute('class', `bike-frame ${colorClass}-frame`);
        group.appendChild(framePath);

        // Seatstay (seat top to rear wheel)
        const seatstay = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        seatstay.setAttribute('x1', seatTop.x);
        seatstay.setAttribute('y1', seatTop.y);
        seatstay.setAttribute('x2', rearWheel.x);
        seatstay.setAttribute('y2', rearWheel.y);
        seatstay.setAttribute('class', `bike-frame ${colorClass}-frame`);
        seatstay.setAttribute('stroke-width', '3');
        group.appendChild(seatstay);

        // Cargo platform (simplified representation)
        if (model === 'cargo' || model === 'minimax') {
            const platformWidth = model === 'cargo' ? 180 : 140;
            const platformX = htBottom.x - this.toPixels(platformWidth / 2);
            const platformY = htBottom.y - 20;

            const platform = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            platform.setAttribute('x', platformX);
            platform.setAttribute('y', platformY);
            platform.setAttribute('width', this.toPixels(platformWidth));
            platform.setAttribute('height', 15);
            platform.setAttribute('fill', colorClass === 'cargo' ? '#e74c3c' : '#3498db');
            platform.setAttribute('opacity', '0.3');
            platform.setAttribute('rx', '3');
            group.appendChild(platform);
        }

        // BB circle
        const bbCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        bbCircle.setAttribute('cx', bb.x);
        bbCircle.setAttribute('cy', bb.y);
        bbCircle.setAttribute('r', 12);
        bbCircle.setAttribute('fill', colorClass === 'cargo' ? '#e74c3c' : '#3498db');
        bbCircle.setAttribute('opacity', '0.8');
        group.appendChild(bbCircle);

        // Seat post extension
        const seatPost = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        const seatAngle = Math.atan2(bb.y - seatTop.y, bb.x - seatTop.x);
        seatPost.setAttribute('x1', seatTop.x);
        seatPost.setAttribute('y1', seatTop.y);
        seatPost.setAttribute('x2', seatTop.x - 40 * Math.cos(seatAngle));
        seatPost.setAttribute('y2', seatTop.y - 40 * Math.sin(seatAngle));
        seatPost.setAttribute('stroke', colorClass === 'cargo' ? '#e74c3c' : '#3498db');
        seatPost.setAttribute('stroke-width', '3');
        seatPost.setAttribute('stroke-linecap', 'round');
        group.appendChild(seatPost);

        // Handlebar (simplified)
        const handlebar = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        const hbPath = `M ${htTop.x - 15} ${htTop.y - 30}
                        Q ${htTop.x} ${htTop.y - 45} ${htTop.x + 15} ${htTop.y - 30}`;
        handlebar.setAttribute('d', hbPath);
        handlebar.setAttribute('fill', 'none');
        handlebar.setAttribute('stroke', colorClass === 'cargo' ? '#e74c3c' : '#3498db');
        handlebar.setAttribute('stroke-width', '3');
        handlebar.setAttribute('stroke-linecap', 'round');
        group.appendChild(handlebar);
    }

    /**
     * Draw cranks
     */
    drawCranks(group, bbX, bbY, crankLength, colorClass) {
        const color = colorClass === 'cargo' ? '#c0392b' : '#2980b9';

        // Right crank (forward position, ~45 degrees)
        const rightCrank = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        const rightAngle = Math.PI / 4; // 45 degrees forward
        rightCrank.setAttribute('x1', bbX);
        rightCrank.setAttribute('y1', bbY);
        rightCrank.setAttribute('x2', bbX + crankLength * Math.cos(rightAngle));
        rightCrank.setAttribute('y2', bbY + crankLength * Math.sin(rightAngle));
        rightCrank.setAttribute('stroke', color);
        rightCrank.setAttribute('stroke-width', '5');
        rightCrank.setAttribute('stroke-linecap', 'round');
        group.appendChild(rightCrank);

        // Pedal
        const pedalRight = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        pedalRight.setAttribute('x', bbX + crankLength * Math.cos(rightAngle) - 15);
        pedalRight.setAttribute('y', bbY + crankLength * Math.sin(rightAngle) - 5);
        pedalRight.setAttribute('width', 30);
        pedalRight.setAttribute('height', 10);
        pedalRight.setAttribute('fill', color);
        pedalRight.setAttribute('rx', '2');
        group.appendChild(pedalRight);

        // Left crank (back position, ~225 degrees)
        const leftCrank = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        const leftAngle = Math.PI / 4 + Math.PI; // Opposite
        leftCrank.setAttribute('x1', bbX);
        leftCrank.setAttribute('y1', bbY);
        leftCrank.setAttribute('x2', bbX + crankLength * Math.cos(leftAngle));
        leftCrank.setAttribute('y2', bbY + crankLength * Math.sin(leftAngle));
        leftCrank.setAttribute('stroke', color);
        leftCrank.setAttribute('stroke-width', '5');
        leftCrank.setAttribute('stroke-linecap', 'round');
        leftCrank.setAttribute('opacity', '0.5');
        group.appendChild(leftCrank);
    }

    /**
     * Draw measurement lines
     */
    drawMeasurements(group, data, colorClass) {
        const color = colorClass === 'cargo' ? '#e74c3c' : '#3498db';
        const xOffset = colorClass === 'cargo' ? -30 : 30;

        // BB height measurement
        this.drawVerticalDimension(group, data.bb.x + xOffset, data.groundY,
                                   data.bb.x + xOffset, data.bb.y,
                                   `BB: ${Math.round(data.bbHeight)}mm`, color);

        // Standover measurement
        const standoverGroundY = data.groundY;
        const standoverTopY = standoverGroundY - this.toPixels(data.standoverHeight);
        this.drawVerticalDimension(group, data.standover.x + xOffset, standoverGroundY,
                                   data.standover.x + xOffset, standoverTopY,
                                   `Standover: ${Math.round(data.standoverHeight)}mm`, color);
    }

    /**
     * Draw a vertical dimension line
     */
    drawVerticalDimension(group, x1, y1, x2, y2, label, color) {
        // Main line
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', x1);
        line.setAttribute('y1', y1);
        line.setAttribute('x2', x2);
        line.setAttribute('y2', y2);
        line.setAttribute('stroke', color);
        line.setAttribute('stroke-width', '1');
        line.setAttribute('stroke-dasharray', '4,2');
        group.appendChild(line);

        // Top tick
        const topTick = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        topTick.setAttribute('x1', x2 - 5);
        topTick.setAttribute('y1', y2);
        topTick.setAttribute('x2', x2 + 5);
        topTick.setAttribute('y2', y2);
        topTick.setAttribute('stroke', color);
        topTick.setAttribute('stroke-width', '2');
        group.appendChild(topTick);

        // Bottom tick
        const bottomTick = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        bottomTick.setAttribute('x1', x1 - 5);
        bottomTick.setAttribute('y1', y1);
        bottomTick.setAttribute('x2', x1 + 5);
        bottomTick.setAttribute('y2', y1);
        bottomTick.setAttribute('stroke', color);
        bottomTick.setAttribute('stroke-width', '2');
        group.appendChild(bottomTick);

        // Label
        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', x1);
        text.setAttribute('y', (y1 + y2) / 2);
        text.setAttribute('fill', color);
        text.setAttribute('font-size', '10');
        text.setAttribute('font-weight', 'bold');
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('transform', `rotate(-90, ${x1}, ${(y1 + y2) / 2})`);
        text.textContent = label;
        group.appendChild(text);
    }

    /**
     * Toggle measurements display
     */
    toggleMeasurements(show) {
        this.showMeasurements = show;
    }

    /**
     * Set alignment mode
     */
    setAlignMode(mode) {
        this.alignMode = mode;
    }
}
