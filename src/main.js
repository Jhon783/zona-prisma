(() => {
  const canvas = document.getElementById("game");
  const gameFrame = canvas.closest(".game-frame");
  const overlay = document.getElementById("overlay");
  const title = document.getElementById("dialog-title");
  const copy = document.getElementById("dialog-copy");
  const icon = document.getElementById("dialog-icon");
  const startButton = document.getElementById("start-button");
  const returnLobbyButton = document.getElementById("return-lobby-button");
  const pauseActions = document.getElementById("pause-actions");
  const exitMatchButton = document.getElementById("exit-match-button");
  const exitFeedbackForm = document.getElementById("exit-feedback-form");
  const exitReason = document.getElementById("exit-reason");
  const exitDetails = document.getElementById("exit-details");
  const exitDetailsLabel = document.getElementById("exit-details-label");
  const cancelExitButton = document.getElementById("cancel-exit-button");
  const confirmExitButton = document.getElementById("confirm-exit-button");
  const dialogHint = document.getElementById("dialog-hint");
  const remainingLabel = document.getElementById("remaining");
  const healthLabel = document.getElementById("health");
  const armorLabel = document.getElementById("armor");
  const ammoLabel = document.getElementById("ammo");
  const killsLabel = document.getElementById("kills");
  const zoneLabel = document.getElementById("zone-timer");
  const cashLabel = document.getElementById("cash");
  const cashCard = cashLabel.closest(".hud-card");
  const shopCashLabel = document.getElementById("shop-cash");
  const shopPanel = document.getElementById("shop-panel");
  const shopFeedback = document.getElementById("shop-feedback");
  const characterSection = document.getElementById("character-section");
  const modeSection = document.getElementById("mode-section");
  const populationLabel = document.getElementById("population-label");
  const modeBadge = document.getElementById("mode-badge");
  const compass = document.getElementById("compass");
  const minimapShell = document.getElementById("minimap-shell");
  const minimap = document.getElementById("minimap");
  const mapSector = document.getElementById("map-sector");
  const killFeed = document.getElementById("kill-feed");
  const combatDock = document.getElementById("combat-dock");
  const healButton = document.getElementById("heal-button");
  const medkitsLabel = document.getElementById("medkits");
  const interactionPrompt = document.getElementById("interaction-prompt");
  const interactionText = document.getElementById("interaction-text");
  const interactionButton = document.getElementById("interaction-button");
  const touchControls = document.querySelector(".touch-controls");
  const weaponSlotButtons = [...document.querySelectorAll(".weapon-slot")];
  const slotNames = [document.getElementById("slot-1-name"), document.getElementById("slot-2-name")];
  const slotAmmo = [document.getElementById("slot-1-ammo"), document.getElementById("slot-2-ammo")];
  const crosshair = document.getElementById("crosshair");
  const alertLabel = document.getElementById("match-alert");
  const level = window.GameLevel;
  const weapons = window.GameWeapons;
  const input = new window.GameInput(canvas);
  const audio = new window.GameAudio();
  const weaponCards = [...document.querySelectorAll(".weapon-card")];
  const characterCards = [...document.querySelectorAll(".character-card")];
  const modeCards = [...document.querySelectorAll(".mode-card")];
  const characters = {
    nico: "Nico",
    maya: "Maya"
  };

  let scene;
  try {
    const renderer = new window.GameRenderer(canvas);
    scene = new window.GameScene(renderer, { minimap, compass, mapSector, crosshair });
  } catch (error) {
    title.textContent = "No se pudo iniciar el juego";
    copy.textContent = error.message;
    startButton.disabled = true;
    console.error(error);
    return;
  }

  let state = "lobby";
  let cash = 800;
  let gameMode = "island";
  let characterId = "nico";
  let map = level.maps[gameMode];
  let selectedWeaponId = "sidearm";
  const purchasedWeapons = new Set(["sidearm"]);
  let player = new window.GamePlayer(0, 0, weapons[selectedWeaponId]);
  let bots = level.makeBots(gameMode);
  let loot = [];
  let weaponSlots = [{ id: selectedWeaponId, ammo: weapons[selectedWeaponId].magazine, reserve: weapons[selectedWeaponId].reserveStart }, null];
  let activeWeaponSlot = 0;
  let vehicles = [];
  let vehicleSeat = null;
  let interactRequested = false;
  let kills = 0;
  let elapsed = 0;
  let zoneRadius = map.startZoneRadius;
  let zoneSoundPlayed = false;
  let tracers = [];
  let hitMarkerTime = 0;
  let alertClock = 0;
  let lastTime = 0;

  function reset() {
    map = level.maps[gameMode];
    if (gameMode !== "teams" || !purchasedWeapons.has(selectedWeaponId)) selectedWeaponId = "sidearm";
    const spawn = gameMode === "teams" ? { x: 0, z: 17 } : { x: 0, z: 0 };
    vehicles = [
      ...map.cars.map((vehicle, index) => ({ ...vehicle, id: `car-${index}`, kind: "car" })),
      ...map.motorcycles.map((vehicle, index) => ({ ...vehicle, id: `bike-${index}`, kind: "motorcycle" }))
    ];
    refreshMapObstacles();
    player = new window.GamePlayer(spawn.x, spawn.z, weapons[selectedWeaponId]);
    player.characterId = characterId;
    bots = level.makeBots(gameMode);
    loot = map.loot.map(item => ({ ...item, active: true }));
    weaponSlots = [{
      id: selectedWeaponId,
      ammo: player.ammo,
      reserve: player.reserve
    }, null];
    activeWeaponSlot = 0;
    vehicleSeat = null;
    interactRequested = false;
    kills = 0;
    elapsed = 0;
    zoneRadius = map.startZoneRadius;
    zoneSoundPlayed = false;
    tracers = [];
    hitMarkerTime = 0;
    alertClock = 0;
    killFeed.replaceChildren();
    interactionPrompt.hidden = true;
    showAlert("");
    updateHud();
  }

  function refreshMapObstacles() {
    map.obstacles = [
      ...map.teamObstacles,
      ...map.buildings,
      ...vehicles.map(vehicle => ({
        x: vehicle.x,
        z: vehicle.z,
        w: vehicle.kind === "car" ? 2.4 : 1.2,
        d: vehicle.kind === "car" ? 4.2 : 2.4,
        h: vehicle.kind === "car" ? 1.2 : .8,
        vehicleId: vehicle.id
      }))
    ];
  }

  function updateHud() {
    const aliveBots = bots.filter(bot => bot.alive).length;
    if (map.teamMode) {
      const allies = bots.filter(bot => bot.alive && bot.team === "blue").length + 1;
      const enemies = bots.filter(bot => bot.alive && bot.team === "red").length;
      populationLabel.textContent = "Equipos";
      remainingLabel.textContent = `${allies}-${enemies}`;
    } else {
      populationLabel.textContent = "Jugadores";
      remainingLabel.textContent = String(aliveBots + 1).padStart(2, "0");
    }
    healthLabel.textContent = String(Math.max(0, Math.ceil(player.health)));
    armorLabel.textContent = String(Math.max(0, Math.ceil(player.armor)));
    ammoLabel.textContent = player.reloadTimer > 0
      ? "RECARGANDO"
      : `${player.ammo} / ${player.reserve}`;
    zoneLabel.textContent = `${Math.ceil(Math.max(0, map.zoneDuration - elapsed))}s`;
    killsLabel.textContent = String(kills);
    medkitsLabel.textContent = String(player.medkits);
    healButton.disabled = player.medkits <= 0 || player.health >= 100;
    cashCard.hidden = !map.teamMode || state === "lobby";
    cashLabel.textContent = `$${cash}`;
    shopCashLabel.textContent = `$${cash}`;
    updateWeaponHud();
  }

  function updateWeaponHud() {
    weaponSlotButtons.forEach((button, index) => {
      const slot = weaponSlots[index];
      const active = index === activeWeaponSlot;
      button.classList.toggle("active", active);
      button.classList.toggle("empty", !slot);
      button.disabled = !slot;
      if (!slot) {
        slotNames[index].textContent = "VACÍO";
        slotAmmo[index].textContent = "—";
        return;
      }
      slotNames[index].textContent = weapons[slot.id].name;
      slotAmmo[index].textContent = active
        ? `${player.ammo} / ${player.reserve}`
        : `${slot.ammo} / ${slot.reserve}`;
    });
  }

  function setCombatWidgets(visible) {
    const hidden = !visible;
    minimapShell.hidden = hidden;
    compass.hidden = hidden;
    killFeed.hidden = hidden || killFeed.children.length === 0;
    combatDock.hidden = hidden;
    interactionPrompt.hidden = hidden || !vehicleSeat && !findNearbyVehicle();
    touchControls.hidden = hidden;
  }

  function updateShop() {
    shopCashLabel.textContent = `$${cash}`;
    for (const card of weaponCards) {
      const weapon = weapons[card.dataset.weapon];
      const owned = purchasedWeapons.has(weapon.id);
      card.classList.toggle("selected", weapon.id === selectedWeaponId);
      card.disabled = !owned && cash < weapon.cost;
      card.querySelector("span").textContent = owned
        ? (weapon.id === selectedWeaponId ? "EQUIPADO" : "ADQUIRIDO")
        : (weapon.cost === 0 ? "GRATIS" : `$${weapon.cost}`);
    }
  }

  function showLobby() {
    state = "lobby";
    reset();
    title.textContent = "Prepara tu partida";
    copy.textContent = "Elige tu apariencia y modo. Entra a la armería del 4 vs 4 antes de desplegarte.";
    icon.textContent = "◇";
    startButton.textContent = "Entrar a la partida";
    startButton.hidden = false;
    dialogHint.hidden = false;
    pauseActions.hidden = true;
    exitFeedbackForm.hidden = true;
    characterSection.hidden = false;
    modeSection.hidden = false;
    shopPanel.hidden = true;
    cashCard.hidden = true;
    returnLobbyButton.hidden = true;
    startButton.textContent = gameMode === "teams" ? "Entrar a la armería" : "Entrar a la partida";
    overlay.hidden = false;
    modeBadge.hidden = true;
    setCombatWidgets(false);
    updateShop();
  }

  function showArmory() {
    state = "armory";
    reset();
    title.textContent = "Armería de escuadrón";
    copy.textContent = "Elige tu arma inicial para el duelo 4 vs 4.";
    icon.textContent = "◇";
    startButton.textContent = "Desplegar";
    startButton.hidden = false;
    returnLobbyButton.hidden = false;
    dialogHint.hidden = true;
    pauseActions.hidden = true;
    exitFeedbackForm.hidden = true;
    characterSection.hidden = true;
    modeSection.hidden = true;
    shopPanel.hidden = false;
    cashCard.hidden = false;
    overlay.hidden = false;
    modeBadge.hidden = true;
    shopFeedback.textContent = "Elige y equipa un arma antes de desplegarte.";
    setCombatWidgets(false);
    updateShop();
    audio.select();
  }

  function enterSelectedMode() {
    audio.unlock();
    if (gameMode === "teams") showArmory();
    else start();
  }

  function setOverlay(nextState, heading, message, buttonText, symbol) {
    state = nextState;
    title.textContent = heading;
    copy.textContent = message;
    startButton.textContent = buttonText;
    icon.textContent = symbol;
    startButton.hidden = false;
    dialogHint.hidden = false;
    pauseActions.hidden = nextState !== "paused";
    exitFeedbackForm.hidden = true;
    characterSection.hidden = true;
    modeSection.hidden = true;
    shopPanel.hidden = true;
    returnLobbyButton.hidden = true;
    overlay.hidden = false;
    modeBadge.hidden = false;
    setCombatWidgets(false);
  }

  function start() {
    audio.unlock();
    reset();
    input.clearPendingActions();
    state = "playing";
    overlay.hidden = true;
    pauseActions.hidden = true;
    exitFeedbackForm.hidden = true;
    returnLobbyButton.hidden = true;
    modeBadge.textContent = `${characters[characterId]} · ${map.name}`;
    modeBadge.hidden = false;
    setCombatWidgets(true);
    lastTime = performance.now();
  }

  function resume() {
    audio.unlock();
    input.clearPendingActions();
    state = "playing";
    overlay.hidden = true;
    pauseActions.hidden = true;
    exitFeedbackForm.hidden = true;
    modeBadge.hidden = false;
    setCombatWidgets(true);
    lastTime = performance.now();
  }

  function openExitFeedback() {
    state = "exit-feedback";
    title.textContent = "Antes de salir";
    copy.textContent = "Cuéntanos por qué dejas la partida.";
    icon.textContent = "↗";
    exitFeedbackForm.reset();
    exitDetails.required = false;
    exitDetailsLabel.textContent = "Comentario adicional (opcional)";
    confirmExitButton.disabled = true;
    startButton.hidden = true;
    pauseActions.hidden = true;
    dialogHint.hidden = true;
    exitFeedbackForm.hidden = false;
    exitReason.focus();
  }

  function updateExitFeedbackValidity() {
    const needsDetails = exitReason.value === "other";
    exitDetails.required = needsDetails;
    exitDetailsLabel.textContent = needsDetails ? "Cuéntanos el motivo" : "Comentario adicional (opcional)";
    confirmExitButton.disabled = !exitReason.value || (needsDetails && !exitDetails.value.trim());
  }

  function cancelExitFeedback() {
    state = "paused";
    title.textContent = "Partida en pausa";
    copy.textContent = "La arena espera. Vuelve cuando estés listo.";
    icon.textContent = "Ⅱ";
    exitFeedbackForm.hidden = true;
    startButton.hidden = false;
    pauseActions.hidden = false;
    dialogHint.hidden = false;
    exitMatchButton.focus();
  }

  function returnToLobby() {
    input.clearPendingActions();
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    showLobby();
  }

  function showAlert(message) {
    alertLabel.textContent = message;
    alertLabel.hidden = !message;
  }

  function buyOrEquip(weaponId) {
    if (gameMode !== "teams") return;
    const weapon = weapons[weaponId];
    if (!weapon) return;
    if (!purchasedWeapons.has(weaponId)) {
      if (cash < weapon.cost) {
        shopFeedback.textContent = `Te faltan $${weapon.cost - cash} para adquirir ${weapon.name}.`;
        return;
      }
      cash -= weapon.cost;
      purchasedWeapons.add(weaponId);
      shopFeedback.textContent = `Arma comprada y equipada: ${weapon.name}.`;
      audio.purchase();
    } else {
      shopFeedback.textContent = `${weapon.name} equipado.`;
      audio.select();
    }
    selectedWeaponId = weaponId;
    updateShop();
    cashLabel.textContent = `$${cash}`;
  }

  function reloadWeapon() {
    if (player.reload()) audio.reload();
    updateHud();
  }

  function saveActiveWeapon() {
    weaponSlots[activeWeaponSlot] = {
      id: selectedWeaponId,
      ammo: player.ammo,
      reserve: player.reserve
    };
  }

  function switchWeaponSlot(index) {
    if (index === activeWeaponSlot || !weaponSlots[index]) return;
    saveActiveWeapon();
    activeWeaponSlot = index;
    const slot = weaponSlots[index];
    selectedWeaponId = slot.id;
    player.equip(weapons[slot.id], slot.ammo, slot.reserve);
    audio.select();
    updateHud();
  }

  function equipPickup(weapon) {
    const ownedSlot = weaponSlots.findIndex(slot => slot && slot.id === weapon.id);
    if (ownedSlot === activeWeaponSlot) {
      player.reserve = Math.min(player.reserve + weapon.magazine, weapon.reserveStart * 2);
      saveActiveWeapon();
      return;
    }
    if (ownedSlot >= 0) {
      switchWeaponSlot(ownedSlot);
      const current = weaponSlots[ownedSlot];
      current.reserve = Math.min(current.reserve + weapon.magazine, weapon.reserveStart * 2);
      player.reserve = current.reserve;
      return;
    }
    const nextSlot = activeWeaponSlot === 0 ? 1 : 0;
    saveActiveWeapon();
    weaponSlots[nextSlot] = {
      id: weapon.id,
      ammo: weapon.magazine,
      reserve: weapon.reserveStart
    };
    activeWeaponSlot = nextSlot;
    selectedWeaponId = weapon.id;
    player.equip(weapon);
  }

  function useMedkit() {
    if (player.medkits <= 0 || player.health >= 100) return;
    player.medkits--;
    player.health = Math.min(100, player.health + 45);
    audio.heal();
    showAlert("Botiquín aplicado · +45 salud");
    alertClock = 1.5;
    updateHud();
  }

  function addKillFeed(message) {
    const entry = document.createElement("li");
    entry.textContent = message;
    killFeed.prepend(entry);
    while (killFeed.children.length > 3) killFeed.lastElementChild.remove();
    killFeed.hidden = false;
  }

  function findNearbyVehicle() {
    if (vehicleSeat) return null;
    let nearest = null;
    for (const vehicle of vehicles) {
      const distance = Math.hypot(player.x - vehicle.x, player.z - vehicle.z);
      if (distance <= 3.4 && (!nearest || distance < nearest.distance)) {
        nearest = { vehicle, distance };
      }
    }
    return nearest && nearest.vehicle;
  }

  function updateInteractionPrompt() {
    if (vehicleSeat) {
      interactionText.textContent = "E · Salir del vehículo";
      interactionPrompt.hidden = false;
      return;
    }
    const vehicle = findNearbyVehicle();
    interactionPrompt.hidden = !vehicle;
    if (vehicle) {
      interactionText.textContent = `E · Conducir ${vehicle.kind === "car" ? "auto" : "moto"}`;
    }
  }

  function interactWithVehicle() {
    if (vehicleSeat) {
      const vehicle = vehicleSeat;
      const sideAngle = vehicle.angle + Math.PI / 2;
      const exits = [
        { x: vehicle.x + Math.cos(sideAngle) * 2.2, z: vehicle.z - Math.sin(sideAngle) * 2.2 },
        { x: vehicle.x - Math.cos(sideAngle) * 2.2, z: vehicle.z + Math.sin(sideAngle) * 2.2 },
        { x: vehicle.x + Math.sin(vehicle.angle) * 3, z: vehicle.z - Math.cos(vehicle.angle) * 3 }
      ];
      const exit = exits.find(point => canOccupy(point.x, point.z, vehicle.id));
      if (!exit) {
        showAlert("No hay espacio para salir aquí");
        alertClock = 1;
        return;
      }
      player.x = exit.x;
      player.z = exit.z;
      vehicleSeat = null;
      refreshMapObstacles();
      showAlert("Has salido del vehículo");
      alertClock = 1;
      updateInteractionPrompt();
      return;
    }
    const vehicle = findNearbyVehicle();
    if (!vehicle) return;
    vehicleSeat = vehicle;
    player.x = vehicle.x;
    player.z = vehicle.z;
    player.yaw = vehicle.angle;
    refreshMapObstacles();
    showAlert("Vehículo listo · WASD para conducir · E para salir");
    alertClock = 2;
    updateInteractionPrompt();
  }

  function updateVehicle(dt) {
    const vehicle = vehicleSeat;
    const mouse = input.consumeLookDelta();
    player.yaw += mouse.x * (input.touchMode ? .004 : .0025);
    const steering = Number(input.isDown("KeyD", "ArrowRight")) - Number(input.isDown("KeyA", "ArrowLeft"));
    player.yaw += steering * (vehicle.kind === "car" ? 1.55 : 1.9) * dt;
    const throttle = Number(input.isDown("KeyW")) - Number(input.isDown("KeyS"));
    const speed = vehicle.kind === "car" ? 12 : 15;
    const direction = throttle < 0 ? .45 : 1;
    const nextX = clamp(vehicle.x + Math.sin(player.yaw) * throttle * speed * direction * dt, -map.bounds, map.bounds);
    const nextZ = clamp(vehicle.z - Math.cos(player.yaw) * throttle * speed * direction * dt, -map.bounds, map.bounds);
    if (canOccupy(nextX, nextZ, vehicle.id)) {
      vehicle.x = nextX;
      vehicle.z = nextZ;
      vehicle.angle = player.yaw;
      player.x = nextX;
      player.z = nextZ;
      refreshMapObstacles();
    }
    player.updateCombatTimers(dt);
  }

  function moveAgent(x, z, dx, dz) {
    const limit = map.bounds - .7;
    const nextX = clamp(x + dx, -limit, limit);
    if (canOccupy(nextX, z)) x = nextX;
    const nextZ = clamp(z + dz, -limit, limit);
    if (canOccupy(x, nextZ)) z = nextZ;
    return { x, z };
  }

  function canOccupy(x, z, ignoredVehicleId = null) {
    return map.obstacles.every(obstacle => obstacle.vehicleId === ignoredVehicleId ||
      Math.abs(x - obstacle.x) >= obstacle.w / 2 + .38 ||
      Math.abs(z - obstacle.z) >= obstacle.d / 2 + .38
    );
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function lineBlocked(origin, direction, distance, ignoredVehicleId = null) {
    for (let step = .35; step < distance; step += .35) {
      const x = origin.x + direction.x * step;
      const y = origin.y + direction.y * step;
      const z = origin.z + direction.z * step;
      if (map.obstacles.some(obstacle => obstacle.vehicleId !== ignoredVehicleId &&
        Math.abs(x - obstacle.x) < obstacle.w / 2 &&
        Math.abs(z - obstacle.z) < obstacle.d / 2 &&
        y > 0 && y < obstacle.h
      )) return true;
    }
    return false;
  }

  function directionFromAim() {
    const cosPitch = Math.cos(player.pitch);
    return {
      x: Math.sin(player.yaw) * cosPitch,
      y: Math.sin(player.pitch),
      z: -Math.cos(player.yaw) * cosPitch
    };
  }

  function shoot() {
    if (player.fireCooldown > 0 || player.reloadTimer > 0) return;
    if (player.ammo <= 0) {
      reloadWeapon();
      return;
    }
    player.ammo--;
    player.fireCooldown = player.weapon.fireInterval;
    player.shotFlash = .075;
    audio.shot(player.weapon.id);

    const direction = directionFromAim();
    const origin = { x: player.x, y: player.eyeY, z: player.z };
    let hit = null;
    let closestDistance = 32;
    for (const bot of bots) {
      if (!bot.alive || (map.teamMode && bot.team === "blue")) continue;
      const target = { x: bot.x, y: 1.12, z: bot.z };
      const dx = target.x - origin.x;
      const dy = target.y - origin.y;
      const dz = target.z - origin.z;
      const alongRay = dx * direction.x + dy * direction.y + dz * direction.z;
      if (alongRay <= 0 || alongRay >= closestDistance) continue;
      const distanceSquared = dx * dx + dy * dy + dz * dz;
      const missSquared = distanceSquared - alongRay * alongRay;
      if (missSquared > .66 * .66 || lineBlocked(origin, direction, alongRay, vehicleSeat && vehicleSeat.id)) continue;
      closestDistance = alongRay;
      hit = bot;
    }

    if (hit) {
      hit.health -= player.weapon.damage;
      hitMarkerTime = .16;
      crosshair.classList.add("hit");
      audio.hit();
      if (hit.health <= 0) {
        hit.alive = false;
        kills++;
        const reward = map.teamMode ? 100 : 0;
        cash += reward;
        audio.kill();
        addKillFeed(`Tú  ›  ${hit.name}`);
        showAlert(reward ? `Rival eliminado · +$${reward}` : "Rival eliminado");
        alertClock = 1.2;
        if (reward) updateShop();
      }
    }

    tracers.push({
      x: origin.x, y: origin.y, z: origin.z,
      direction, distance: hit ? closestDistance : 14,
      life: .09, enemy: false
    });
    updateHud();
  }

  function findBotTarget(bot) {
    const candidates = [];
    if (!map.teamMode || bot.team === "red") {
      candidates.push({ target: player, isPlayer: true, x: player.x, y: player.eyeY, z: player.z });
    }
    for (const candidate of bots) {
      if (!candidate.alive || candidate === bot) continue;
      if (map.teamMode && candidate.team === bot.team) continue;
      candidates.push({ target: candidate, isPlayer: false, x: candidate.x, y: 1.12, z: candidate.z });
    }
    let closest = null;
    for (const candidate of candidates) {
      const distance = Math.hypot(candidate.x - bot.x, candidate.z - bot.z);
      if (!closest || distance < closest.distance) closest = { ...candidate, distance };
    }
    return closest;
  }

  function updateBot(bot, dt) {
    const target = findBotTarget(bot);
    if (!target) return;
    const dx = target.x - bot.x;
    const dz = target.z - bot.z;
    const distance = Math.hypot(dx, dz) || 1;
    bot.yaw = Math.atan2(dx, -dz);
    bot.shotFlash = Math.max(0, (bot.shotFlash || 0) - dt);
    const towardX = dx / distance;
    const towardZ = dz / distance;
    let moveX = 0;
    let moveZ = 0;

    if (distance > 8.5) {
      moveX = towardX;
      moveZ = towardZ;
    } else {
      moveX = -towardZ * bot.strafeDirection;
      moveZ = towardX * bot.strafeDirection;
      if (distance < 5.5) {
        moveX -= towardX * .7;
        moveZ -= towardZ * .7;
      }
    }
    const moveLength = Math.hypot(moveX, moveZ) || 1;
    const moved = moveAgent(
      bot.x, bot.z,
      moveX / moveLength * bot.speed * dt,
      moveZ / moveLength * bot.speed * dt
    );
    bot.x = moved.x;
    bot.z = moved.z;
    bot.fireCooldown -= dt;

    if (distance < 24 && bot.fireCooldown <= 0) {
      const origin = { x: bot.x, y: 1.15, z: bot.z };
      const targetPosition = { x: target.x, y: target.y, z: target.z };
      const shotDistance = Math.hypot(targetPosition.x - origin.x, targetPosition.y - origin.y, targetPosition.z - origin.z);
      const direction = {
        x: (targetPosition.x - origin.x) / shotDistance,
        y: (targetPosition.y - origin.y) / shotDistance,
        z: (targetPosition.z - origin.z) / shotDistance
      };
      if (!lineBlocked(origin, direction, shotDistance)) {
        bot.shotFlash = .14;
        audio.enemyShot();
        tracers.push({
          x: origin.x, y: origin.y, z: origin.z,
          direction, distance: shotDistance,
          life: .16, enemy: true
        });
        if (Math.random() < .14) {
          if (target.isPlayer) {
            const damage = 4 + Math.random() * 2;
            const absorbed = Math.min(player.armor, damage * .65);
            player.armor -= absorbed;
            player.health = Math.max(0, player.health - (damage - absorbed));
            audio.damage();
          } else {
            target.target.health -= 4 + Math.random() * 2;
            if (target.target.health <= 0) {
              target.target.alive = false;
              addKillFeed(`${bot.name}  ›  ${target.target.name}`);
            }
          }
        }
      }
      bot.fireCooldown = 2.5 + Math.random() * .9;
    }

    const botZoneDistance = Math.hypot(bot.x - map.zoneCenterX, bot.z - map.zoneCenterZ);
    if (botZoneDistance > zoneRadius) {
      bot.health -= 5 * dt;
      if (bot.health <= 0) bot.alive = false;
    }
  }

  function pickUpLoot() {
    for (const item of loot) {
      if (!item.active || Math.hypot(player.x - item.x, player.z - item.z) > 1.7) continue;
      const type = item.type || "weapon";
      if (type === "armor") {
        if (player.armor >= 100) continue;
        player.armor = Math.min(100, player.armor + item.amount);
        showAlert(`Blindaje recogido · ${Math.ceil(player.armor)}%`);
      } else if (type === "medkit") {
        if (player.medkits >= 3) continue;
        player.medkits = Math.min(3, player.medkits + item.amount);
        showAlert("Botiquín recogido · pulsa Q para usarlo");
      } else {
        const weapon = weapons[item.weaponId];
        if (!weapon) continue;
        equipPickup(weapon);
        selectedWeaponId = weapon.id;
        updateShop();
        showAlert(`Arma recogida: ${weapon.name}`);
      }
      item.active = false;
      audio.pickup();
      alertClock = 1.6;
      updateHud();
    }
  }

  function update(dt) {
    elapsed += dt;
    if (!zoneSoundPlayed && elapsed >= map.zoneShrinkDelay) {
      zoneSoundPlayed = true;
      audio.zone();
    }
    zoneRadius = Math.max(
      map.minZoneRadius,
      map.startZoneRadius - (map.startZoneRadius - map.minZoneRadius) * Math.min(
        1,
        Math.max(0, elapsed - map.zoneShrinkDelay) / (map.zoneDuration - map.zoneShrinkDelay)
      )
    );
    const shouldInteract = interactRequested || input.wasPressed("KeyE");
    interactRequested = false;
    if (vehicleSeat) {
      if (shouldInteract) interactWithVehicle();
      else updateVehicle(dt);
    } else {
      player.update(dt, input, map.obstacles, map.bounds);
      if (shouldInteract) interactWithVehicle();
    }

    if (input.wasPressed("Digit1")) switchWeaponSlot(0);
    if (input.wasPressed("Digit2")) switchWeaponSlot(1);
    if (input.wasPressed("KeyQ")) useMedkit();
    if (input.wasPressed("KeyR")) reloadWeapon();
    if (input.takeFire()) shoot();
    pickUpLoot();
    updateInteractionPrompt();
    if (player.health <= 0) {
      setOverlay("lost", "Te han superado", "La zona se queda con la arena. Ajusta tu estrategia y vuelve a desplegarte.", "Volver al lobby", "◇");
      updateHud();
      return;
    }

    for (const bot of bots) {
      if (bot.alive) updateBot(bot, dt);
    }
    if (player.health <= 0) {
      setOverlay("lost", "Te han superado", "La zona se queda con la arena. Ajusta tu estrategia y vuelve a desplegarte.", "Volver al lobby", "◇");
      updateHud();
      return;
    }

    const distanceFromZone = Math.hypot(player.x - map.zoneCenterX, player.z - map.zoneCenterZ);
    if (distanceFromZone > zoneRadius) player.health = Math.max(0, player.health - 8 * dt);
    const enemiesAlive = bots.filter(bot => bot.alive && (!map.teamMode || bot.team === "red")).length;
    if (enemiesAlive === 0) {
      const result = map.teamMode
        ? `Tu equipo ganó el duelo 4 vs 4 con ${Math.ceil(player.health)} de energía restante.`
        : `Has sobrevivido en la isla con ${Math.ceil(player.health)} de energía restante.`;
      setOverlay("won", map.teamMode ? "¡Victoria de equipo!" : "¡Último en pie!", result, "Volver al lobby", "✦");
    }

    alertClock = Math.max(0, alertClock - dt);
    if (alertClock === 0) {
      if (distanceFromZone > zoneRadius) showAlert("Fuera de la zona segura · vuelve al círculo");
      else if (elapsed >= map.zoneShrinkDelay && elapsed < map.zoneShrinkDelay + 10) showAlert("¡La zona empieza a cerrarse!");
      else showAlert("");
    }

    hitMarkerTime = Math.max(0, hitMarkerTime - dt);
    if (hitMarkerTime === 0) crosshair.classList.remove("hit");
    tracers = tracers.filter(tracer => {
      tracer.life -= dt;
      return tracer.life > 0;
    });
    updateHud();
  }

  function render() {
    const inLobby = state === "lobby";
    gameFrame.classList.toggle("is-lobby", inLobby);
    if (inLobby) {
      scene.renderLobby(characterId);
      return;
    }
    scene.render({
      player, map, bots, loot, vehicles, zoneRadius, elapsed, tracers,
      characterId, weapons,
      playing: state === "playing",
      aiming: input.isAiming()
    });
  }

  function frame(now) {
    const dt = Math.min((now - lastTime) / 1000, .04);
    lastTime = now;
    if (state === "playing") update(dt);
    render();
    input.finishFrame();
    requestAnimationFrame(frame);
  }

  window.addEventListener("keydown", event => {
    if (event.code === "Enter" && state === "lobby") enterSelectedMode();
    else if (event.code === "Enter" && state === "armory") start();
    else if (event.code === "Enter" && (state === "won" || state === "lost")) showLobby();
    if (event.code === "Escape" && state === "playing") {
      setOverlay("paused", "Partida en pausa", "La arena espera. Vuelve cuando estés listo.", "Continuar", "Ⅱ");
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    } else if (event.code === "Escape" && state === "exit-feedback") {
      cancelExitFeedback();
    } else if (event.code === "Escape" && state === "paused") {
      resume();
    }
  });

  document.addEventListener("pointerdown", () => audio.unlock(), { passive: true });

  document.addEventListener("pointerlockchange", () => {
    crosshair.classList.toggle("locked", document.pointerLockElement === canvas);
  });

  startButton.addEventListener("click", () => {
    if (state === "paused") resume();
    else if (state === "lobby") enterSelectedMode();
    else if (state === "armory") start();
    else showLobby();
  });

  returnLobbyButton.addEventListener("click", showLobby);
  exitMatchButton.addEventListener("click", openExitFeedback);
  cancelExitButton.addEventListener("click", cancelExitFeedback);
  exitReason.addEventListener("change", updateExitFeedbackValidity);
  exitDetails.addEventListener("input", updateExitFeedbackValidity);
  exitFeedbackForm.addEventListener("submit", event => {
    event.preventDefault();
    if (!exitFeedbackForm.reportValidity()) return;
    returnToLobby();
  });

  weaponCards.forEach(card => {
    card.addEventListener("click", () => buyOrEquip(card.dataset.weapon));
  });

  weaponSlotButtons.forEach((button, index) => {
    button.addEventListener("click", () => switchWeaponSlot(index));
  });

  healButton.addEventListener("click", useMedkit);
  document.getElementById("heal-touch").addEventListener("click", useMedkit);
  interactionButton.addEventListener("click", () => { interactRequested = true; });
  document.getElementById("interact-touch").addEventListener("click", () => { interactRequested = true; });

  characterCards.forEach(card => {
    card.addEventListener("click", () => {
      characterId = card.dataset.character;
      characterCards.forEach(option => {
        const selected = option === card;
        option.classList.toggle("selected", selected);
        option.setAttribute("aria-pressed", String(selected));
      });
      audio.select();
    });
  });

  modeCards.forEach(card => {
    card.addEventListener("click", () => {
      gameMode = card.dataset.mode;
      modeCards.forEach(option => {
        const selected = option === card;
        option.classList.toggle("selected", selected);
        option.setAttribute("aria-pressed", String(selected));
      });
      populationLabel.textContent = gameMode === "teams" ? "Equipos" : "Jugadores";
      remainingLabel.textContent = gameMode === "teams" ? "4-4" : "20";
      if (gameMode !== "teams") selectedWeaponId = "sidearm";
      shopPanel.hidden = true;
      cashCard.hidden = true;
      startButton.textContent = gameMode === "teams" ? "Entrar a la armería" : "Entrar a la partida";
      audio.select();
      updateShop();
    });
  });

  showLobby();
  requestAnimationFrame(frame);
})();
