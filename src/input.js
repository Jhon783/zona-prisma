(() => {
  class GameInput {
    constructor(canvas) {
      this.canvas = canvas;
      this.held = new Set();
      this.pressed = new Set();
      this.fireRequested = false;
      this.fireHeld = false;
      this.aimHeld = false;
      this.mouseDX = 0;
      this.mouseDY = 0;
      this.lastMouse = null;
      this.lookPointerId = null;
      this.lastTouch = null;
      this.touchMode = navigator.maxTouchPoints > 0 || window.matchMedia("(pointer: coarse)").matches;

      window.addEventListener("keydown", event => {
        const code = event.code;
        if (["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
          event.preventDefault();
        }
        if (!this.held.has(code)) this.pressed.add(code);
        this.held.add(code);
      });
      window.addEventListener("keyup", event => this.held.delete(event.code));
      window.addEventListener("blur", () => {
        this.held.clear();
        this.pressed.clear();
        this.fireHeld = false;
        this.aimHeld = false;
        this.lastMouse = null;
        this.lookPointerId = null;
        this.lastTouch = null;
      });

      this.canvas.addEventListener("pointerdown", event => {
        if (!this.touchMode || event.pointerType !== "touch") return;
        event.preventDefault();
        this.lookPointerId = event.pointerId;
        this.lastTouch = { x: event.clientX, y: event.clientY };
        this.canvas.setPointerCapture(event.pointerId);
      });
      this.canvas.addEventListener("pointermove", event => {
        if (event.pointerId !== this.lookPointerId || !this.lastTouch) return;
        this.mouseDX += event.clientX - this.lastTouch.x;
        this.mouseDY += event.clientY - this.lastTouch.y;
        this.lastTouch = { x: event.clientX, y: event.clientY };
      });
      const stopLooking = event => {
        if (event.pointerId !== this.lookPointerId) return;
        this.lookPointerId = null;
        this.lastTouch = null;
      };
      this.canvas.addEventListener("pointerup", stopLooking);
      this.canvas.addEventListener("pointercancel", stopLooking);
      this.canvas.addEventListener("lostpointercapture", stopLooking);

      document.addEventListener("mousemove", event => {
        if (document.pointerLockElement === this.canvas) {
          this.mouseDX += event.movementX || 0;
          this.mouseDY += event.movementY || 0;
        } else if (event.target === this.canvas) {
          if (this.lastMouse) {
            this.mouseDX += event.clientX - this.lastMouse.x;
            this.mouseDY += event.clientY - this.lastMouse.y;
          }
          this.lastMouse = { x: event.clientX, y: event.clientY };
        }
      });

      this.canvas.addEventListener("mousedown", event => {
        if (event.button === 2) {
          this.aimHeld = true;
          event.preventDefault();
          return;
        }
        if (event.button !== 0) return;
        this.fireRequested = true;
        if (document.pointerLockElement !== this.canvas && this.canvas.requestPointerLock) {
          const result = this.canvas.requestPointerLock();
          if (result && typeof result.catch === "function") {
            result.catch(error => console.warn("No se pudo capturar el ratón:", error));
          }
        }
      });
      window.addEventListener("mouseup", event => {
        if (event.button === 2) this.aimHeld = false;
      });
      this.canvas.addEventListener("contextmenu", event => event.preventDefault());

      document.querySelectorAll(".touch-controls [data-key]").forEach(button => {
        const code = button.dataset.key;
        const release = () => this.held.delete(code);
        button.addEventListener("pointerdown", event => {
          event.preventDefault();
          if (!this.held.has(code)) this.pressed.add(code);
          this.held.add(code);
          button.setPointerCapture(event.pointerId);
        });
        button.addEventListener("pointerup", release);
        button.addEventListener("pointercancel", release);
        button.addEventListener("lostpointercapture", release);
      });

      const fireButton = document.getElementById("fire-touch");
      const stopFiring = () => { this.fireHeld = false; };
      fireButton.addEventListener("pointerdown", event => {
        event.preventDefault();
        this.fireHeld = true;
        fireButton.setPointerCapture(event.pointerId);
      });
      fireButton.addEventListener("pointerup", stopFiring);
      fireButton.addEventListener("pointercancel", stopFiring);
      fireButton.addEventListener("lostpointercapture", stopFiring);
      const jumpButton = document.getElementById("jump-touch");
      const releaseJump = () => this.held.delete("Space");
      jumpButton.addEventListener("pointerdown", event => {
        event.preventDefault();
        if (!this.held.has("Space")) this.pressed.add("Space");
        this.held.add("Space");
        jumpButton.setPointerCapture(event.pointerId);
      });
      jumpButton.addEventListener("pointerup", releaseJump);
      jumpButton.addEventListener("pointercancel", releaseJump);
      jumpButton.addEventListener("lostpointercapture", releaseJump);
      const aimButton = document.getElementById("aim-touch");
      const releaseAim = () => { this.aimHeld = false; };
      aimButton.addEventListener("pointerdown", event => {
        event.preventDefault();
        this.aimHeld = true;
        aimButton.setPointerCapture(event.pointerId);
      });
      aimButton.addEventListener("pointerup", releaseAim);
      aimButton.addEventListener("pointercancel", releaseAim);
      aimButton.addEventListener("lostpointercapture", releaseAim);
      document.getElementById("reload-touch").addEventListener("pointerdown", event => {
        event.preventDefault();
        this.pressed.add("KeyR");
      });
    }

    isDown(...codes) {
      return codes.some(code => this.held.has(code));
    }

    wasPressed(...codes) {
      return codes.some(code => this.pressed.has(code));
    }

    consumeLookDelta() {
      const delta = { x: this.mouseDX, y: this.mouseDY };
      this.mouseDX = 0;
      this.mouseDY = 0;
      return delta;
    }

    takeFire() {
      const fire = this.fireRequested || this.fireHeld || this.wasPressed("KeyF");
      this.fireRequested = false;
      return fire;
    }

    isAiming() {
      return this.aimHeld;
    }

    clearPendingActions() {
      this.pressed.clear();
      this.fireRequested = false;
      this.fireHeld = false;
      this.aimHeld = false;
      this.mouseDX = 0;
      this.mouseDY = 0;
    }

    finishFrame() {
      this.pressed.clear();
    }
  }

  window.GameInput = GameInput;
})();
