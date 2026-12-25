export class Level2 {
  constructor() {
    this.platforms = [];
    this.chasms = [];
    this.spawn = { x: 0, y: 0 };
    this.beacon = { x: 0, y: 0, radius: 22 };
    this.completed = false;
  }

  resize(width, height) {
    const leftY = height * 0.76;
    const midY = height * 0.62;
    const rightY = height * 0.52;

    const leftEnd = width * 0.25;
    const midStart = width * 0.45;
    const midEnd = width * 0.58;
    const rightStart = width * 0.78;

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
  }

  getNodeConfigs() {
    return [
      { id: "A", label: "NODE A", nx: 0.22, ny: 0.71, angle: -0.5 },
      { id: "B", label: "NODE B", nx: 0.515, ny: 0.57, angle: Math.PI + 0.4 },
      { id: "C", label: "NODE C", nx: 0.81, ny: 0.47, angle: Math.PI + 0.2 },
    ];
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
