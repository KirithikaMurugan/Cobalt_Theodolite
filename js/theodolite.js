export class TheodoliteSystem {
  constructor() {
    this.nodes = [
      { id: "A", label: "NODE A", nx: 0.25, ny: 0.62, x: 0, y: 0, angle: -0.35 },
      { id: "B", label: "NODE B", nx: 0.75, ny: 0.52, x: 0, y: 0, angle: Math.PI + 0.35 },
    ];
    this.activeIndex = 0;
    this.pulse = 0;
    this.keyboardRotateSpeed = 1.6; // radians per second
    this._tabWasDown = false;
    this.alignmentTolerance = 0.075; // ~4.3 degrees
    this.alignment = {
      nodeAAligned: false,
      nodeBAligned: false,
      bridgeActive: false,
    };
  }

  resize(width, height) {
    for (const node of this.nodes) {
      node.x = node.nx * width;
      node.y = node.ny * height;
    }
  }

  get activeNode() {
    return this.nodes[this.activeIndex];
  }

  update(dt, input, mode) {
    this.pulse = (Math.sin(performance.now() * 0.0025) + 1) * 0.5;

    if (mode === "menu") {
      this.nodes[0].angle += dt * 0.3;
      this.nodes[1].angle -= dt * 0.25;
      this._updateAlignment();
      return;
    }

    // Switch active node with 1, 2, or Tab
    if (input.isKeyDown("Digit1")) this.activeIndex = 0;
    if (input.isKeyDown("Digit2")) this.activeIndex = 1;

    const tabDown = input.isKeyDown("Tab");
    if (tabDown && !this._tabWasDown) {
      this.activeIndex = (this.activeIndex + 1) % this.nodes.length;
    }
    this._tabWasDown = tabDown;

    const active = this.activeNode;

    // Keyboard fine rotation (Q / E)
    const rotLeft = input.isKeyDown("KeyQ");
    const rotRight = input.isKeyDown("KeyE");
    if (rotLeft || rotRight) {
      const dir = (rotRight ? 1 : 0) - (rotLeft ? 1 : 0);
      active.angle += dir * this.keyboardRotateSpeed * dt;
    } else if (input.pointer.hasMoved) {
      // Mouse/pointer aiming toward cursor
      const dx = input.pointer.x - active.x;
      const dy = input.pointer.y - active.y;
      if (dx * dx + dy * dy > 16) {
        active.angle = Math.atan2(dy, dx);
      }
    }

    this._updateAlignment();
  }

  _normalizeAngleDiff(a, b) {
    let diff = (a - b) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return Math.abs(diff);
  }

  _updateAlignment() {
    const [nodeA, nodeB] = this.nodes;
    const angleAB = Math.atan2(nodeB.y - nodeA.y, nodeB.x - nodeA.x);
    const angleBA = angleAB + Math.PI;

    const aAligned = this._normalizeAngleDiff(nodeA.angle, angleAB) <= this.alignmentTolerance;
    const bAligned = this._normalizeAngleDiff(nodeB.angle, angleBA) <= this.alignmentTolerance;

    this.alignment.nodeAAligned = aAligned;
    this.alignment.nodeBAligned = bAligned;
    this.alignment.bridgeActive = aAligned && bAligned;
  }

  getBridgeSegment() {
    if (!this.alignment.bridgeActive) return null;
    return {
      x1: this.nodes[0].x,
      y1: this.nodes[0].y,
      x2: this.nodes[1].x,
      y2: this.nodes[1].y,
    };
  }

  render(ctx, width, height, mode) {
    const [nodeA, nodeB] = this.nodes;

    // Survey baseline between Node A and Node B
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = this.alignment.bridgeActive
      ? "rgba(77, 255, 184, 0.35)"
      : "rgba(77, 178, 255, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(nodeA.x, nodeA.y);
    ctx.lineTo(nodeB.x, nodeB.y);
    ctx.stroke();
    ctx.restore();

    if (this.alignment.bridgeActive) {
      this._renderLaserBridge(ctx, nodeA, nodeB);
    }

    const sightLength = Math.max(width, height) * 0.9;

    for (let i = 0; i < this.nodes.length; i++) {
      const node = this.nodes[i];
      const isActive = mode === "playing" && i === this.activeIndex;
      const isAligned = i === 0 ? this.alignment.nodeAAligned : this.alignment.nodeBAligned;
      this._renderNode(ctx, node, isActive, isAligned, sightLength);
    }
  }

  _renderLaserBridge(ctx, nodeA, nodeB) {
    ctx.save();

    // Outer cobalt-cyan laser glow
    ctx.shadowColor = "#3fe8ff";
    ctx.shadowBlur = 18 + this.pulse * 10;
    ctx.strokeStyle = "rgba(63, 210, 255, 0.65)";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(nodeA.x, nodeA.y);
    ctx.lineTo(nodeB.x, nodeB.y);
    ctx.stroke();

    // Inner bright core
    ctx.shadowBlur = 6;
    ctx.strokeStyle = "#e0fbff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(nodeA.x, nodeA.y);
    ctx.lineTo(nodeB.x, nodeB.y);
    ctx.stroke();

    // Traveling energy pulses along the bridge
    const t = (performance.now() * 0.0008) % 1;
    for (let i = 0; i < 3; i++) {
      const u = (t + i / 3) % 1;
      const px = nodeA.x + (nodeB.x - nodeA.x) * u;
      const py = nodeA.y + (nodeB.y - nodeA.y) * u;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _renderNode(ctx, node, isActive, isAligned, sightLength) {
    const radius = isActive ? 26 : 21;

    ctx.save();
    ctx.translate(node.x, node.y);

    // Cobalt-alloy tripod legs
    ctx.strokeStyle = isActive ? "#5eb8ff" : "rgba(77, 150, 225, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-14, 28);
    ctx.moveTo(0, 0);
    ctx.lineTo(14, 28);
    ctx.stroke();

    // Sight direction beam
    ctx.save();
    ctx.rotate(node.angle);
    const beamGrad = ctx.createLinearGradient(0, 0, sightLength, 0);
    beamGrad.addColorStop(0, isActive ? "rgba(124, 232, 255, 0.9)" : "rgba(63, 169, 255, 0.45)");
    beamGrad.addColorStop(1, "rgba(63, 169, 255, 0)");
    ctx.strokeStyle = beamGrad;
    ctx.lineWidth = isActive ? 2.2 : 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(sightLength, 0);
    ctx.stroke();

    // Sightline arrow/reticle near scope
    ctx.fillStyle = isActive ? "#a8ecff" : "#5eb8ff";
    ctx.beginPath();
    ctx.moveTo(radius + 14, 0);
    ctx.lineTo(radius + 5, -4);
    ctx.lineTo(radius + 5, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Outer cobalt-alloy azimuth ring
    ctx.strokeStyle = isAligned ? "#4dffb8" : isActive ? "#7ce8ff" : "#ff7a59";
    ctx.lineWidth = isActive ? 2.5 : 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Degree tick marks
    ctx.strokeStyle = "rgba(130, 200, 255, 0.45)";
    ctx.lineWidth = 1;
    for (let t = 0; t < 12; t++) {
      const a = (t * Math.PI * 2) / 12;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (radius - 4), Math.sin(a) * (radius - 4));
      ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
      ctx.stroke();
    }

    // Center lens core
    ctx.fillStyle = isActive
      ? `rgba(124, 232, 255, ${0.55 + this.pulse * 0.35})`
      : "rgba(43, 127, 255, 0.5)";
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();

    // Angle & node label
    const deg = (((node.angle * 180) / Math.PI) % 360 + 360) % 360;
    ctx.fillStyle = isActive ? "#eaf6ff" : "rgba(184, 216, 255, 0.75)";
    ctx.font = "600 11px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillText(`${node.label} ${deg.toFixed(1)}°`, 0, -radius - 10);

    ctx.restore();
  }
}
