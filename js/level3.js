export class Level3 {
  constructor() {
    this.platforms = [];
    this.chasms = [];
    this.spawn = { x: 0, y: 0 };
    this.beacon = { x: 0, y: 0, radius: 22 };
    this.completed = false;
    this.elapsed = 0;

    // Each ore cycles: 3.0s patrol -> 1.5s tremor warning -> 2.0s active tremor
    this.cycleDuration = 6.5;
    this.ores = [
      { nx: 0.35, ny: 0.54, ampX: 0.045, ampY: 0.14, speed: 1.7, phase: 0, baseR: 16, r: 16, x: 0, y: 0, state: "patrol" },
      { nx: 0.68, ny: 0.48, ampX: 0.06, ampY: 0.11, speed: 2.1, phase: 2.2, baseR: 18, r: 18, x: 0, y: 0, state: "patrol" },
    ];
  }

  resize(width, height) {
    const leftY = height * 0.72;
    const midY = height * 0.58;
    const rightY = height * 0.66;

    const leftEnd = width * 0.24;
    const midStart = width * 0.46;
    const midEnd = width * 0.58;
    const rightStart = width * 0.79;

    this.platforms = [
      { x: 0, y: leftY, width: leftEnd, height: height - leftY },
      { x: midStart, y: midY, width: midEnd - midStart, height: height - midY },
      { x: rightStart, y: rightY, width: width - rightStart, height: height - rightY },
    ];

    this.chasms = [
      { x: leftEnd, y: leftY, width: midStart - leftEnd },
      { x: midEnd, y: midY, width: rightStart - midEnd },
    ];

    this.spawn = {
      x: width * 0.08,
      y: leftY - 46,
    };

    this.beacon = {
      x: width * 0.9,
      y: rightY - 26,
      radius: 22,
    };

    this._updateOrePositions(width, height);
  }

  getNodeConfigs() {
    return [
      { id: "A", label: "NODE A", nx: 0.21, ny: 0.67, angle: -0.4 },
      { id: "B", label: "NODE B", nx: 0.52, ny: 0.53, angle: Math.PI + 0.3 },
      { id: "C", label: "NODE C", nx: 0.82, ny: 0.61, angle: Math.PI - 0.2 },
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

  update(dt, player, width, height) {
    this.elapsed += dt;
    this._updateOrePositions(width, height);

    if (this.completed) return;

    for (const ore of this.ores) {
      if (this._circleIntersectsRect(ore.x, ore.y, ore.r, player.x, player.y, player.width, player.height)) {
        return "Struck by a magnetic ore tremor.";
      }
    }
    return null;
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

    // Moving magnetic ore obstacles with warning & tremor animations
    for (const ore of this.ores) {
      ctx.save();
      ctx.translate(ore.x, ore.y);

      if (ore.state === "warning") {
        // Dashed amber-red warning ring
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
        // Expanding magnetic shockwave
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

      // Rotating inner ore core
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

      // Bright core highlight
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
}
