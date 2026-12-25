export class Level3 {
  constructor() {
    this.platforms = [];
    this.chasms = [];
    this.spawn = { x: 0, y: 0 };
    this.beacon = { x: 0, y: 0, radius: 22 };
    this.completed = false;
    this.elapsed = 0;

    this.ores = [
      { nx: 0.35, ny: 0.54, ampX: 0.04, ampY: 0.14, speed: 1.8, phase: 0, r: 16, x: 0, y: 0 },
      { nx: 0.68, ny: 0.48, ampX: 0.06, ampY: 0.11, speed: 2.2, phase: 1.7, r: 18, x: 0, y: 0 },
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
      ore.x = (ore.nx + Math.cos(this.elapsed * ore.speed + ore.phase) * ore.ampX) * width;
      ore.y = (ore.ny + Math.sin(this.elapsed * ore.speed + ore.phase) * ore.ampY) * height;
    }
  }

  update(dt, player, width, height) {
    this.elapsed += dt;
    this._updateOrePositions(width, height);

    if (this.completed) return;

    const px = player.x + player.width * 0.5;
    const py = player.y + player.height * 0.5;
    const hitRadius = 15;

    for (const ore of this.ores) {
      const dx = px - ore.x;
      const dy = py - ore.y;
      if (dx * dx + dy * dy <= (ore.r + hitRadius) ** 2) {
        player.reset(this.spawn.x, this.spawn.y);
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

    // Moving magnetic ore obstacles
    for (const ore of this.ores) {
      ctx.save();
      ctx.translate(ore.x, ore.y);

      // Magnetic field ring
      ctx.strokeStyle = `rgba(255, 94, 126, ${0.35 + pulse * 0.35})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, ore.r + 7 + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();

      // Ore core
      ctx.shadowColor = "#ff4d6d";
      ctx.shadowBlur = 14;
      ctx.fillStyle = "#d9385a";
      ctx.beginPath();
      ctx.arc(0, 0, ore.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffb3c1";
      ctx.beginPath();
      ctx.arc(-ore.r * 0.25, -ore.r * 0.25, ore.r * 0.35, 0, Math.PI * 2);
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
