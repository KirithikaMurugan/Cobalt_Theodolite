export class Player {
  constructor(x, y) {
    this.width = 32;
    this.height = 46;
    this.x = x;
    this.y = y;

    this.vx = 0;
    this.vy = 0;

    // Physics constants (pixels & seconds)
    this.moveSpeed = 300;
    this.accel = 2200;
    this.friction = 1800;
    this.gravity = 1650;
    this.jumpForce = -620;

    this.onGround = false;
    this.facing = 1; // 1 = right, -1 = left
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
  }

  update(dt, input, platforms, worldWidth, bridges = []) {
    const moveLeft = input.isKeyDown("ArrowLeft") || input.isKeyDown("KeyA");
    const moveRight = input.isKeyDown("ArrowRight") || input.isKeyDown("KeyD");
    const jumpPressed =
      input.isKeyDown("Space") ||
      input.isKeyDown("ArrowUp") ||
      input.isKeyDown("KeyW");

    // Horizontal movement with acceleration and friction
    const dir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
    if (dir !== 0) {
      this.facing = dir;
      this.vx += dir * this.accel * dt;
      if (Math.abs(this.vx) > this.moveSpeed) {
        this.vx = dir * this.moveSpeed;
      }
    } else {
      const decel = this.friction * dt;
      if (Math.abs(this.vx) <= decel) {
        this.vx = 0;
      } else {
        this.vx -= Math.sign(this.vx) * decel;
      }
    }

    // Coyote time & jump buffering for responsive platforming
    if (this.onGround) {
      this.coyoteTimer = 0.1;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (jumpPressed) {
      this.jumpBufferTimer = 0.1;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vy = this.jumpForce;
      this.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
    }

    // Apply gravity
    this.vy += this.gravity * dt;

    const prevBottom = this.y + this.height;

    // Integrate position
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Horizontal world bounds
    if (this.x < 0) {
      this.x = 0;
      this.vx = 0;
    } else if (this.x + this.width > worldWidth) {
      this.x = worldWidth - this.width;
      this.vx = 0;
    }

    // Platform & laser bridge collision
    let landed = false;

    if (bridges.length > 0 && this.vy >= 0) {
      const cx = this.x + this.width * 0.5;
      const newBottom = this.y + this.height;
      for (const bridge of bridges) {
        const minX = Math.min(bridge.x1, bridge.x2);
        const maxX = Math.max(bridge.x1, bridge.x2);
        if (cx >= minX && cx <= maxX) {
          const t = (cx - bridge.x1) / (bridge.x2 - bridge.x1 || 1);
          const bridgeY = bridge.y1 + t * (bridge.y2 - bridge.y1);
          if (prevBottom <= bridgeY + 10 && newBottom >= bridgeY - 2) {
            this.y = bridgeY - this.height;
            this.vy = 0;
            landed = true;
            break;
          }
        }
      }
    }

    if (!landed && this.vy >= 0) {
      const newBottom = this.y + this.height;
      for (const p of platforms) {
        const overlapsX = this.x + this.width > p.x + 2 && this.x < p.x + p.width - 2;
        if (overlapsX && prevBottom <= p.y + 10 && newBottom >= p.y - 2) {
          this.y = p.y - this.height;
          this.vy = 0;
          landed = true;
          break;
        }
      }
    }

    this.onGround = landed;
  }

  render(ctx) {
    const cx = this.x + this.width * 0.5;

    ctx.save();

    // Subtle cobalt shadow on ground when nearby
    ctx.fillStyle = "rgba(18, 86, 175, 0.35)";
    ctx.fillRect(this.x + 2, this.y + 12, this.width - 4, this.height - 12);

    // Suit body
    ctx.fillStyle = "#1f5fb8";
    ctx.strokeStyle = "#6bc4ff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(this.x + 3, this.y + 14, this.width - 6, this.height - 14, 6);
    ctx.fill();
    ctx.stroke();

    // Helmet
    ctx.fillStyle = "#2b7fff";
    ctx.beginPath();
    ctx.arc(cx, this.y + 12, 12, Math.PI, 0);
    ctx.lineTo(cx + 12, this.y + 16);
    ctx.lineTo(cx - 12, this.y + 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing cobalt headlamp
    const lampX = cx + this.facing * 9;
    const lampY = this.y + 9;
    ctx.fillStyle = "#a8ecff";
    ctx.shadowColor = "#4db8ff";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(lampX, lampY, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
