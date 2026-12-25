export class Level1 {
  constructor() {
    this.platforms = [];
    this.chasm = { x: 0, width: 0, y: 0 };
    this.spawn = { x: 0, y: 0 };
    this.beacon = { x: 0, y: 0, radius: 22 };
    this.completed = false;
  }

  resize(width, height) {
    const ledgeY = height * 0.72;
    const ledgeHeight = height - ledgeY;
    const leftEnd = width * 0.36;
    const rightStart = width * 0.64;

    this.platforms = [
      { x: 0, y: ledgeY, width: leftEnd, height: ledgeHeight },
      { x: rightStart, y: ledgeY, width: width - rightStart, height: ledgeHeight },
    ];

    this.chasm = {
      x: leftEnd,
      width: rightStart - leftEnd,
      y: ledgeY,
    };

    this.spawn = {
      x: width * 0.12,
      y: ledgeY - 46,
    };

    this.beacon = {
      x: width * 0.88,
      y: ledgeY - 26,
      radius: 22,
    };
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
    // Render left & right mine ledges
    for (const p of this.platforms) {
      ctx.save();
      const rockGrad = ctx.createLinearGradient(0, p.y, 0, height);
      rockGrad.addColorStop(0, "#12294a");
      rockGrad.addColorStop(0.12, "#0b1a33");
      rockGrad.addColorStop(1, "#040914");
      ctx.fillStyle = rockGrad;
      ctx.fillRect(p.x, p.y, p.width, p.height);

      // Top cobalt-mineral trim
      ctx.fillStyle = "#2b7fff";
      ctx.fillRect(p.x, p.y, p.width, 3);
      ctx.restore();
    }

    // Chasm warning markers
    ctx.save();
    ctx.fillStyle = "rgba(4, 9, 20, 0.85)";
    ctx.fillRect(this.chasm.x, this.chasm.y, this.chasm.width, height - this.chasm.y);
    ctx.restore();

    // Survey Beacon on right ledge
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
