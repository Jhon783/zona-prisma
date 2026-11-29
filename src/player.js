(() => {
  class Player {
    constructor(x, z, weapon) {
      this.x = x;
      this.z = z;
      this.y = 0;
      this.yaw = 0;
      this.pitch = 0;
      this.health = 100;
      this.armor = 0;
      this.medkits = 0;
      this.smallMedkits = 0;
      this.largeMedkits = 0;
      this.weapon = weapon;
      this.ammo = weapon.magazine;
      this.reserve = weapon.reserveStart;
      this.fireCooldown = 0;
      this.reloadTimer = 0;
      this.shotFlash = 0;
      this.vy = 0;
      this.onGround = true;
    }

    update(dt, input, obstacles, arenaBounds) {
      const mouse = input.consumeLookDelta();
      const lookSensitivity = input.touchMode ? .004 : .0025;
      this.yaw += mouse.x * lookSensitivity;
      this.pitch = Math.max(-1.15, Math.min(1.15, this.pitch - mouse.y * lookSensitivity * .88));
      const turn = Number(input.isDown("ArrowRight")) - Number(input.isDown("ArrowLeft"));
      const lookVertical = Number(input.isDown("ArrowUp")) - Number(input.isDown("ArrowDown"));
      this.yaw += turn * 1.8 * dt;
      this.pitch = Math.max(-1.15, Math.min(1.15, this.pitch + lookVertical * 1.25 * dt));

      const forward = Number(input.isDown("KeyW")) - Number(input.isDown("KeyS"));
      const strafe = Number(input.isDown("KeyD")) - Number(input.isDown("KeyA"));
      const magnitude = Math.hypot(forward, strafe) || 1;
      const speed = input.isDown("ShiftLeft", "ShiftRight") ? 9 : 6.3;
      const forwardX = Math.sin(this.yaw);
      const forwardZ = -Math.cos(this.yaw);
      const rightX = Math.cos(this.yaw);
      const rightZ = Math.sin(this.yaw);
      const dx = (forwardX * forward + rightX * strafe) / magnitude * speed * dt;
      const dz = (forwardZ * forward + rightZ * strafe) / magnitude * speed * dt;

      const nextX = clamp(this.x + dx, -arenaBounds, arenaBounds);
      if (canOccupy(nextX, this.z, obstacles, this.y)) this.x = nextX;
      const nextZ = clamp(this.z + dz, -arenaBounds, arenaBounds);
      if (canOccupy(this.x, nextZ, obstacles, this.y)) this.z = nextZ;

      if (this.onGround && input.wasPressed("Space")) {
        this.vy = 7.4;
        this.onGround = false;
      }
      if (!this.onGround) {
        this.vy -= 20 * dt;
        this.y += this.vy * dt;
        if (this.y <= 0) {
          this.y = 0;
          this.vy = 0;
          this.onGround = true;
        }
      }

      this.updateCombatTimers(dt);
    }

    updateCombatTimers(dt) {
      this.fireCooldown = Math.max(0, this.fireCooldown - dt);
      this.shotFlash = Math.max(0, this.shotFlash - dt);
      if (this.reloadTimer > 0) {
        this.reloadTimer -= dt;
        if (this.reloadTimer <= 0) {
          const amount = Math.min(this.weapon.magazine - this.ammo, this.reserve);
          this.ammo += amount;
          this.reserve -= amount;
          this.reloadTimer = 0;
        }
      }
    }

    reload() {
      if (this.reloadTimer > 0 || this.ammo >= this.weapon.magazine || this.reserve <= 0) return false;
      this.reloadTimer = 1.25;
      return true;
    }

    equip(weapon, ammo = weapon.magazine, reserve = weapon.reserveStart) {
      this.weapon = weapon;
      this.ammo = ammo;
      this.reserve = reserve;
      this.reloadTimer = 0;
    }

    get eyeY() {
      return 1.62 + this.y;
    }
  }

  function canOccupy(x, z, obstacles, playerY) {
    const radius = .42;
    return obstacles.every(obstacle => playerY >= obstacle.h ||
      Math.abs(x - obstacle.x) >= obstacle.w / 2 + radius ||
      Math.abs(z - obstacle.z) >= obstacle.d / 2 + radius
    );
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  window.GamePlayer = Player;
})();
