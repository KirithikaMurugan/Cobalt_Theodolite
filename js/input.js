export class InputHandler {
  constructor(canvas) {
    this.canvas = canvas;
    this.pointer = {
      x: 0,
      y: 0,
      isDown: false,
      hasMoved: false,
    };
    this.keys = new Set();

    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener("keydown", (e) => {
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"].includes(e.code)) {
        e.preventDefault();
      }
      this.keys.add(e.code);
    });

    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener("blur", () => {
      this.keys.clear();
      this.pointer.isDown = false;
    });

    this.canvas.addEventListener("pointermove", (e) => {
      this._updatePointerPos(e);
      this.pointer.hasMoved = true;
    });

    this.canvas.addEventListener("pointerdown", (e) => {
      this._updatePointerPos(e);
      this.pointer.isDown = true;
    });

    window.addEventListener("pointerup", () => {
      this.pointer.isDown = false;
    });
  }

  _updatePointerPos(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = e.clientX - rect.left;
    this.pointer.y = e.clientY - rect.top;
  }

  isKeyDown(code) {
    return this.keys.has(code);
  }
}
