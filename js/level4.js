export class Level4 {
  constructor() {
    this.platforms = [];
    this.chasms = [];
    this.spawn = { x: 0, y: 0 };
    this.beacon = { x: 0, y: 0, radius: 22 };
    this.completed = false;

    // Supply throughput system
    this.leftSupply = 55;
    this.rightSupply = 55;
    this.balance = 0.5; // 0 = all left, 1 = all right
    this.totalThroughput = 22; // units per second
    this.drainRate = 11; // units per second per chute
  }

  resize(width, height) {
    const leftY = height * 0.74;
    const midY = height * 0.6;
    const rightY = height * 0.68;

    const leftEnd = width * 0.25;
    const midStart = width * 0.45;
    const midEnd = width * 0.57;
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
      { id: "A", label: "NODE A", nx: 0.22, ny: 0.69, angle: -0.4 },
      { id: "B", label: "NODE B", nx: 0.51, ny: 0.55, angle: Math.PI + 0.3 },
      { id: "C", label: "NODE C", nx: 0.81, ny: 0.63, angle: Math.PI - 0.2 },
    ];
  }

  update(dt, player, width, height, input) {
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

    // Reset if either chute runs dry or overflows
    if (this.leftSupply <= 0 || this.rightSupply <= 0 || this.leftSupply >= 100 || this.rightSupply >= 100) {
      this.leftSupply = 55;
      this.rightSupply = 55;
      this.balance = 0.5;
      player.reset(this.spawn.x, this.spawn.y);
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

    // Render Left & Right Output Chutes
    this._renderChute(ctx, width * 0.14, height * 0.28, "CHUTE L", this.leftSupply);
    this._renderChute(ctx, width * 0.86, height * 0.28, "CHUTE R", this.rightSupply);

    // Diverter valve indicator at top-center
    ctx.save();
    ctx.fillStyle = "rgba(184, 216, 255, 0.85)";
    ctx.font = "600 12px Consolas, monospace";
    ctx.textAlign = "center";
    const leftPct = Math.round((1 - this.balance) * 100);
    const rightPct = 100 - leftPct;
    ctx.fillText(`THROUGHPUT SPLIT (Z / X): ${leftPct}% L  |  ${rightPct}% R`, width * 0.5, 72);
    ctx.restore();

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
