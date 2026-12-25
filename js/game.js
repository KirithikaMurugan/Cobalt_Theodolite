import { Player } from "./player.js";
import { TheodoliteSystem } from "./theodolite.js";
import { Level1 } from "./level1.js";
import { Level2 } from "./level2.js";
import { Level3 } from "./level3.js";
import { Level4 } from "./level4.js";
import { Level5 } from "./level5.js";

export class Game {
  constructor(canvas, ctx, input) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.input = input;

    this.width = 0;
    this.height = 0;
    this.elapsedTime = 0;
    this.mode = "menu"; // "menu" | "playing"

    this.theodoliteSystem = new TheodoliteSystem();
    this.levels = [new Level1(), new Level2(), new Level3(), new Level4(), new Level5()];
    this.levelNames = [
      "SECTOR 01: UPPER VEIN",
      "SECTOR 02: DEEP CAVERN",
      "SECTOR 03: MAGNETIC CORE",
      "SECTOR 04: TWIN CHUTES",
      "SECTOR 05: COBALT NEXUS",
    ];
    this.currentLevelIndex = 0;
    this.level = this.levels[0];
    this.onLevelComplete = null;
    this.onLevelFail = null;
    this.onLaserLock = null;
    this._completionNotified = false;

    this.score = 0;
    this._wasBridgeActive = false;
    this.feedback = { text: "", color: "#4dffb8", timer: 0 };

    this.particles = this._createParticles(36);
    this.crystals = this._createCrystals();
    this.player = new Player(120, 0);
  }

  _createParticles(count) {
    const list = [];
    for (let i = 0; i < count; i++) {
      list.push({
        x: Math.random(),
        y: Math.random(),
        r: 1 + Math.random() * 2.2,
        speedY: 0.012 + Math.random() * 0.025,
        drift: (Math.random() - 0.5) * 0.015,
        alpha: 0.25 + Math.random() * 0.55,
      });
    }
    return list;
  }

  _createCrystals() {
    return [
      { x: 0.12, y: 0.82, scale: 1.0, tilt: -0.25 },
      { x: 0.2, y: 0.88, scale: 0.75, tilt: 0.18 },
      { x: 0.84, y: 0.8, scale: 1.1, tilt: 0.22 },
      { x: 0.9, y: 0.87, scale: 0.7, tilt: -0.15 },
      { x: 0.14, y: 0.18, scale: 0.65, tilt: 2.8 },
      { x: 0.86, y: 0.16, scale: 0.7, tilt: -2.7 },
    ];
  }

  triggerFeedback(text, color = "#4dffb8", duration = 1.6) {
    this.feedback.text = text;
    this.feedback.color = color;
    this.feedback.timer = duration;
  }

  triggerFail(reason) {
    if (this.mode !== "playing") return;
    this.mode = "failed";
    this.score = Math.max(0, this.score - 25);
    this.triggerFeedback("SECTOR FAILED", "#ff6b6b", 1.5);
    if (this.onLevelFail) {
      this.onLevelFail(reason);
    }
  }

  setLevel(index) {
    this.currentLevelIndex = index;
    this.level = this.levels[index] || this.levels[0];
    this.level.completed = false;
    if (this.level.supply) this.level.supply.reset();
    if (typeof this.level.elapsed === "number") this.level.elapsed = 0;
    this._completionNotified = false;
    this._wasBridgeActive = false;

    if (this.level.getNodeConfigs) {
      this.theodoliteSystem.setNodes(this.level.getNodeConfigs());
    } else {
      this.theodoliteSystem.setNodes([
        { id: "A", label: "NODE A", nx: 0.33, ny: 0.67, angle: -0.35 },
        { id: "B", label: "NODE B", nx: 0.67, ny: 0.67, angle: Math.PI + 0.35 },
      ]);
    }

    this.resize(this.width, this.height);
    this.player.reset(this.level.spawn.x, this.level.spawn.y);
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === "playing") {
      this.level.completed = false;
      if (this.level.supply) this.level.supply.reset();
      this._completionNotified = false;
      this.player.reset(this.level.spawn.x, this.level.spawn.y);
    }
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.level.resize(width, height);
    this.theodoliteSystem.resize(width, height);

    if (this.player.y === 0) {
      this.player.reset(this.level.spawn.x, this.level.spawn.y);
    }

    if (!this.input.pointer.hasMoved) {
      this.input.pointer.x = width * 0.5;
      this.input.pointer.y = height * 0.5;
    }
  }

  update(dt) {
    this.elapsedTime += dt;
    this.theodoliteSystem.update(dt, this.input, this.mode);

    if (this.feedback.timer > 0) {
      this.feedback.timer = Math.max(0, this.feedback.timer - dt);
    }

    if (this.mode === "playing") {
      const bridges = this.theodoliteSystem.getBridgeSegments();
      this.player.update(dt, this.input, this.level.platforms, this.width, bridges);

      // Bridge lock visual feedback & score
      const bridgeActive = this.theodoliteSystem.alignment.bridgeActive;
      if (bridgeActive && !this._wasBridgeActive) {
        this.score += 100;
        this.triggerFeedback("+100 LASER BRIDGE LOCKED!", "#4dffb8");
        if (this.onLaserLock) this.onLaserLock();
      }
      this._wasBridgeActive = bridgeActive;

      if (this.level.update) {
        const failReason = this.level.update(dt, this.player, this.width, this.height, this.input);
        if (typeof failReason === "string" && failReason.length > 0) {
          this.triggerFail(failReason);
          return;
        }
      }

      // Fail if player falls into the chasm
      if (this.player.y > this.height + 40) {
        this.triggerFail("Fell into the deep-mine chasm.");
        return;
      }

      const completed = this.level.checkBeacon(this.player);
      if (completed && !this._completionNotified) {
        this._completionNotified = true;
        this.score += 250;
        this.triggerFeedback("+250 SECTOR COMPLETE!", "#4dffb8", 2.0);
        if (this.onLevelComplete) {
          this.onLevelComplete(this.currentLevelIndex);
        }
      }
    }

    for (const p of this.particles) {
      p.y -= p.speedY * dt;
      p.x += p.drift * dt;
      if (p.y < -0.02) {
        p.y = 1.02;
        p.x = Math.random();
      }
      if (p.x < 0) p.x = 1;
      if (p.x > 1) p.x = 0;
    }
  }

  render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const cx = w * 0.5;
    const cy = h * 0.5;

    this._renderMineBackdrop(ctx, w, h);
    this._renderMachinery(ctx, w, h);
    this._renderGrid(ctx, w, h);
    this._renderCrystals(ctx, w, h);
    this._renderParticles(ctx, w, h);
    if (this.mode === "playing") {
      this.level.render(ctx, w, h, this.theodoliteSystem.pulse);
    }
    this.theodoliteSystem.render(ctx, w, h, this.mode);

    if (this.mode === "playing") {
      this.player.render(ctx);
      this._renderHUD(ctx, w, h);
    }
  }

  _renderMineBackdrop(ctx, w, h) {
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
    grad.addColorStop(0, "#0d2242");
    grad.addColorStop(0.55, "#071326");
    grad.addColorStop(1, "#030711");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Cavern ceiling & floor silhouettes
    ctx.fillStyle = "#040a15";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h * 0.14);
    ctx.lineTo(w * 0.78, h * 0.08);
    ctx.lineTo(w * 0.55, h * 0.13);
    ctx.lineTo(w * 0.28, h * 0.07);
    ctx.lineTo(0, h * 0.15);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(w, h);
    ctx.lineTo(w, h * 0.85);
    ctx.lineTo(w * 0.74, h * 0.91);
    ctx.lineTo(w * 0.48, h * 0.87);
    ctx.lineTo(w * 0.22, h * 0.92);
    ctx.lineTo(0, h * 0.84);
    ctx.closePath();
    ctx.fill();
  }

  _renderMachinery(ctx, w, h) {
    const t = this.elapsedTime;
    ctx.save();

    // Distant cavern support pillars
    ctx.fillStyle = "rgba(8, 20, 40, 0.55)";
    const pillarPositions = [0.18, 0.5, 0.82];
    for (const px of pillarPositions) {
      ctx.fillRect(w * px - 14, h * 0.08, 28, h * 0.84);
    }

    // Overhead steel gantry beam
    ctx.fillStyle = "rgba(16, 38, 72, 0.7)";
    ctx.fillRect(0, h * 0.12, w, 6);

    // Hanging cobalt lanterns
    for (const lx of [0.22, 0.5, 0.78]) {
      const sway = Math.sin(t * 1.4 + lx * 10) * 3;
      const x = w * lx + sway;
      const y = h * 0.18;

      ctx.strokeStyle = "rgba(77, 178, 255, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(w * lx, h * 0.12);
      ctx.lineTo(x, y);
      ctx.stroke();

      ctx.fillStyle = "rgba(110, 210, 255, 0.75)";
      ctx.shadowColor = "#3fa9ff";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Rotating background extractor gear (left cavern wall)
    ctx.save();
    ctx.translate(w * 0.08, h * 0.42);
    ctx.rotate(t * 0.35);
    ctx.strokeStyle = "rgba(45, 115, 210, 0.25)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 22, Math.sin(a) * 22);
      ctx.lineTo(Math.cos(a) * 33, Math.sin(a) * 33);
      ctx.stroke();
    }
    ctx.restore();

    ctx.restore();
  }

  _renderGrid(ctx, w, h) {
    const spacing = 48;
    ctx.save();
    ctx.strokeStyle = "rgba(45, 130, 235, 0.09)";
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

  _renderCrystals(ctx, w, h) {
    const glow = 0.65 + this.theodoliteSystem.pulse * 0.35;
    for (const c of this.crystals) {
      ctx.save();
      ctx.translate(c.x * w, c.y * h);
      ctx.rotate(c.tilt);
      ctx.scale(c.scale, c.scale);

      ctx.shadowColor = "rgba(48, 162, 255, 0.75)";
      ctx.shadowBlur = 18 * glow;

      ctx.fillStyle = "rgba(38, 136, 255, 0.85)";
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(13, -8);
      ctx.lineTo(9, 18);
      ctx.lineTo(-9, 18);
      ctx.lineTo(-13, -8);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "rgba(155, 224, 255, 0.65)";
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(6, -10);
      ctx.lineTo(0, 14);
      ctx.lineTo(-5, -10);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }

  _renderParticles(ctx, w, h) {
    ctx.save();
    for (const p of this.particles) {
      ctx.fillStyle = `rgba(110, 198, 255, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderTheodolite(ctx, cx, cy) {
    const radius = Math.min(this.width, this.height) * 0.14;

    ctx.save();
    ctx.translate(cx, cy);

    ctx.strokeStyle = "rgba(43, 127, 255, 0.75)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(110, 178, 255, 0.35)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI * 2) / 36;
      const inner = i % 3 === 0 ? radius * 0.82 : radius * 0.9;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
      ctx.stroke();
    }

    ctx.rotate(this.theodolite.angle);
    ctx.strokeStyle = this.input.pointer.isDown ? "#7ce8ff" : "#3fa9ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.35, 0);
    ctx.lineTo(radius * 1.4, 0);
    ctx.stroke();

    ctx.fillStyle = `rgba(63, 169, 255, ${0.35 + this.theodolite.pulse * 0.35})`;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _renderHUD(ctx, w, h) {
    const active = this.theodoliteSystem.activeNode;
    const deg = (((active.angle * 180) / Math.PI) % 360 + 360) % 360;
    const levelName = this.levelNames[this.currentLevelIndex] || "SECTOR";
    const totalBridges = this.theodoliteSystem.pairs.length;
    const activeBridges = this.theodoliteSystem.alignment.activeBridges;

    ctx.save();
    // Top-left: Level, Score, Progress, Alignment Angle
    ctx.fillStyle = "#eaf4ff";
    ctx.font = "700 15px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(levelName, 20, 28);

    ctx.fillStyle = "rgba(184, 216, 255, 0.85)";
    ctx.font = "12px Consolas, monospace";
    ctx.fillText(`SCORE: ${this.score}  |  BRIDGES: ${activeBridges}/${totalBridges}`, 20, 48);
    ctx.fillText(`ACTIVE: ${active.label}  |  AZIMUTH: ${deg.toFixed(1)}°`, 20, 66);
    ctx.fillText("1-4/TAB: NODE | Q/E OR MOUSE: AIM | ESC: MENU", 20, 84);

    // Top-right: Alignment status
    const { nodeAAligned, nodeBAligned, bridgeActive } = this.theodoliteSystem.alignment;
    let statusText = "MISALIGNED — AIM NODES AT EACH OTHER";
    let statusColor = "#ff8566";
    if (bridgeActive) {
      statusText = "LASER BRIDGE ACTIVE — ALIGNMENT LOCKED";
      statusColor = "#4dffb8";
    } else if (activeBridges > 0 || nodeAAligned || nodeBAligned) {
      statusText = `PARTIAL ALIGNMENT (${activeBridges}/${totalBridges} BRIDGES)`;
      statusColor = "#ffd166";
    }

    ctx.textAlign = "right";
    ctx.fillStyle = statusColor;
    ctx.font = "700 13px Consolas, monospace";
    ctx.fillText(statusText, w - 20, 28);

    // Top-center: Objective
    ctx.textAlign = "center";
    ctx.font = "600 13px 'Segoe UI', system-ui, sans-serif";
    if (this.level.completed) {
      ctx.fillStyle = "#4dffb8";
      ctx.fillText("OBJECTIVE COMPLETE! Proceed to next sector.", w * 0.5, 28);
    } else if (bridgeActive) {
      ctx.fillStyle = "#a8ecff";
      ctx.fillText("OBJECTIVE: Cross the laser bridges to reach the BEACON.", w * 0.5, 28);
    } else {
      ctx.fillStyle = "#b8d8ff";
      ctx.fillText("OBJECTIVE: Align all theodolite nodes to form laser bridges.", w * 0.5, 28);
    }

    // Visual feedback toast
    if (this.feedback.timer > 0) {
      const alpha = Math.min(1, this.feedback.timer);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = this.feedback.color;
      ctx.font = "700 16px Consolas, monospace";
      ctx.fillText(this.feedback.text, w * 0.5, h * 0.2);
    }

    ctx.restore();
  }
}
