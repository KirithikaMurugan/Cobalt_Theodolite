export class Level5 {
  constructor() {
    this.platforms = [];
    this.chasms = [];
    this.spawn = { x: 0, y: 0 };
    this.beacon = { x: 0, y: 0, radius: 22 };
    this.completed = false;
    this.elapsed = 0;

    // Supply throughput system
    this.leftSupply = 55;
    this.rightSupply = 55;
    this.balance = 0.5;
    this.totalThroughput = 24;
    this.drainRate = 12;

    // Moving magnetic ore tremors
    this.cycleDuration = 6.5;
    this.ores = [
      { nx: 0.28, ny: 0.56, ampX: 0.03, ampY: 0.13, speed: 1.8, phase: 0, baseR: 15, r: 15, x: 0, y: 0, state: "patrol" },
      { nx: 0.52, ny: 0.48, ampX: 0.035, ampY: 0.12, speed: 2.0, phase: 2.1, baseR: 16, r: 16, x: 0, y: 0, state: "patrol" },
      { nx: 0.76, ny: 0.52, ampX: 0.03, ampY: 0.13, speed: 2.2, phase: 4.2, baseR: 16, r: 16, x: 0, y: 0, state: "patrol" },
    ];
  }

  resize(width, height) {
    const y1 = height * 0.76;
    const y2 = height * 0.64;
    const y3 = height * 0.54;
    const y4 = height * 0.62;

    const p1End = width * 0.19;
    const p2Start = width * 0.36;
    const p2End = width * 0.45;
    const p3Start = width * 0.6;
    const p3End = width * 0.69;
    const p4Start = width * 0.84;

    this.platforms = [
      { x: 0, y: y1, width: p1End, height: height - y1 },
      { x: p2Start, y: y2, width: p2End - p2Start, height: height - y2 },
      { x: p3Start, y: y3, width: p3End - p3Start, height: height - y3 },
      { x: p4Start, y: y4, width: width - p4Start, height: height - y4 },
    ];

    this.chasms = [
      { x: p1End, y: y1, width: p2Start - p1End },
      { x: p2End, y: y2, width: p3Start - p2End },
      { x: p3End, y: y3, width: p4Start - p3End },
    ];

    this.spawn = { x: width * 0.06, y: y1 - 46 };
    this.beacon = { x: width * 0.92, y: y4 - 26, radius: 22 };

    this._updateOrePositions(width, height);
  }

  getNodeConfigs() {
    return [
      { id: "A", label: "NODE A", nx: 0.17, ny: 0.71, angle: -0.4 },
      { id: "B", label: "NODE B", nx: 0.405, ny: 0.59, angle: Math.PI + 0.3 },
      { id: "C", label: "NODE C", nx: 0.645, ny: 0.49, angle: Math.PI + 0.2 },
      { id: "D", label: "NODE D", nx: 0.86, ny: 0.57, angle: Math.PI - 0.2 },
    ];
  }

  _updateOrePositions(width, height) {
    for (const ore of this.ores) {
      const cycleTime = (this.elapsed + ore.phase) % this.cycleDuration;
      if (cycleTime < 3.0) {
        ore.state = "patrol";
        ore.r = ore.baseR;
      } else if (cycleTime < 4.5) {
        ore.state = "warning";
        ore.r = ore.baseR;
      } else {
        ore.state = "tremor";
        ore.r = ore.baseR + 7;
      }

      const jitter = ore.state === "warning" ? Math.sin(this.elapsed * 42) * 2.5 : 0;
      const t = this.elapsed * ore.speed + ore.phase;
      ore.x = (ore.nx + Math.cos(t) * ore.ampX) * width + jitter;
      ore.y = (ore.ny + Math.sin(t * 1.3) * ore.ampY) * height;
    }
  }

  _circleIntersectsRect(cx, cy, cr, rx, ry, rw, rh) {
    const closestX = Math.max(rx, Math.min(cx, rx + rw));
    const closestY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy <= cr * cr;
  }

  _resetLevel(player) {
    this.leftSupply = 55;
    this.rightSupply = 55;
    this.balance = 0.5;
    player.reset(this.spawn.x, this.spawn.y);
  }

  update(dt, player, width, height, input) {
    this.elapsed += dt;
    this._updateOrePositions(width, height);

    if (this.completed) return;

    if (input) {
      if (input.isKeyDown("KeyZ") || input.isKeyDown("BracketLeft")) {
        this.balance = Math.max(0.1, this.balance - 0.65 * dt);
      }
      if (input.isKeyDown("KeyX") || input.isKeyDown("BracketRight")) {
        this.balance = Math.min(0.9, this.balance + 0.65 * dt);
      }
    }

    const leftIn = this.totalThroughput * (1 - this.balance);
    const rightIn = this.totalThroughput * this.balance;

    this.leftSupply = Math.max(0, Math.min(100, this.leftSupply + (leftIn - this.drainRate) * dt));
    this.rightSupply = Math.max(0, Math.min(100, this.rightSupply + (rightIn - this.drainRate) * dt));

    if (this.leftSupply <= 0 || this.rightSupply <= 0 || this.leftSupply >= 100 || this.rightSupply >= 100) {
      this._resetLevel(player);
      return;
    }

    for (const ore of this.ores) {
      if (this._circleIntersectsRect(ore.x, ore.y, ore.r, player.x, player.y, player.width, player.height)) {
        this._resetLevel(player);
        break;
      }
    }
  }

  checkBeacon(player) {
    if (this.completed) return true;
    const px = player.x + player.width * 0.5;
    const py = player.y + player.height * 0.5;
    const dx = px - this.beacon.x;
    const dy = py - this.beacon.y;
    if (dx * dx + dy * dy <= (this.beacon.radius + 16) ** 2) {
      this.completed = true;
    }
    return this.completed;
  }

  render(ctx, width, height, pulse) {
    for (const p of this.platforms) {
      ctx.save();
      const rockGrad = ctx.createLinearGradient(0, p.y, 0, height);
      rockGrad.addColorStop(0, "#12294a");
      rockGrad.addColorStop(0.12, "#0b1a33");
      rockGrad.addColorStop(1, "#040914");
      ctx.fillStyle = rockGrad;
      ctx.fillRect(p.x, p.y, p.width, p.height);

      ctx.fillStyle = "#2b7fff";
      ctx.fillRect(p.x, p.y, p.width, 3);
      ctx.restore();
    }

    for (const c of this.chasms) {
      ctx.save();
      ctx.fillStyle = "rgba(4, 9, 20, 0.85)";
      ctx.fillRect(c.x, c.y, c.width, height - c.y);
      ctx.restore();
    }

    // Output Chutes
    this._renderChute(ctx, width * 0.1, height * 0.28, "CHUTE L", this.leftSupply);
    this._renderChute(ctx, width * 0.9, height * 0.28, "CHUTE R", this.rightSupply);

    ctx.save();
    ctx.fillStyle = "rgba(184, 216, 255, 0.85)";
    ctx.font = "600 12px Consolas, monospace";
    ctx.textAlign = "center";
    const leftPct = Math.round((1 - this.balance) * 100);
    ctx.fillText(`THROUGHPUT SPLIT (Z / X): ${leftPct}% L  |  ${100 - leftPct}% R`, width * 0.5, 72);
    ctx.restore();

    // Moving magnetic ore tremors
    for (const ore of this.ores) {
      ctx.save();
      ctx.translate(ore.x, ore.y);

      if (ore.state === "warning") {
        ctx.save();
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, ore.baseR + 14 + Math.sin(this.elapsed * 18) * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = "#ffd166";
        ctx.font = "700 11px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText("! TREMOR !", 0, -ore.baseR - 18);
      } else if (ore.state === "tremor") {
        ctx.strokeStyle = `rgba(255, 77, 109, ${0.55 + pulse * 0.4})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, ore.r + 10 + pulse * 6, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.strokeStyle = `rgba(255, 94, 126, ${0.3 + pulse * 0.3})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, ore.r + 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.save();
      ctx.rotate(this.elapsed * (ore.state === "tremor" ? 4.5 : 1.5));
      ctx.shadowColor = ore.state === "warning" ? "#ffd166" : "#ff4d6d";
      ctx.shadowBlur = ore.state === "tremor" ? 22 : 12;
      ctx.fillStyle = ore.state === "tremor" ? "#ff3358" : "#d9385a";
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const rad = i % 2 === 0 ? ore.r : ore.r * 0.78;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = ore.state === "warning" ? "#fff3b0" : "#ffb3c1";
      ctx.beginPath();
      ctx.arc(0, 0, ore.baseR * 0.32, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Survey Beacon
    ctx.save();
    ctx.translate(this.beacon.x, this.beacon.y);
    ctx.shadowColor = this.completed ? "#4dffb8" : "#3fa9ff";
    ctx.shadowBlur = 16 + pulse * 10;

    ctx.strokeStyle = this.completed ? "#4dffb8" : "#6bc4ff";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, this.beacon.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = this.completed
      ? "rgba(77, 255, 184, 0.45)"
      : `rgba(63, 169, 255, ${0.25 + pulse * 0.3})`;
    ctx.beginPath();
    ctx.arc(0, 0, this.beacon.radius * 0.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#dcecff";
    ctx.font = "600 11px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillText("BEACON", 0, -this.beacon.radius - 8);
    ctx.restore();
  }

  _renderChute(ctx, x, y, label, supply) {
    const w = 38;
    const h = 76;
    const isDanger = supply < 20 || supply > 85;

    ctx.save();
    ctx.translate(x - w * 0.5, y);

    ctx.fillStyle = "rgba(8, 22, 44, 0.85)";
    ctx.strokeStyle = isDanger ? "#ff6b6b" : "#4db2ff";
    ctx.lineWidth = 2;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeRect(0, 0, w, h);

    const fillH = (supply / 100) * (h - 6);
    ctx.fillStyle = isDanger ? "#ff6b6b" : "#3fa9ff";
    ctx.fillRect(3, h - 3 - fillH, w - 6, fillH);

    ctx.fillStyle = "#dcecff";
    ctx.font = "600 11px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillText(label, w * 0.5, -8);
    ctx.fillText(`${Math.round(supply)}%`, w * 0.5, h + 16);

    ctx.restore();
  }
}
