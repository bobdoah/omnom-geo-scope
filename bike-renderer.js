/**
 * Bike Geometry SVG Renderer
 * Renders accurate cargo bike profiles based on geometry data
 */

class BikeRenderer {
    constructor(svgElement, options = {}) {
        this.svg = svgElement;
        this.scale = options.scale || 0.5;
        this.groundY = options.groundY || 500;
        this.offsetX = options.offsetX || 200;
        this.showMeasurements = true;
    }

    toPixels(mm) {
        return mm * this.scale;
    }

    degToRad(degrees) {
        return degrees * Math.PI / 180;
    }

    clearGroup(groupId) {
        const group = document.getElementById(groupId);
        if (group) {
            group.innerHTML = '';
        }
    }

    /**
     * Calculate all key frame points from geometry
     * Uses BB as the origin, then calculates everything relative to it
     */
    calculateFramePoints(geometry, modelData, offsetX = 0) {
        // BB (Bottom Bracket) is at origin, adjusted for ground
        const bbX = this.offsetX + offsetX;
        const bbY = this.groundY - this.toPixels(geometry.adjustedBBHeight);

        // Rear wheel: positioned using chainstay length
        // The rear axle is at chainstay distance from BB, accounting for BB drop
        const chainstayHorizontal = Math.sqrt(
            Math.pow(geometry.chainstay, 2) - Math.pow(geometry.bbDrop, 2)
        );
        const rearAxleX = bbX - this.toPixels(chainstayHorizontal);
        const rearAxleY = this.groundY - this.toPixels(geometry.rearTyreRadius);

        // Seat tube top: from BB going up at seat tube angle
        const stAngle = this.degToRad(geometry.seatTubeAngle);
        const seatTopX = bbX - this.toPixels(geometry.seatTube) * Math.cos(stAngle);
        const seatTopY = bbY - this.toPixels(geometry.seatTube) * Math.sin(stAngle);

        // Head tube top: defined by stack and reach from BB
        // Stack = vertical distance from BB center to top of head tube
        // Reach = horizontal distance from BB center to top of head tube
        const htTopX = bbX + this.toPixels(geometry.reach);
        const htTopY = this.groundY - this.toPixels(geometry.adjustedBBHeight + geometry.adjustedStack);

        // Head tube bottom: from top, going down at head tube angle
        const htAngle = this.degToRad(geometry.headTubeAngle);
        const htBottomX = htTopX + this.toPixels(geometry.headTubeLength) * Math.cos(htAngle);
        const htBottomY = htTopY + this.toPixels(geometry.headTubeLength) * Math.sin(htAngle);

        // Front wheel: fork extends from head tube bottom
        // Fork length calculated to put wheel on ground
        // The fork follows the head tube angle, then has rake (offset)
        const forkLength = (geometry.frontTyreRadius - (geometry.adjustedBBHeight - geometry.adjustedStack + geometry.headTubeLength * Math.sin(htAngle))) / Math.sin(htAngle);

        // Actually, let's calculate front axle position more directly:
        // We know the front wheel must touch the ground at y = groundY - frontTyreRadius
        // The fork follows the head tube angle from htBottom
        const frontAxleY = this.groundY - this.toPixels(geometry.frontTyreRadius);

        // Calculate how far along the fork line we need to go to reach that Y
        const forkDeltaY = frontAxleY - htBottomY;
        const forkDeltaX = forkDeltaY / Math.tan(htAngle);

        // Add fork rake (offset perpendicular to the steering axis)
        const rakeX = this.toPixels(geometry.forkRake) * Math.sin(htAngle);
        const rakeY = -this.toPixels(geometry.forkRake) * Math.cos(htAngle);

        const frontAxleX = htBottomX + forkDeltaX + rakeX;

        // Fork crown (where fork meets head tube) - slightly below htBottom
        const forkCrownX = htBottomX;
        const forkCrownY = htBottomY;

        // Calculate effective top tube connection points
        // Top tube typically connects at the top of the head tube
        // and somewhere along the seat tube (not necessarily at the top)
        const topTubeRearX = seatTopX + (bbX - seatTopX) * 0.05; // Slightly below seat top
        const topTubeRearY = seatTopY + (bbY - seatTopY) * 0.05;

        return {
            bb: { x: bbX, y: bbY },
            rearAxle: { x: rearAxleX, y: rearAxleY },
            seatTop: { x: seatTopX, y: seatTopY },
            topTubeRear: { x: topTubeRearX, y: topTubeRearY },
            htTop: { x: htTopX, y: htTopY },
            htBottom: { x: htBottomX, y: htBottomY },
            forkCrown: { x: forkCrownX, y: forkCrownY },
            frontAxle: { x: frontAxleX, y: frontAxleY }
        };
    }

    /**
     * Render a complete bike
     */
    renderBike(groupId, geometry, model, modelData, color, label, offsetX = 0) {
        const group = document.getElementById(groupId);
        if (!group) return null;

        group.innerHTML = '';

        const points = this.calculateFramePoints(geometry, modelData, offsetX);

        // Draw in order: wheels, frame, components, measurements
        this.drawWheel(group, points.rearAxle.x, points.rearAxle.y,
            this.toPixels(modelData.rearWheel / 2),
            this.toPixels(geometry.rearTyreRadius),
            color, '700c');

        this.drawWheel(group, points.frontAxle.x, points.frontAxle.y,
            this.toPixels(modelData.frontWheel / 2),
            this.toPixels(geometry.frontTyreRadius),
            color, '20"');

        this.drawCargoFrame(group, points, color, model);
        this.drawCranks(group, points.bb.x, points.bb.y,
            this.toPixels(geometry.crankLength), color);

        if (this.showMeasurements) {
            this.drawMeasurements(group, points, geometry, color, label);
        }

        // Draw label
        this.drawLabel(group, points.bb.x, this.groundY + 20, label, color);

        return points;
    }

    /**
     * Draw a wheel with rim, tyre, hub, and spokes
     */
    drawWheel(group, cx, cy, rimRadius, tyreRadius, color, sizeLabel) {
        // Tyre (outer)
        const tyre = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        tyre.setAttribute('cx', cx);
        tyre.setAttribute('cy', cy);
        tyre.setAttribute('r', tyreRadius);
        tyre.setAttribute('fill', 'none');
        tyre.setAttribute('stroke', color);
        tyre.setAttribute('stroke-width', '3');
        tyre.setAttribute('opacity', '0.3');
        group.appendChild(tyre);

        // Rim
        const rim = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        rim.setAttribute('cx', cx);
        rim.setAttribute('cy', cy);
        rim.setAttribute('r', rimRadius);
        rim.setAttribute('fill', 'none');
        rim.setAttribute('stroke', color);
        rim.setAttribute('stroke-width', '2');
        group.appendChild(rim);

        // Hub
        const hub = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        hub.setAttribute('cx', cx);
        hub.setAttribute('cy', cy);
        hub.setAttribute('r', 6);
        hub.setAttribute('fill', color);
        hub.setAttribute('opacity', '0.7');
        group.appendChild(hub);

        // Spokes (simplified - just 4)
        for (let i = 0; i < 4; i++) {
            const angle = (i * Math.PI / 2) + Math.PI / 4;
            const spoke = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            spoke.setAttribute('x1', cx + 6 * Math.cos(angle));
            spoke.setAttribute('y1', cy + 6 * Math.sin(angle));
            spoke.setAttribute('x2', cx + rimRadius * 0.95 * Math.cos(angle));
            spoke.setAttribute('y2', cy + rimRadius * 0.95 * Math.sin(angle));
            spoke.setAttribute('stroke', color);
            spoke.setAttribute('stroke-width', '0.5');
            spoke.setAttribute('opacity', '0.4');
            group.appendChild(spoke);
        }

        // Size label
        const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        label.setAttribute('x', cx);
        label.setAttribute('y', cy + 3);
        label.setAttribute('text-anchor', 'middle');
        label.setAttribute('font-size', '9');
        label.setAttribute('fill', color);
        label.setAttribute('font-weight', 'bold');
        label.textContent = sizeLabel;
        group.appendChild(label);
    }

    /**
     * Draw cargo bike frame
     */
    drawCargoFrame(group, points, color, model) {
        const { bb, rearAxle, seatTop, topTubeRear, htTop, htBottom, forkCrown, frontAxle } = points;
        const strokeWidth = 3;

        // Create all frame tubes as separate paths for clarity

        // 1. Chainstays (BB to rear axle)
        this.drawTube(group, bb.x, bb.y, rearAxle.x, rearAxle.y, color, strokeWidth);

        // 2. Seat stays (seat tube area to rear axle)
        // Connect from a point partway up the seat tube
        const seatStayStartX = seatTop.x + (bb.x - seatTop.x) * 0.3;
        const seatStayStartY = seatTop.y + (bb.y - seatTop.y) * 0.3;
        this.drawTube(group, seatStayStartX, seatStayStartY, rearAxle.x, rearAxle.y, color, strokeWidth - 1);

        // 3. Seat tube (BB to seat top)
        this.drawTube(group, bb.x, bb.y, seatTop.x, seatTop.y, color, strokeWidth);

        // 4. Down tube / backbone (BB to head tube bottom area)
        // On cargo bikes, this is the main structural member
        this.drawTube(group, bb.x, bb.y, htBottom.x, htBottom.y, color, strokeWidth + 1);

        // 5. Top tube (seat area to head tube top)
        this.drawTube(group, topTubeRear.x, topTubeRear.y, htTop.x, htTop.y, color, strokeWidth);

        // 6. Head tube
        this.drawTube(group, htTop.x, htTop.y, htBottom.x, htBottom.y, color, strokeWidth + 2);

        // 7. Fork (head tube bottom to front axle)
        this.drawTube(group, forkCrown.x, forkCrown.y, frontAxle.x, frontAxle.y, color, strokeWidth);

        // 8. Cargo platform / rack (between head tube and front wheel)
        this.drawCargoPlatform(group, htBottom, frontAxle, color, model);

        // BB shell
        const bbShell = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        bbShell.setAttribute('cx', bb.x);
        bbShell.setAttribute('cy', bb.y);
        bbShell.setAttribute('r', 10);
        bbShell.setAttribute('fill', color);
        bbShell.setAttribute('opacity', '0.8');
        group.appendChild(bbShell);

        // Seat post
        const seatAngle = Math.atan2(bb.y - seatTop.y, bb.x - seatTop.x);
        const seatPostEndX = seatTop.x - 35 * Math.cos(seatAngle);
        const seatPostEndY = seatTop.y - 35 * Math.sin(seatAngle);
        this.drawTube(group, seatTop.x, seatTop.y, seatPostEndX, seatPostEndY, color, 2);

        // Saddle (simplified)
        const saddle = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
        saddle.setAttribute('cx', seatPostEndX);
        saddle.setAttribute('cy', seatPostEndY - 5);
        saddle.setAttribute('rx', 20);
        saddle.setAttribute('ry', 6);
        saddle.setAttribute('fill', color);
        saddle.setAttribute('opacity', '0.5');
        group.appendChild(saddle);

        // Stem and handlebar
        this.drawHandlebar(group, htTop, color);
    }

    /**
     * Draw a frame tube
     */
    drawTube(group, x1, y1, x2, y2, color, strokeWidth) {
        const tube = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        tube.setAttribute('x1', x1);
        tube.setAttribute('y1', y1);
        tube.setAttribute('x2', x2);
        tube.setAttribute('y2', y2);
        tube.setAttribute('stroke', color);
        tube.setAttribute('stroke-width', strokeWidth);
        tube.setAttribute('stroke-linecap', 'round');
        group.appendChild(tube);
    }

    /**
     * Draw cargo platform
     */
    drawCargoPlatform(group, htBottom, frontAxle, color, model) {
        // Platform extends from near head tube toward front wheel
        const platformLength = model === 'cargo' ? 120 : 90;
        const platformHeight = 12;

        // Position platform above the front wheel area
        const platformY = htBottom.y - 15;
        const platformStartX = htBottom.x + 10;

        const platform = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        platform.setAttribute('x', platformStartX);
        platform.setAttribute('y', platformY);
        platform.setAttribute('width', platformLength);
        platform.setAttribute('height', platformHeight);
        platform.setAttribute('fill', color);
        platform.setAttribute('opacity', '0.25');
        platform.setAttribute('rx', '3');
        group.appendChild(platform);

        // Platform support struts
        const strutStartX = platformStartX + platformLength * 0.3;
        const strutEndX = frontAxle.x - 10;
        this.drawTube(group, strutStartX, platformY + platformHeight,
            strutEndX, frontAxle.y - 15, color, 1.5);

        const strutStartX2 = platformStartX + platformLength * 0.7;
        this.drawTube(group, strutStartX2, platformY + platformHeight,
            strutEndX + 15, frontAxle.y - 15, color, 1.5);
    }

    /**
     * Draw handlebar
     */
    drawHandlebar(group, htTop, color) {
        // Stem
        const stemLength = 25;
        const stemAngle = -0.3; // Slightly upward
        const stemEndX = htTop.x + stemLength * Math.cos(stemAngle);
        const stemEndY = htTop.y - 20 + stemLength * Math.sin(stemAngle);

        this.drawTube(group, htTop.x, htTop.y - 20, stemEndX, stemEndY, color, 2);

        // Handlebar (curved)
        const hb = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        const hbPath = `M ${stemEndX - 25} ${stemEndY + 10}
                        Q ${stemEndX} ${stemEndY - 15} ${stemEndX + 25} ${stemEndY + 10}`;
        hb.setAttribute('d', hbPath);
        hb.setAttribute('fill', 'none');
        hb.setAttribute('stroke', color);
        hb.setAttribute('stroke-width', '3');
        hb.setAttribute('stroke-linecap', 'round');
        group.appendChild(hb);
    }

    /**
     * Draw cranks with pedals
     */
    drawCranks(group, bbX, bbY, crankLength, color) {
        // Show crank at lowest position for ground clearance visualization
        const crankAngle = Math.PI / 2; // Pointing straight down

        // Right crank (down)
        this.drawTube(group, bbX, bbY,
            bbX + crankLength * Math.cos(crankAngle),
            bbY + crankLength * Math.sin(crankAngle),
            color, 4);

        // Pedal at bottom
        const pedalX = bbX + crankLength * Math.cos(crankAngle);
        const pedalY = bbY + crankLength * Math.sin(crankAngle);

        const pedal = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        pedal.setAttribute('x', pedalX - 12);
        pedal.setAttribute('y', pedalY - 4);
        pedal.setAttribute('width', 24);
        pedal.setAttribute('height', 8);
        pedal.setAttribute('fill', color);
        pedal.setAttribute('rx', '2');
        group.appendChild(pedal);

        // Left crank (up, faded)
        const leftAngle = crankAngle + Math.PI;
        const leftCrank = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        leftCrank.setAttribute('x1', bbX);
        leftCrank.setAttribute('y1', bbY);
        leftCrank.setAttribute('x2', bbX + crankLength * Math.cos(leftAngle));
        leftCrank.setAttribute('y2', bbY + crankLength * Math.sin(leftAngle));
        leftCrank.setAttribute('stroke', color);
        leftCrank.setAttribute('stroke-width', '4');
        leftCrank.setAttribute('stroke-linecap', 'round');
        leftCrank.setAttribute('opacity', '0.4');
        group.appendChild(leftCrank);
    }

    /**
     * Draw measurement annotations
     */
    drawMeasurements(group, points, geometry, color, label) {
        const { bb, seatTop, htTop } = points;

        // Offset measurements based on which bike (left or right)
        const isFirstBike = label.includes('A)');
        const xOffset = isFirstBike ? -40 : 40;

        // BB height (most important for ground clearance)
        this.drawVerticalDimension(
            group,
            bb.x + xOffset,
            this.groundY,
            bb.x + xOffset,
            bb.y,
            `BB: ${Math.round(geometry.adjustedBBHeight)}`,
            color
        );

        // Standover height
        const standoverX = (seatTop.x + htTop.x) / 2;
        const standoverY = this.groundY - this.toPixels(geometry.adjustedStandover);

        this.drawVerticalDimension(
            group,
            standoverX + xOffset,
            this.groundY,
            standoverX + xOffset,
            standoverY,
            `SO: ${Math.round(geometry.adjustedStandover)}`,
            color
        );

        // Pedal clearance line (horizontal from pedal to ground)
        const pedalY = bb.y + this.toPixels(geometry.crankLength);
        const clearanceLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        clearanceLine.setAttribute('x1', bb.x - 30);
        clearanceLine.setAttribute('y1', pedalY);
        clearanceLine.setAttribute('x2', bb.x + 30);
        clearanceLine.setAttribute('y2', pedalY);
        clearanceLine.setAttribute('stroke', color);
        clearanceLine.setAttribute('stroke-width', '1');
        clearanceLine.setAttribute('stroke-dasharray', '3,3');
        clearanceLine.setAttribute('opacity', '0.6');
        group.appendChild(clearanceLine);

        // Clearance value
        const clearanceText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        clearanceText.setAttribute('x', bb.x + xOffset + (isFirstBike ? -10 : 10));
        clearanceText.setAttribute('y', (pedalY + this.groundY) / 2);
        clearanceText.setAttribute('fill', color);
        clearanceText.setAttribute('font-size', '9');
        clearanceText.setAttribute('font-weight', 'bold');
        clearanceText.textContent = `${Math.round(geometry.pedalClearance)}mm`;
        group.appendChild(clearanceText);
    }

    /**
     * Draw vertical dimension with ticks
     */
    drawVerticalDimension(group, x1, y1, x2, y2, label, color) {
        // Dimension line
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
        this.drawTick(group, x2, y2, color);
        // Bottom tick
        this.drawTick(group, x1, y1, color);

        // Label (rotated)
        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', x1);
        text.setAttribute('y', (y1 + y2) / 2);
        text.setAttribute('fill', color);
        text.setAttribute('font-size', '9');
        text.setAttribute('font-weight', 'bold');
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('transform', `rotate(-90, ${x1}, ${(y1 + y2) / 2})`);
        text.textContent = label;
        group.appendChild(text);
    }

    /**
     * Draw dimension tick mark
     */
    drawTick(group, x, y, color) {
        const tick = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        tick.setAttribute('x1', x - 4);
        tick.setAttribute('y1', y);
        tick.setAttribute('x2', x + 4);
        tick.setAttribute('y2', y);
        tick.setAttribute('stroke', color);
        tick.setAttribute('stroke-width', '2');
        group.appendChild(tick);
    }

    /**
     * Draw bike label
     */
    drawLabel(group, x, y, label, color) {
        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', x);
        text.setAttribute('y', y);
        text.setAttribute('fill', color);
        text.setAttribute('font-size', '12');
        text.setAttribute('font-weight', 'bold');
        text.setAttribute('text-anchor', 'middle');
        text.textContent = label;
        group.appendChild(text);
    }

    toggleMeasurements(show) {
        this.showMeasurements = show;
    }
}
