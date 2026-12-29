(function (global) {
  "use strict";

  class InputManager {
    constructor() {
      this.keys = new Set();
      this.justPressed = new Set();
      this._onDown = this._handleDown.bind(this);
      this._onUp = this._handleUp.bind(this);
    }

    attach() {
      window.addEventListener("keydown", this._onDown, { passive: false });
      window.addEventListener("keyup", this._onUp);
    }

    detach() {
      window.removeEventListener("keydown", this._onDown);
      window.removeEventListener("keyup", this._onUp);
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
