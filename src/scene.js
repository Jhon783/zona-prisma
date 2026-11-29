(() => {
  class GameScene {
    constructor(renderer, { minimap, compass, mapSector, crosshair }) {
      this.renderer = renderer;
      this.minimap = minimap;
      this.minimapContext = minimap.getContext("2d");
      this.compass = compass;
      this.mapSector = mapSector;
      this.crosshair = crosshair;
    }

    render(game) {
      this.renderer.begin(game.player, game.aiming);
      this.crosshair.classList.toggle("aiming", game.aiming);
      this.drawArena(game);
      for (const bot of game.bots) this.drawBot(bot, game.weapons);
      this.drawTracers(game.tracers);
      this.drawWeapon(game.player, game.characterId);
      if (game.playing) this.drawMinimap(game);
    }

    renderLobby(characterId) {
      const aspect = this.renderer.canvas.clientWidth / Math.max(1, this.renderer.canvas.clientHeight);
      const portrait = aspect < .9;
      const camera = {
        x: 0,
        z: portrait ? 6 : 3.8,
        yaw: 0,
        pitch: portrait ? -.3 : -.04,
        eyeY: 2.35
      };
      this.renderer.begin(camera, false, Math.PI / 4.5);
      this.crosshair.classList.remove("aiming");
      const renderer = this.renderer;
      renderer.drawCube(0, -.2, -2, 22, .16, 16, [.055, .105, .13]);
      renderer.drawCube(0, 3.5, -8.3, 22, 3.8, .18, [.09, .16, .19]);
      renderer.drawCube(0, 3.6, -8.02, 10.2, 1.65, .025, [.2, .34, .37]);
      for (const x of [-3.4, 0, 3.4]) {
        renderer.drawCube(x, 3.6, -7.98, .035, 1.7, .035, [.49, .63, .6]);
      }
      renderer.drawCube(0, 1.8, -8.16, 17, .025, .025, [.08, .68, .62]);
      renderer.drawCube(-5.4, 2.4, -5.3, .035, 2.4, 2.4, [.16, .3, .32]);
      renderer.drawCube(5.4, 2.4, -5.3, .035, 2.4, 2.4, [.16, .3, .32]);
      renderer.drawCube(0, .04, -1.6, 5.3, .12, 4.3, [.11, .23, .26]);
      renderer.drawCube(0, .17, -1.6, 4.9, .025, 3.9, [.15, .34, .35]);
      renderer.drawCube(0, .21, -1.6, 4.5, .018, 3.5, [.09, .19, .22]);
      renderer.drawCube(0, .245, -1.6, 4.35, .012, 3.35, [.13, .27, .29]);
      this.drawLobbyCharacter(characterId, portrait ? 0 : 1.3, .3, -.4);
    }

    drawLobbyCharacter(characterId, x, y, z) {
      const renderer = this.renderer;
      const maya = characterId === "maya";
      const jacket = maya ? [.68, .3, .46] : [.27, .49, .56];
      const pants = maya ? [.3, .34, .43] : [.27, .34, .39];
      const skin = maya ? [.78, .56, .44] : [.68, .49, .37];
      const rotation = Math.PI;
      renderer.drawCube(x, y + .98, z, .34, .44, .22, jacket, rotation);
      renderer.drawCube(x, y + .94, z + .225, .22, .28, .035, [.19, .25, .29], rotation);
      renderer.drawCube(x, y + .62, z, .34, .055, .23, [.12, .17, .2], rotation);
      renderer.drawCube(x - .13, y + .36, z, .105, .29, .12, pants, rotation);
      renderer.drawCube(x + .13, y + .36, z, .105, .29, .12, pants, rotation);
      renderer.drawCube(x - .13, y + .07, z - .04, .13, .09, .2, [.1, .14, .17], rotation);
      renderer.drawCube(x + .13, y + .07, z - .04, .13, .09, .2, [.1, .14, .17], rotation);
      renderer.drawCube(x - .39, y + .99, z, .105, .36, .12, jacket, rotation);
      renderer.drawCube(x + .39, y + .99, z, .105, .36, .12, jacket, rotation);
      renderer.drawSphere(x - .39, y + .72, z, .09, .1, .09, skin);
      renderer.drawSphere(x + .39, y + .72, z, .09, .1, .09, skin);
      renderer.drawSphere(x, y + 1.58, z, .21, .24, .2, skin);
      if (maya) {
        renderer.drawSphere(x, y + 1.7, z + .045, .23, .22, .22, [.16, .12, .15]);
        renderer.drawCube(x, y + 1.48, z + .17, .16, .055, .04, [.16, .12, .15], rotation);
      } else {
        renderer.drawCube(x, y + 1.78, z, .25, .08, .24, [.14, .22, .26], rotation);
      }
      renderer.drawCube(x, y + 1.63, z + .19, .14, .045, .025, [.18, .83, .77], rotation);
      renderer.drawCube(x, y + 1.28, z - .03, .15, .14, .16, [.12, .19, .22], rotation);
      renderer.drawCube(x + .33, y + 1.08, z + .3, .055, .055, .25, [.14, .2, .23], rotation + Math.PI / 2);
      renderer.drawCube(x + .33, y + .99, z + .27, .045, .1, .08, [.17, .3, .32], rotation + Math.PI / 2);
      renderer.drawCube(x + .07, y + 1.29, z - .22, .035, .035, .04, [.78, .76, .59], rotation);
    }

    drawArena(game) {
      const { map, vehicles, loot, elapsed, zoneRadius, weapons } = game;
      const renderer = this.renderer;
      renderer.drawCube(0, -.38, 0, 100, .08, 100, [.08, .3, .46]);
      renderer.drawSphere(0, -1.65, 0, map.bounds + 4, 1.65, map.bounds + 4, [.38, .3, .2]);
      const groundColor = map.teamMode ? [.29, .37, .38] : [.25, .43, .28];
      renderer.drawCube(0, -.08, 0, map.bounds, .08, map.bounds, groundColor);

      for (const patch of map.terrain) {
        renderer.drawCube(patch.x, .012, patch.z, patch.w / 2, .012, patch.d / 2, patch.color);
      }
      for (const road of map.roads) {
        renderer.drawCube(road.x, .041, road.z, road.w / 2, .018, road.d / 2, [.19, .24, .25]);
        const horizontal = road.w >= road.d;
        renderer.drawCube(
          road.x, .062, road.z,
          horizontal ? road.w / 2 : .035, .006,
          horizontal ? .035 : road.d / 2,
          [.69, .62, .39]
        );
      }

      if (map.teamMode) {
        for (let coordinate = -20; coordinate <= 20; coordinate += 4) {
          renderer.drawCube(coordinate, .012, 0, .025, .008, 21.5, [.36, .44, .43]);
          renderer.drawCube(0, .013, coordinate, 21.5, .008, .025, [.36, .44, .43]);
        }
        const wallColor = [.19, .29, .32];
        renderer.drawCube(0, 2.2, -23.6, 24, 2.2, .4, wallColor);
        renderer.drawCube(0, 2.2, 23.6, 24, 2.2, .4, wallColor);
        renderer.drawCube(-23.6, 2.2, 0, .4, 2.2, 24, wallColor);
        renderer.drawCube(23.6, 2.2, 0, .4, 2.2, 24, wallColor);
      }

      for (const obstacle of map.teamObstacles) {
        renderer.drawCube(
          obstacle.x, obstacle.h / 2, obstacle.z,
          obstacle.w / 2, obstacle.h / 2, obstacle.d / 2,
          obstacle.color
        );
        renderer.drawCube(
          obstacle.x, obstacle.h + .025, obstacle.z,
          obstacle.w / 2 + .035, .035, obstacle.d / 2 + .035,
          [.48, .7, .62]
        );
      }

      for (const building of map.buildings) {
        renderer.drawCube(
          building.x, building.h / 2, building.z,
          building.w / 2, building.h / 2, building.d / 2,
          building.color
        );
        renderer.drawCube(
          building.x, building.h + .04, building.z,
          building.w / 2 + .12, .08, building.d / 2 + .12,
          [.66, .64, .54]
        );
        for (const offset of [-.25, .25]) {
          renderer.drawCube(
            building.x + building.w * offset,
            building.h * .62,
            building.z - building.d / 2 - .025,
            .42, .34, .025,
            [.2, .47, .54]
          );
        }
      }

      for (const tree of map.trees) {
        renderer.drawCube(tree.x, 1.2, tree.z, .2, 1.2, .2, [.34, .24, .14]);
        renderer.drawSphere(tree.x, 2.8, tree.z, 1.05, 1.25, 1.05, [.2, .48, .27]);
      }

      for (const cactus of map.desert) {
        renderer.drawCube(cactus.x, .85, cactus.z, .16, .85, .16, [.23, .48, .31]);
        renderer.drawCube(cactus.x - .3, 1, cactus.z, .3, .09, .1, [.23, .48, .31]);
        renderer.drawCube(cactus.x - .5, 1.2, cactus.z, .09, .3, .1, [.23, .48, .31]);
      }

      for (const vehicle of vehicles) {
        if (vehicle.kind === "car") this.drawCar(vehicle);
        else this.drawMotorcycle(vehicle);
      }

      for (const item of loot) {
        if (!item.active) continue;
        const weapon = item.weaponId && weapons[item.weaponId];
        this.drawLoot(item, weapon, elapsed);
      }

      const segments = 56;
      for (let i = 0; i < segments; i++) {
        const angle = i * Math.PI * 2 / segments;
        const x = map.zoneCenterX + Math.cos(angle) * zoneRadius;
        const z = map.zoneCenterZ + Math.sin(angle) * zoneRadius;
        renderer.drawCube(x, .08, z, .09, .04, .25, [.18, .92, .78], angle);
      }

      const wallSegments = 42;
      const wallHeight = map.teamMode ? 1.9 : 1.2;
      for (let i = 0; i < wallSegments; i++) {
        const angle = i * Math.PI * 2 / wallSegments;
        const x = map.zoneCenterX + Math.cos(angle) * zoneRadius;
        const z = map.zoneCenterZ + Math.sin(angle) * zoneRadius;
        renderer.drawCube(x, wallHeight, z, .075, wallHeight, zoneRadius * Math.PI / wallSegments * .84, [.12, .53, .58], -angle);
      }
    }

    drawLoot(item, weapon, elapsed) {
      const renderer = this.renderer;
      const bob = Math.sin(elapsed * 2.1 + item.x * .3) * .025;
      let markerColor;
      if (item.type === "armor") {
        this.drawArmorPickup(item, bob);
        markerColor = [.3, .62, .96];
      } else if (item.type === "medkit") {
        this.drawMedkitPickup(item, bob);
        markerColor = [.28, .82, .56];
      } else if (weapon) {
        this.drawFloorWeapon(item, weapon, bob);
        markerColor = weapon.color;
      } else {
        return;
      }
      renderer.drawSphere(item.x, .78 + bob, item.z, .065, .065, .065, markerColor);
    }

    drawFloorWeapon(item, weapon, bob) {
      const renderer = this.renderer;
      const y = .14 + bob;
      const { x, z } = item;
      const dark = [.09, .14, .17];
      const metal = [.36, .46, .49];

      if (weapon.id === "sidearm") {
        renderer.drawCube(x, y + .09, z + .01, .09, .055, .15, weapon.color);
        renderer.drawCube(x, y + .09, z - .2, .035, .03, .12, metal);
        renderer.drawCube(x, y + .025, z + .1, .05, .09, .065, dark);
        renderer.drawCube(x, y + .16, z - .015, .055, .025, .04, metal);
        return;
      }

      const rapid = weapon.id === "rapid";
      const heavy = weapon.id === "lance";
      renderer.drawCube(x, y + .1, z, heavy ? .14 : .105, .065, heavy ? .27 : .21, weapon.color);
      renderer.drawCube(
        x, y + .09, z - (rapid ? .19 : .25),
        heavy ? .11 : .08, .055, heavy ? .25 : rapid ? .17 : .27, dark
      );
      renderer.drawCube(
        x, y + .09, z - (heavy ? .65 : rapid ? .43 : .56),
        heavy ? .035 : .027, .027, heavy ? .33 : rapid ? .18 : .25, metal
      );
      renderer.drawCube(
        x, y + .09, z - (heavy ? 1 : rapid ? .57 : .77),
        heavy ? .07 : .045, .04, .075, dark
      );
      renderer.drawCube(
        x, y + .1, z + (rapid ? .2 : .31),
        rapid ? .07 : .09, .06, rapid ? .13 : .19, dark
      );
      renderer.drawCube(
        x, y + .16, z + .025, .065, .11, .07, dark
      );
      renderer.drawCube(x + .075, y + .07, z + .16, .045, .075, .055, dark);
      renderer.drawCube(x, y + .19, z - .045, heavy ? .1 : .065, .035, heavy ? .16 : .075, metal);
      renderer.drawCube(x, y + .25, z - .045, heavy ? .075 : .05, .035, heavy ? .12 : .055, weapon.color);

      if (rapid) {
        renderer.drawSphere(x + .11, y + .075, z + .03, .085, .085, .085, weapon.color);
      } else if (heavy) {
        renderer.drawCube(x - .13, y + .055, z - .4, .025, .07, .16, metal);
        renderer.drawCube(x + .13, y + .055, z - .4, .025, .07, .16, metal);
      } else {
        renderer.drawCube(x, y + .045, z + .035, .065, .095, .075, metal);
      }
    }

    drawArmorPickup(item, bob) {
      const renderer = this.renderer;
      const { x, z } = item;
      renderer.drawCube(x, .2 + bob, z, .28, .14, .14, [.11, .2, .26]);
      renderer.drawCube(x, .2 + bob, z + .145, .21, .095, .025, [.24, .58, .78]);
      renderer.drawCube(x, .2 + bob, z - .145, .21, .095, .025, [.15, .34, .46]);
      renderer.drawCube(x - .2, .31 + bob, z, .085, .075, .12, [.28, .65, .82]);
      renderer.drawCube(x + .2, .31 + bob, z, .085, .075, .12, [.28, .65, .82]);
      renderer.drawCube(x, .075 + bob, z, .27, .04, .16, [.08, .14, .19]);
      renderer.drawCube(x - .19, .16 + bob, z + .17, .06, .055, .035, [.77, .87, .84]);
      renderer.drawCube(x + .19, .16 + bob, z + .17, .06, .055, .035, [.77, .87, .84]);
      renderer.drawCube(x, .22 + bob, z + .176, .025, .045, .012, [.79, .91, .88]);
    }

    drawMedkitPickup(item, bob) {
      const renderer = this.renderer;
      const { x, z } = item;
      const white = [.78, .87, .82];
      const green = [.12, .62, .4];
      renderer.drawCube(x, .17 + bob, z, .2, .14, .15, white);
      renderer.drawCube(x, .17 + bob, z + .155, .13, .105, .025, [.32, .44, .4]);
      renderer.drawCube(x, .17 + bob, z + .183, .035, .075, .014, green);
      renderer.drawCube(x, .17 + bob, z + .183, .09, .03, .014, green);
      renderer.drawCube(x, .315 + bob, z, .035, .012, .1, green);
      renderer.drawCube(x, .315 + bob, z, .1, .012, .035, green);
      renderer.drawCube(x, .34 + bob, z, .11, .018, .035, [.2, .3, .28]);
    }

    drawCar(car) {
      const renderer = this.renderer;
      const rotatePoint = (x, z) => ({
        x: car.x + x * Math.cos(car.angle) + z * Math.sin(car.angle),
        z: car.z - x * Math.sin(car.angle) + z * Math.cos(car.angle)
      });
      renderer.drawCube(car.x, .55, car.z, 1.45, .42, .76, car.color, car.angle);
      renderer.drawCube(
        car.x - Math.sin(car.angle) * .1, 1.08, car.z - Math.cos(car.angle) * .1,
        .75, .35, .58, [.25, .38, .42], car.angle
      );
      for (const x of [-.95, .95]) {
        for (const z of [-.62, .62]) {
          const wheel = rotatePoint(x, z);
          renderer.drawSphere(wheel.x, .29, wheel.z, .25, .25, .2, [.08, .1, .11]);
        }
      }
    }

    drawMotorcycle(motorcycle) {
      const renderer = this.renderer;
      const rotatePoint = (x, z) => ({
        x: motorcycle.x + x * Math.cos(motorcycle.angle) + z * Math.sin(motorcycle.angle),
        z: motorcycle.z - x * Math.sin(motorcycle.angle) + z * Math.cos(motorcycle.angle)
      });
      for (const z of [-.72, .72]) {
        const wheel = rotatePoint(0, z);
        renderer.drawSphere(wheel.x, .27, wheel.z, .23, .23, .23, [.08, .1, .11]);
      }
      renderer.drawCube(motorcycle.x, .57, motorcycle.z, .28, .22, .58, motorcycle.color, motorcycle.angle);
      renderer.drawCube(
        motorcycle.x + Math.cos(motorcycle.angle) * .14, .92, motorcycle.z - Math.sin(motorcycle.angle) * .14,
        .36, .06, .08, [.45, .54, .55], motorcycle.angle
      );
    }

    drawMinimap(game) {
      const { map, zoneRadius, loot, vehicles, bots, player } = game;
      const size = this.minimap.width;
      const center = size / 2;
      const radius = center - 5;
      const scale = radius / map.bounds;
      const ctx = this.minimapContext;
      const pointX = x => center + (x - map.zoneCenterX) * scale;
      const pointY = z => center + (z - map.zoneCenterZ) * scale;

      ctx.clearRect(0, 0, size, size);
      ctx.save();
      ctx.beginPath();
      ctx.arc(center, center, radius, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "#132b38";
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = map.teamMode ? "#3d5650" : "#315c45";
      ctx.beginPath();
      ctx.arc(center, center, radius, 0, Math.PI * 2);
      ctx.fill();

      for (const patch of map.terrain) {
        ctx.fillStyle = patch.color[0] > .5 ? "#aa8755" : "#58615b";
        ctx.fillRect(
          pointX(patch.x - patch.w / 2),
          pointY(patch.z - patch.d / 2),
          patch.w * scale,
          patch.d * scale
        );
      }
      for (const road of map.roads) {
        ctx.fillStyle = "#343e43";
        ctx.fillRect(pointX(road.x - road.w / 2), pointY(road.z - road.d / 2), road.w * scale, road.d * scale);
      }
      for (const building of map.buildings) {
        ctx.fillStyle = "#899093";
        ctx.fillRect(pointX(building.x - building.w / 2), pointY(building.z - building.d / 2), building.w * scale, building.d * scale);
      }

      ctx.beginPath();
      ctx.arc(pointX(map.zoneCenterX), pointY(map.zoneCenterZ), zoneRadius * scale, 0, Math.PI * 2);
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#78f0d0";
      ctx.stroke();
      ctx.setLineDash([]);

      for (const item of loot) {
        if (!item.active) continue;
        ctx.fillStyle = item.type === "armor" ? "#69baff" : item.type === "medkit" ? "#64e69f" : "#ffd16f";
        ctx.fillRect(pointX(item.x) - 2, pointY(item.z) - 2, 4, 4);
      }
      for (const vehicle of vehicles) {
        ctx.fillStyle = "#e6e9e9";
        ctx.fillRect(pointX(vehicle.x) - 2, pointY(vehicle.z) - 2, 4, 4);
      }
      for (const bot of bots) {
        if (!bot.alive) continue;
        ctx.fillStyle = map.teamMode && bot.team === "blue" ? "#67baff" : "#ff716e";
        ctx.beginPath();
        ctx.arc(pointX(bot.x), pointY(bot.z), 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.save();
      ctx.translate(pointX(player.x), pointY(player.z));
      ctx.rotate(player.yaw);
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(-5, 5);
      ctx.lineTo(5, 5);
      ctx.closePath();
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.restore();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(center, center, radius, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#9cabb2";
      ctx.stroke();

      const heading = (player.yaw * 180 / Math.PI + 360) % 360;
      const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
      this.compass.textContent = `${directions[Math.round(heading / 45) % directions.length]} · ${String(Math.round(heading)).padStart(3, "0")}°`;
      const eastWest = player.x < -10 ? "O" : player.x > 10 ? "E" : "";
      const northSouth = player.z < -10 ? "N" : player.z > 10 ? "S" : "";
      this.mapSector.textContent = [northSouth, eastWest].filter(Boolean).join("") || "CENTRO";
    }

    drawBot(bot, weapons) {
      if (!bot.alive) return;
      const renderer = this.renderer;
      const weapon = weapons[bot.weaponId] || weapons.sidearm;
      const bodyColor = bot.color;
      const yaw = bot.yaw || 0;
      const forwardX = Math.sin(yaw);
      const forwardZ = -Math.cos(yaw);
      const sideX = Math.cos(yaw);
      const sideZ = Math.sin(yaw);
      const rotation = Math.PI - yaw;
      const weaponX = bot.x + forwardX * .58;
      const weaponZ = bot.z + forwardZ * .58;
      renderer.drawCube(bot.x, .95, bot.z, .3, .43, .22, bodyColor, rotation);
      renderer.drawCube(bot.x, 1.05, bot.z - forwardZ * .27, .23, .3, .13, [.18, .24, .28], rotation);
      renderer.drawCube(bot.x - sideX * .15, .34, bot.z - sideZ * .15, .13, .32, .14, [.16, .2, .23], rotation);
      renderer.drawCube(bot.x + sideX * .15, .34, bot.z + sideZ * .15, .13, .32, .14, [.16, .2, .23], rotation);
      renderer.drawSphere(bot.x, 1.57, bot.z, .24, .25, .23, [.68, .53, .42]);
      renderer.drawCube(bot.x, 1.79, bot.z, .28, .1, .27, [.16, .22, .27], rotation);
      renderer.drawCube(bot.x + forwardX * .22, 1.61, bot.z + forwardZ * .22, .16, .075, .035, [.18, .9, .8], rotation);
      renderer.drawCube(bot.x - sideX * .36, 1.03, bot.z - sideZ * .36, .12, .31, .12, bodyColor, rotation);
      renderer.drawCube(bot.x + sideX * .36, 1.03, bot.z + sideZ * .36, .12, .31, .12, bodyColor, rotation);
      if (bot.armor > 0) {
        renderer.drawCube(bot.x, 1.02, bot.z - forwardZ * .31, .24, .21, .075, [.31, .57, .7], rotation);
        renderer.drawCube(bot.x, 1.05, bot.z + forwardZ * .31, .24, .21, .075, [.22, .39, .5], rotation);
      }
      renderer.drawCube(weaponX, 1.12, weaponZ, .09, .09, weapon.id === "lance" ? .42 : .28, weapon.color, rotation);
      if (bot.shotFlash > 0) {
        const flashX = bot.x + forwardX * .9;
        const flashZ = bot.z + forwardZ * .9;
        renderer.drawSphere(flashX, 1.12, flashZ, .12, .12, .12, [1, .49, .24]);
      }
    }

    drawWeapon(player, characterId) {
      const renderer = this.renderer;
      const cosPitch = Math.cos(player.pitch);
      const forward = [
        Math.sin(player.yaw) * cosPitch,
        Math.sin(player.pitch),
        -Math.cos(player.yaw) * cosPitch
      ];
      const right = [Math.cos(player.yaw), 0, Math.sin(player.yaw)];
      const up = [
        -Math.sin(player.yaw) * Math.sin(player.pitch),
        cosPitch,
        Math.cos(player.yaw) * Math.sin(player.pitch)
      ];
      const origin = [player.x, player.eyeY, player.z];
      const point = (forwardDistance, rightDistance, upDistance) => [
        origin[0] + forward[0] * forwardDistance + right[0] * rightDistance + up[0] * upDistance,
        origin[1] + forward[1] * forwardDistance + right[1] * rightDistance + up[1] * upDistance,
        origin[2] + forward[2] * forwardDistance + right[2] * rightDistance + up[2] * upDistance
      ];
      const body = point(.93, .3, -.35);
      const barrel = point(1.2, .3, -.32);
      const grip = point(.82, .3, -.52);
      const rotation = Math.PI - player.yaw;
      const sleeve = point(.47, .47, -.49);
      const hand = point(.77, .39, -.36);
      const sleeveColor = characterId === "maya" ? [.52, .23, .34] : [.19, .31, .39];
      renderer.drawCube(sleeve[0], sleeve[1], sleeve[2], .13, .13, .24, sleeveColor, rotation);
      renderer.drawCube(hand[0], hand[1], hand[2], .06, .055, .08, [.14, .17, .18], rotation);
      renderer.drawCube(body[0], body[1], body[2], .11, .09, .23, [.13, .22, .27], rotation);
      renderer.drawCube(barrel[0], barrel[1], barrel[2], .06, .06, .16, player.weapon.color, rotation);
      renderer.drawCube(grip[0], grip[1], grip[2], .06, .12, .07, [.16, .3, .33], rotation);
      if (player.shotFlash > 0) {
        const flash = point(1.36, .35, -.24);
        renderer.drawSphere(flash[0], flash[1], flash[2], .11, .11, .11, [1, .83, .36]);
      }
    }

    drawTracers(tracers) {
      const renderer = this.renderer;
      for (const tracer of tracers) {
        for (let distance = 1; distance < tracer.distance; distance += 1.6) {
          const x = tracer.x + tracer.direction.x * distance;
          const y = tracer.y + tracer.direction.y * distance;
          const z = tracer.z + tracer.direction.z * distance;
          const color = tracer.enemy ? [1, .32, .25] : [1, .86, .48];
          renderer.drawSphere(x, y, z, .03, .03, .03, color);
        }
      }
    }
  }

  window.GameScene = GameScene;
})();
