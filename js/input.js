(function (global) {
  "use strict";

  class InputManager {
    constructor() {
      this.keys = new Set();
      this.justPressed = new Set();
      this.mouse = { x: 0, y: 0, down: false, clicked: false };
      this.canvas = null;
      this._onDown = this._handleDown.bind(this);
      this._onUp = this._handleUp.bind(this);
      this._onMouseDown = this._handleMouseDown.bind(this);
      this._onMouseUp = this._handleMouseUp.bind(this);
      this._onMouseMove = this._handleMouseMove.bind(this);
    }

    attach(canvas) {
      this.canvas = canvas || null;
      window.addEventListener("keydown", this._onDown, { passive: false });
      window.addEventListener("keyup", this._onUp);
      if (this.canvas) {
        this.canvas.addEventListener("mousedown", this._onMouseDown);
        window.addEventListener("mouseup", this._onMouseUp);
        this.canvas.addEventListener("mousemove", this._onMouseMove);
      }
    }

    detach() {
      window.removeEventListener("keydown", this._onDown);
      window.removeEventListener("keyup", this._onUp);
      if (this.canvas) {
        this.canvas.removeEventListener("mousedown", this._onMouseDown);
        window.removeEventListener("mouseup", this._onMouseUp);
        this.canvas.removeEventListener("mousemove", this._onMouseMove);
      }
    }

    _toLogical(e) {
      if (!this.canvas) return { x: 0, y: 0 };
      const rect = this.canvas.getBoundingClientRect();
      const { WIDTH, HEIGHT } = global.HCConfig;
      return {
        x: ((e.clientX - rect.left) / rect.width) * WIDTH,
        y: ((e.clientY - rect.top) / rect.height) * HEIGHT
      };
    }

    _handleMouseMove(e) {
      const pt = this._toLogical(e);
      this.mouse.x = pt.x;
      this.mouse.y = pt.y;
    }

    _handleMouseDown(e) {
      if (e.button !== 0) return;
      const pt = this._toLogical(e);
      this.mouse.x = pt.x;
      this.mouse.y = pt.y;
      this.mouse.down = true;
      this.mouse.clicked = true;
    }

    _handleMouseUp() {
      this.mouse.down = false;
    }

    _handleDown(e) {
      const code = e.code;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
        e.preventDefault();
      }
      if (!this.keys.has(code)) {
        this.justPressed.add(code);
      }
      this.keys.add(code);
    }

    _handleUp(e) {
      this.keys.delete(e.code);
    }

    isDown(code) {
      return this.keys.has(code);
    }

    consume(code) {
      if (this.justPressed.has(code)) {
        this.justPressed.delete(code);
        return true;
      }
      return false;
    }

    endFrame() {
      this.justPressed.clear();
      this.mouse.clicked = false;
    }

    getMoveVector() {
      let x = 0;
      let y = 0;
      if (this.isDown("KeyW") || this.isDown("ArrowUp")) y -= 1;
      if (this.isDown("KeyS") || this.isDown("ArrowDown")) y += 1;
      if (this.isDown("KeyA") || this.isDown("ArrowLeft")) x -= 1;
      if (this.isDown("KeyD") || this.isDown("ArrowRight")) x += 1;
      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.SQRT2;
        x *= inv;
        y *= inv;
      }
      return { x, y };
    }

    isSneaking() {
      return this.isDown("ShiftLeft") || this.isDown("ShiftRight");
    }
  }

  global.HCInput = new InputManager();
})(window);
