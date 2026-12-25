export class SupplySystem {
  constructor(totalThroughput = 22, drainRate = 11) {
    this.totalThroughput = totalThroughput;
    this.drainRate = drainRate;
    this.reset();
  }

  reset() {
    this.leftSupply = 55;
    this.rightSupply = 55;
    this.balance = 0.5;
    this.leftNet = 0;
    this.rightNet = 0;
    this.failed = false;
  }

  update(dt, input) {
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

    this.leftNet = leftIn - this.drainRate;
    this.rightNet = rightIn - this.drainRate;

    this.leftSupply = Math.max(0, Math.min(100, this.leftSupply + this.leftNet * dt));
    this.rightSupply = Math.max(0, Math.min(100, this.rightSupply + this.rightNet * dt));

    this.failed =
      this.leftSupply <= 0 ||
      this.rightSupply <= 0 ||
      this.leftSupply >= 100 ||
      this.rightSupply >= 100;

    return this.failed;
  }

  isStable() {
    return (
      this.leftSupply >= 20 &&
      this.leftSupply <= 85 &&
      this.rightSupply >= 20 &&
      this.rightSupply <= 85
    );
  }

  render(ctx, width, height) {
    this._renderChute(ctx, width * 0.12, height * 0.28, "CHUTE L", this.leftSupply, this.leftNet);
    this._renderChute(ctx, width * 0.88, height * 0.28, "CHUTE R", this.rightSupply, this.rightNet);
    this._renderBalanceHUD(ctx, width);
  }

  _renderChute(ctx, x, y, label, supply, netRate) {
    const w = 40;
    const h = 80;
    const isCritical = supply < 20 || supply > 85;

    ctx.save();
    ctx.translate(x - w * 0.5, y);

    ctx.fillStyle = "rgba(8, 22, 44, 0.88)";
    ctx.strokeStyle = isCritical ? "#ff6b6b" : "#4db2ff";
    ctx.lineWidth = 2;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeRect(0, 0, w, h);

    // Safe-zone markers (20% and 85%)
    ctx.strokeStyle = "rgba(77, 255, 184, 0.45)";
    ctx.lineWidth = 1;
    const y85 = h - 3 - 0.85 * (h - 6);
    const y20 = h - 3 - 0.2 * (h - 6);
    ctx.beginPath();
    ctx.moveTo(0, y85);
    ctx.lineTo(w, y85);
    ctx.moveTo(0, y20);
    ctx.lineTo(w, y20);
    ctx.stroke();

    const fillH = (supply / 100) * (h - 6);
    ctx.fillStyle = isCritical ? "#ff6b6b" : "#3fa9ff";
    ctx.fillRect(3, h - 3 - fillH, w - 6, fillH);

    ctx.fillStyle = "#dcecff";
    ctx.font = "600 11px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillText(label, w * 0.5, -8);
    ctx.fillText(`${Math.round(supply)}%`, w * 0.5, h + 15);

    const sign = netRate >= 0 ? "+" : "";
    ctx.fillStyle = netRate >= 0 ? "#4dffb8" : "#ffd166";
    ctx.font = "10px Consolas, monospace";
    ctx.fillText(`${sign}${netRate.toFixed(1)}/s`, w * 0.5, h + 28);

    ctx.restore();
  }

  _renderBalanceHUD(ctx, width) {
    const cx = width * 0.5;
    const barW = 220;
    const barH = 10;
    const barX = cx - barW * 0.5;
    const barY = 78;

    const leftPct = Math.round((1 - this.balance) * 100);
    const rightPct = 100 - leftPct;
    const stable = this.isStable();

    ctx.save();
    ctx.textAlign = "center";
    ctx.font = "600 12px Consolas, monospace";
    ctx.fillStyle = stable ? "#4dffb8" : "#ffd166";
    ctx.fillText(
      `SUPPLY ${stable ? "STABLE" : "CRITICAL"} | L ${leftPct}% : R ${rightPct}% (Z / X)`,
      cx,
      70
    );

    // Balance bar
    ctx.fillStyle = "rgba(8, 22, 44, 0.9)";
    ctx.strokeStyle = "rgba(77, 178, 255, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.fillRect(barX, barY, barW, barH);
    ctx.strokeRect(barX, barY, barW, barH);

    // Left / Right fill split
    const splitX = barX + barW * (1 - this.balance);
    ctx.fillStyle = "#3fa9ff";
    ctx.fillRect(barX + 1, barY + 1, Math.max(0, splitX - barX - 1), barH - 2);
    ctx.fillStyle = "#7ce8ff";
    ctx.fillRect(splitX, barY + 1, Math.max(0, barX + barW - splitX - 1), barH - 2);

    // Diverter needle
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(splitX - 1.5, barY - 2, 3, barH + 4);

    ctx.restore();
  }
}
