export class Game {
  constructor(canvas, ctx, input) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.input = input;

    this.width = 0;
    this.height = 0;
    this.elapsedTime = 0;

    // Theodolite optical instrument state
    this.theodolite = {
      angle: 0,
      targetAngle: 0,
      pulse: 0,
    };
  }

  resize(width, height) {
    this.width = width;
    this.height = height;

    if (!this.input.pointer.hasMoved) {
      this.input.pointer.x = width * 0.5;
      this.input.pointer.y = height * 0.5;
    }
  }

  update(dt) {
    this.elapsedTime += dt;

    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    const dx = this.input.pointer.x - cx;
    const dy = this.input.pointer.y - cy;

    this.theodolite.targetAngle = Math.atan2(dy, dx);
    this.theodolite.angle = this.theodolite.targetAngle;
    this.theodolite.pulse = (Math.sin(this.elapsedTime * 2.5) + 1) * 0.5;
  }

  render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const cx = w * 0.5;
    const cy = h * 0.5;

    // Clear background
    ctx.fillStyle = "#070e1a";
    ctx.fillRect(0, 0, w, h);

    this._renderGrid(ctx, w, h);
    this._renderTheodolite(ctx, cx, cy);
    this._renderHUD(ctx, w, h);
  }

  _renderGrid(ctx, w, h) {
    const spacing = 48;
    ctx.save();
    ctx.strokeStyle = "rgba(45, 115, 210, 0.12)";
    ctx.lineWidth = 1;

    ctx.beginPath();
    for (let x = (w % spacing) * 0.5; x < w; x += spacing) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = (h % spacing) * 0.5; y < h; y += spacing) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  _renderTheodolite(ctx, cx, cy) {
    const radius = Math.min(this.width, this.height) * 0.14;

    ctx.save();
    ctx.translate(cx, cy);

    // Outer cobalt azimuth ring
    ctx.strokeStyle = "#2b7fff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Inner degree ticks
    ctx.strokeStyle = "rgba(110, 178, 255, 0.45)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI * 2) / 36;
      const inner = i % 3 === 0 ? radius * 0.82 : radius * 0.9;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
      ctx.stroke();
    }

    // Rotating sightline
    ctx.rotate(this.theodolite.angle);
    ctx.strokeStyle = this.input.pointer.isDown ? "#7ce8ff" : "#3fa9ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.35, 0);
    ctx.lineTo(radius * 1.4, 0);
    ctx.stroke();

    // Center lens core
    ctx.fillStyle = `rgba(63, 169, 255, ${0.35 + this.theodolite.pulse * 0.35})`;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _renderHUD(ctx, w, h) {
    const deg = (((this.theodolite.angle * 180) / Math.PI) + 360) % 360;

    ctx.save();
    ctx.fillStyle = "#b8d8ff";
    ctx.font = "600 16px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("COBALT THEODOLITE", 20, 32);

    ctx.fillStyle = "rgba(184, 216, 255, 0.72)";
    ctx.font = "13px Consolas, monospace";
    ctx.fillText(`AZIMUTH: ${deg.toFixed(1)}°`, 20, 54);
    ctx.fillText(`VIEWPORT: ${Math.round(w)} × ${Math.round(h)}`, 20, 74);
    ctx.restore();
  }
}
