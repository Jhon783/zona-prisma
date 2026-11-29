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
  const medkitCards = [...document.querySelectorAll(".medkit-card[data-medkit]")];
  const smallMedkitCount = document.getElementById("small-medkit-count");
  const largeMedkitCount = document.getElementById("large-medkit-count");
  const armoryCountdownLabel = document.getElementById("armory-countdown");
  const armoryCountdownValue = document.getElementById("armory-countdown-value");
  const armorCards = [...document.querySelectorAll(".armor-card[data-armor]")];
  const matchResults = document.getElementById("match-results");
  const matchScore = document.getElementById("match-score");
  const matchScoreboard = document.getElementById("match-scoreboard");
  const blueScoreboardRows = document.getElementById("blue-scoreboard-rows");
  const redScoreboardRows = document.getElementById("red-scoreboard-rows");
  const resultKills = document.getElementById("result-kills");
  const resultAssists = document.getElementById("result-assists");
  const resultMoney = document.getElementById("result-money");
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
  const healTouchButton = document.getElementById("heal-touch");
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
  const weaponCards = [...document.querySelectorAll(".weapon-card[data-weapon]")];
  const characterCards = [...document.querySelectorAll(".character-card")];
  const modeCards = [...document.querySelectorAll(".mode-card")];
  const characters = {
    nico: "Nico",
    maya: "Maya"
  };
  const armorPrices = { 0: 0, 25: 100, 50: 200, 100: 350 };
  const medkitPrices = { small: 100, large: 250 };
  const playerStatsId = "player";
  let playerDisplayName = "";

  function getPlayerDisplayName() {
    return playerDisplayName || characters[characterId];
  }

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
  let cash = 100;
  let gameMode = "island";
  let roundNumber = 0;
  let teamScore = { blue: 0, red: 0 };
  let armorLoadout = 0;
  let medkitLoadout = { small: 0, large: 0 };
  let botAccounts = new Map();
  let matchStats = new Map();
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
  let matchKills = 0;
  let matchAssists = 0;
  let matchMoneyEarned = 0;
  let playerEliminated = false;
  let elapsed = 0;
  let zoneRadius = map.startZoneRadius;

  document.addEventListener("zona-prisma:profile", (event) => {
    const displayName = event.detail && event.detail.displayName;
    if (typeof displayName !== "string" || !displayName) return;
    playerDisplayName = displayName;
    const stats = matchStats.get(playerStatsId);
    if (stats) stats.name = displayName;
    if (!matchScoreboard.hidden) renderMatchScoreboard();
  });
  let zoneSoundPlayed = false;
  let tracers = [];
  let hitMarkerTime = 0;
  let alertClock = 0;
  let lastTime = 0;
  let armoryCountdownInterval = null;

  function stopArmoryCountdown() {
    if (armoryCountdownInterval === null) return;
    window.clearInterval(armoryCountdownInterval);
    armoryCountdownInterval = null;
  }

  function startArmoryCountdown() {
    stopArmoryCountdown();
    let secondsRemaining = 15;
    armoryCountdownValue.textContent = String(secondsRemaining);
    armoryCountdownInterval = window.setInterval(() => {
      if (state !== "armory") {
        stopArmoryCountdown();
        return;
      }
      secondsRemaining--;
      if (secondsRemaining <= 0) {
        armoryCountdownLabel.textContent = "Desplegando...";
        start();
        return;
      }
      armoryCountdownValue.textContent = String(secondsRemaining);
    }, 1000);
  }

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
    player.armor = gameMode === "teams" ? armorLoadout : 0;
    if (gameMode === "teams") {
      player.smallMedkits = medkitLoadout.small;
      player.largeMedkits = medkitLoadout.large;
      player.medkits = player.smallMedkits + player.largeMedkits;
    }
    bots = level.makeBots(gameMode);
    restoreBotLoadouts();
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
    playerEliminated = false;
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

  function restoreBotLoadouts() {
    if (!map.teamMode) return;
    for (const bot of bots) {
      const account = botAccounts.get(bot.name);
      if (!account) continue;
      bot.cash = account.cash;
      bot.weaponId = account.weaponId;
      bot.armor = account.armor;
    }
  }

  function purchaseBotGearForRound() {
    for (const bot of bots) {
      let account = botAccounts.get(bot.name);
      if (!account) {
        account = { cash: 100, weaponId: "sidearm", armor: 0 };
      } else {
        account.cash += 200;
      }

      const weaponOrder = ["sidearm", "carbine", "rapid", "lance"];
      const currentWeaponIndex = weaponOrder.indexOf(account.weaponId);
      const nextWeapon = weapons[weaponOrder[currentWeaponIndex + 1]];
      if (nextWeapon) {
        const price = nextWeapon.cost - weapons[account.weaponId].cost;
        if (account.cash >= price) {
          account.cash -= price;
          account.weaponId = nextWeapon.id;
        }
      }

      const armorTiers = [25, 50, 100];
      const currentArmorIndex = armorTiers.indexOf(account.armor);
      const nextArmor = armorTiers[currentArmorIndex + 1];
      if (nextArmor) {
        const price = armorPrices[nextArmor] - (armorPrices[account.armor] || 0);
        if (account.cash >= price) {
          account.cash -= price;
          account.armor = nextArmor;
        }
      }

      botAccounts.set(bot.name, account);
      bot.cash = account.cash;
      bot.weaponId = account.weaponId;
      bot.armor = account.armor;
      bot.roundKills = 0;
    }
  }

  function bankBotAccounts() {
    for (const bot of bots) {
      const account = botAccounts.get(bot.name);
      if (!account) continue;
      account.cash = bot.cash || 0;
      account.weaponId = bot.weaponId || "sidearm";
      account.armor = bot.armor || 0;
    }
  }

  function initializeMatchStats() {
    matchStats = new Map();
    if (gameMode !== "teams") return;
    const roster = [
      { id: playerStatsId, name: getPlayerDisplayName(), team: "blue" },
      ...level.makeBots(gameMode).map(bot => ({ id: bot.name, name: bot.name, team: bot.team }))
    ];
    for (const participant of roster) {
      matchStats.set(participant.id, {
        ...participant,
        kills: 0,
        assists: 0,
        deaths: 0,
        weaponsUsed: new Set()
      });
    }
  }

  function getMatchStats(id) {
    let stats = matchStats.get(id);
    if (stats) return stats;
    const bot = bots.find(candidate => candidate.name === id);
    stats = {
      id,
      name: id === playerStatsId ? getPlayerDisplayName() : id,
      team: id === playerStatsId ? "blue" : bot ? bot.team : "red",
      kills: 0,
      assists: 0,
      deaths: 0,
      weaponsUsed: new Set()
    };
    matchStats.set(id, stats);
    return stats;
  }

  function recordDamageContribution(victim, attackerId, damage) {
    if (!map.teamMode || damage <= 0) return;
    if (!victim.damageContributions) victim.damageContributions = new Map();
    const total = victim.damageContributions.get(attackerId) || 0;
    victim.damageContributions.set(attackerId, total + damage);
  }

  function recordWeaponUsed(participantId, weaponId) {
    if (!map.teamMode || !weapons[weaponId]) return;
    getMatchStats(participantId).weaponsUsed.add(weapons[weaponId].name);
  }

  function recordBotElimination(victim, killerId) {
    if (!map.teamMode) return;
    getMatchStats(victim.name).deaths++;
    if (killerId) getMatchStats(killerId).kills++;
    if (killerId === playerStatsId) matchKills++;
    const contributions = victim.damageContributions || new Map();
    for (const [attackerId, damage] of contributions) {
      if (damage <= 0 || attackerId === killerId) continue;
      getMatchStats(attackerId).assists++;
      if (attackerId === playerStatsId) matchAssists++;
    }
  }

  function recordPlayerElimination() {
    if (!map.teamMode) return;
    const killerId = player.lastDamagedBy || null;
    getMatchStats(playerStatsId).deaths++;
    if (killerId) getMatchStats(killerId).kills++;
    const contributions = player.damageContributions || new Map();
    for (const [attackerId, damage] of contributions) {
      if (damage > 0 && attackerId !== killerId) getMatchStats(attackerId).assists++;
    }
  }

  function renderScoreboardRows(team, container) {
    container.replaceChildren();
    const participants = [...matchStats.values()].filter(stats => stats.team === team);
    for (const stats of participants) {
      const row = document.createElement("tr");
      const values = [
        stats.id === playerStatsId ? `${stats.name} (tú)` : stats.name,
        String(stats.kills),
        String(stats.assists),
        String(stats.deaths),
        [...stats.weaponsUsed].join(", ") || "—"
      ];
      values.forEach((value, index) => {
        const cell = document.createElement("td");
        cell.textContent = value;
        if (index === values.length - 1) cell.className = "scoreboard-weapons";
        row.append(cell);
      });
      container.append(row);
    }
  }

  function renderMatchScoreboard() {
    renderScoreboardRows("blue", blueScoreboardRows);
    renderScoreboardRows("red", redScoreboardRows);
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
      const allies = bots.filter(bot => bot.alive && bot.team === "blue").length + Number(player.health > 0);
      const enemies = bots.filter(bot => bot.alive && bot.team === "red").length;
      populationLabel.textContent = "Equipos";
      remainingLabel.textContent = `${allies}-${enemies}`;
      if (state === "playing") {
        modeBadge.textContent = `${getPlayerDisplayName()} · Ronda ${roundNumber} · ${teamScore.blue}-${teamScore.red}`;
      }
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
    medkitsLabel.textContent = `${player.medkits}/3`;
    healButton.disabled = player.medkits <= 0 || player.health <= 0 || player.health >= 100;
    healTouchButton.disabled = healButton.disabled;
    healButton.title = `Pequeños: ${player.smallMedkits} · Grandes: ${player.largeMedkits}`;
    healButton.setAttribute("aria-label", `Usar botiquín. ${player.smallMedkits} pequeños y ${player.largeMedkits} grandes.`);
    healTouchButton.title = healButton.title;
    healTouchButton.setAttribute("aria-label", healButton.getAttribute("aria-label"));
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
    for (const card of armorCards) {
      const tier = Number(card.dataset.armor);
      const currentPrice = armorPrices[armorLoadout] || 0;
      const price = armorPrices[tier] - currentPrice;
      card.classList.toggle("selected", tier === armorLoadout);
      card.disabled = gameMode !== "teams" || state !== "armory" || tier <= armorLoadout || cash < price;
      card.querySelector("span").textContent = tier === armorLoadout
        ? "EQUIPADO"
        : tier < armorLoadout ? "SUPERADO" : `$${price}`;
    }
    for (const card of medkitCards) {
      const kind = card.dataset.medkit;
      const count = kind === "small" ? player.smallMedkits : player.largeMedkits;
      card.disabled = gameMode !== "teams" || state !== "armory"
        || player.medkits >= 3 || cash < medkitPrices[kind];
      card.setAttribute(
        "aria-label",
        `Botiquín ${kind === "small" ? "pequeño" : "grande"}, cura ${kind === "small" ? 30 : 90}, cuesta $${medkitPrices[kind]}. En mochila: ${count}.`
      );
    }
    smallMedkitCount.textContent = `x${player.smallMedkits}`;
    largeMedkitCount.textContent = `x${player.largeMedkits}`;
  }

  function showLobby() {
    stopArmoryCountdown();
    state = "lobby";
    medkitLoadout = { small: 0, large: 0 };
    reset();
    matchResults.hidden = true;
    matchScore.hidden = true;
    matchScoreboard.hidden = true;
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
    startButton.hidden = false;
    overlay.hidden = false;
    modeBadge.hidden = true;
    setCombatWidgets(false);
    updateShop();
  }

  function showArmory(message = "") {
    stopArmoryCountdown();
    state = "armory";
    input.clearPendingActions();
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    reset();
    purchaseBotGearForRound();
    matchResults.hidden = true;
    matchScore.hidden = true;
    matchScoreboard.hidden = true;
    title.textContent = roundNumber > 1 ? `Armería · ronda ${roundNumber}` : "Armería de escuadrón";
    copy.textContent = message || (roundNumber > 1
      ? `Marcador ${teamScore.blue}-${teamScore.red}. Compra tu equipo para la siguiente ronda.`
      : "Elige tu arma y blindaje inicial para el duelo 4 vs 4.");
    icon.textContent = "◇";
    startButton.textContent = roundNumber > 1 ? `Comenzar ronda ${roundNumber}` : "Desplegar";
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
    shopFeedback.textContent = "Elige arma y blindaje antes de desplegarte.";
    setCombatWidgets(false);
    updateShop();
    startArmoryCountdown();
    audio.select();
  }

  function showMatchResults(won, message) {
    stopArmoryCountdown();
    state = "results";
    input.clearPendingActions();
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    title.textContent = won ? "¡Partida ganada!" : "Partida terminada";
    copy.textContent = message;
    icon.textContent = won ? "✦" : "◇";
    matchResults.hidden = false;
    matchScore.hidden = !map.teamMode;
    matchScoreboard.hidden = !map.teamMode;
    if (map.teamMode) {
      matchScore.textContent = `Rondas ganadas · Tu equipo ${teamScore.blue} - Rival ${teamScore.red}`;
      renderMatchScoreboard();
    }
    resultKills.textContent = String(matchKills);
    resultAssists.textContent = String(matchAssists);
    resultMoney.textContent = `$${matchMoneyEarned}`;
    startButton.hidden = true;
    returnLobbyButton.hidden = false;
    returnLobbyButton.textContent = "Volver al lobby";
    dialogHint.hidden = true;
    pauseActions.hidden = true;
    exitFeedbackForm.hidden = true;
    characterSection.hidden = true;
    modeSection.hidden = true;
    shopPanel.hidden = true;
    overlay.hidden = false;
    modeBadge.hidden = true;
    setCombatWidgets(false);
    returnLobbyButton.focus();
    updateHud();
  }

  function finishTeamRound() {
    const blueAlive = bots.filter(bot => bot.alive && bot.team === "blue").length + Number(player.health > 0);
    const redAlive = bots.filter(bot => bot.alive && bot.team === "red").length;
    if (blueAlive > 0 && redAlive > 0) return false;

    bankBotAccounts();
    const completedRound = roundNumber;
    if (blueAlive > 0) teamScore.blue++;
    else if (redAlive > 0) teamScore.red++;

    if (teamScore.blue >= 4 || teamScore.red >= 4) {
      const won = teamScore.blue >= 4;
      showMatchResults(
        won,
        `Marcador final: ${teamScore.blue} - ${teamScore.red}. Primer equipo en ganar cuatro rondas.`
      );
      return true;
    }

    const result = blueAlive === 0 && redAlive === 0
      ? `La ronda ${completedRound} terminó empatada.`
      : `Ronda ${completedRound} ${blueAlive > 0 ? "ganada" : "perdida"}.`;
    roundNumber++;
    armorLoadout = 0;
    medkitLoadout = { small: 0, large: 0 };
    showArmory(`${result} Marcador ${teamScore.blue}-${teamScore.red}. Prepara la siguiente ronda.`);
    return true;
  }

  function eliminateBot(victim, killer) {
    recordBotElimination(victim, killer ? killer.name : null);
    victim.alive = false;
    if (killer) {
      addKillFeed(`${killer.name}  ›  ${victim.name}`);
      if (map.teamMode) {
        killer.roundKills = (killer.roundKills || 0) + 1;
        killer.cash = (killer.cash || 0) + 100;
      }
    }
  }

  function enterSelectedMode() {
    audio.unlock();
    matchKills = 0;
    matchAssists = 0;
    matchMoneyEarned = 0;
    teamScore = { blue: 0, red: 0 };
    roundNumber = gameMode === "teams" ? 1 : 0;
    armorLoadout = 0;
    medkitLoadout = { small: 0, large: 0 };
    botAccounts = new Map();
    initializeMatchStats();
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
    matchResults.hidden = true;
    matchScore.hidden = true;
    returnLobbyButton.hidden = true;
    overlay.hidden = false;
    modeBadge.hidden = false;
    setCombatWidgets(false);
  }

  function start() {
    stopArmoryCountdown();
    audio.unlock();
    reset();
    input.clearPendingActions();
    state = "playing";
    overlay.hidden = true;
    pauseActions.hidden = true;
    exitFeedbackForm.hidden = true;
    matchResults.hidden = true;
    returnLobbyButton.hidden = true;
    shopPanel.hidden = true;
    modeBadge.textContent = `${getPlayerDisplayName()} · ${map.name}`;
    modeBadge.hidden = false;
    setCombatWidgets(true);
    updateHud();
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
    if (gameMode !== "teams" || state !== "armory") return;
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

  function buyArmor(tier) {
    if (gameMode !== "teams" || state !== "armory" || !Object.prototype.hasOwnProperty.call(armorPrices, tier)) return;
    if (tier <= armorLoadout) return;
    const price = armorPrices[tier] - (armorPrices[armorLoadout] || 0);
    if (cash < price) {
      shopFeedback.textContent = `Te faltan $${price - cash} para mejorar a ${tier} de blindaje.`;
      return;
    }
    cash -= price;
    armorLoadout = tier;
    player.armor = tier;
    shopFeedback.textContent = `Blindaje mejorado a ${tier}.`;
    audio.purchase();
    updateShop();
    updateHud();
  }

  function buyMedkit(kind) {
    if (gameMode !== "teams" || state !== "armory"
      || !Object.prototype.hasOwnProperty.call(medkitPrices, kind)) return;
    if (player.medkits >= 3) {
      shopFeedback.textContent = "Ya llevas el máximo de tres botiquines.";
      return;
    }
    const price = medkitPrices[kind];
    if (cash < price) {
      shopFeedback.textContent = `Te faltan $${price - cash} para comprar el botiquín ${kind === "small" ? "pequeño" : "grande"}.`;
      return;
    }
    cash -= price;
    if (kind === "small") {
      player.smallMedkits++;
      medkitLoadout.small++;
    } else {
      player.largeMedkits++;
      medkitLoadout.large++;
    }
    player.medkits = player.smallMedkits + player.largeMedkits;
    shopFeedback.textContent = `Botiquín ${kind === "small" ? "pequeño" : "grande"} comprado.`;
    audio.purchase();
    updateShop();
    updateHud();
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
    if (player.medkits <= 0 || player.health <= 0 || player.health >= 100) return;
    const missingHealth = 100 - player.health;
    let kind;
    if (player.smallMedkits > 0 && missingHealth <= 30) kind = "small";
    else if (player.largeMedkits > 0) kind = "large";
    else if (player.smallMedkits > 0) kind = "small";
    else return;

    const amount = kind === "small" ? 30 : 90;
    if (kind === "small") player.smallMedkits--;
    else player.largeMedkits--;
    player.medkits--;
    const restored = Math.min(missingHealth, amount);
    player.health = Math.min(100, player.health + amount);
    audio.heal();
    showAlert(`Botiquín ${kind === "small" ? "pequeño" : "grande"} aplicado · +${restored} salud`);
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
    recordWeaponUsed(playerStatsId, player.weapon.id);

    const direction = directionFromAim();
    const origin = { x: player.x, y: player.eyeY, z: player.z };
    let hit = null;
    let hitIsHeadshot = false;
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
      const headDy = 1.57 - origin.y;
      const headAlong = dx * direction.x + headDy * direction.y + dz * direction.z;
      const headDistanceSquared = dx * dx + headDy * headDy + dz * dz;
      const headMissSquared = headDistanceSquared - headAlong * headAlong;
      closestDistance = alongRay;
      hit = bot;
      hitIsHeadshot = headAlong > 0 && headMissSquared <= .24 * .24;
    }

    if (hit) {
      const damage = player.weapon.damage * (hitIsHeadshot ? 2 : 1);
      const absorbed = Math.min(hit.armor || 0, damage * .65);
      hit.armor = Math.max(0, (hit.armor || 0) - absorbed);
      hit.health = Math.max(0, hit.health - (damage - absorbed));
      recordDamageContribution(hit, playerStatsId, damage);
      hitMarkerTime = .16;
      crosshair.classList.add("hit");
      crosshair.classList.toggle("headshot", hitIsHeadshot);
      audio.hit(hitIsHeadshot);
      if (hitIsHeadshot) {
        showAlert("¡Tiro a la cabeza! · daño doble");
        alertClock = 1.2;
      }
      if (hit.health <= 0) {
        recordBotElimination(hit, playerStatsId);
        hit.alive = false;
        kills++;
        if (!map.teamMode) matchKills++;
        const reward = map.teamMode ? 100 : 0;
        cash += reward;
        matchMoneyEarned += reward;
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
    if (player.health > 0 && (!map.teamMode || bot.team === "red")) {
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
      const botWeapon = weapons[bot.weaponId] || weapons.sidearm;
      const weaponRank = Math.max(0, ["sidearm", "carbine", "rapid", "lance"].indexOf(bot.weaponId));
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
        recordWeaponUsed(bot.name, botWeapon.id);
        tracers.push({
          x: origin.x, y: origin.y, z: origin.z,
          direction, distance: shotDistance,
          life: .16, enemy: true
        });
        if (Math.random() < .14 + weaponRank * .02) {
          const damage = Math.max(4, botWeapon.damage * .18 + Math.random() * 2);
          if (target.isPlayer) {
            const absorbed = Math.min(player.armor, damage * .65);
            player.armor -= absorbed;
            player.health = Math.max(0, player.health - (damage - absorbed));
            recordDamageContribution(player, bot.name, damage);
            player.lastDamagedBy = bot.name;
            audio.damage();
            if (player.health <= 0 && map.teamMode) {
              bot.roundKills = (bot.roundKills || 0) + 1;
              bot.cash = (bot.cash || 0) + 100;
            }
          } else {
            const absorbed = Math.min(target.target.armor || 0, damage * .65);
            target.target.armor = Math.max(0, (target.target.armor || 0) - absorbed);
            target.target.health -= damage - absorbed;
            recordDamageContribution(target.target, bot.name, damage);
            if (target.target.health <= 0) {
              eliminateBot(target.target, bot);
            }
          }
        }
      }
      bot.fireCooldown = Math.max(1.35, 2.5 - weaponRank * .28) + Math.random() * .9;
    }

    const botZoneDistance = Math.hypot(bot.x - map.zoneCenterX, bot.z - map.zoneCenterZ);
    if (botZoneDistance > zoneRadius) {
      bot.health -= 5 * dt;
      if (bot.health <= 0) eliminateBot(bot, null);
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
        const amount = Math.min(item.amount || 1, 3 - player.medkits);
        player.smallMedkits += amount;
        player.medkits += amount;
        showAlert("Botiquín pequeño recogido · pulsa Q para usarlo");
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
    if (player.health > 0) {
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
    }

    for (const bot of bots) {
      if (bot.alive) updateBot(bot, dt);
    }

    if (!map.teamMode && player.health <= 0) {
      showMatchResults(false, "Has sido eliminado en la Isla abierta.");
      return;
    }

    const distanceFromZone = Math.hypot(player.x - map.zoneCenterX, player.z - map.zoneCenterZ);
    if (player.health > 0 && distanceFromZone > zoneRadius) {
      player.health = Math.max(0, player.health - 8 * dt);
    }

    if (map.teamMode) {
      if (player.health <= 0 && !playerEliminated) {
        playerEliminated = true;
        recordPlayerElimination();
        input.clearPendingActions();
        showAlert("Eliminado · tu escuadrón sigue luchando");
        alertClock = 2;
      }
      if (finishTeamRound()) return;
    } else {
      if (player.health <= 0) {
        showMatchResults(false, "Has sido eliminado en la Isla abierta.");
        return;
      }
      const enemiesAlive = bots.filter(bot => bot.alive).length;
      if (enemiesAlive === 0) {
        showMatchResults(true, `Has sobrevivido en la isla con ${Math.ceil(player.health)} de energía restante.`);
        return;
      }
    }

    alertClock = Math.max(0, alertClock - dt);
    if (alertClock === 0) {
      if (distanceFromZone > zoneRadius) showAlert("Fuera de la zona segura · vuelve al círculo");
      else if (elapsed >= map.zoneShrinkDelay && elapsed < map.zoneShrinkDelay + 10) showAlert("¡La zona empieza a cerrarse!");
      else showAlert("");
    }

    hitMarkerTime = Math.max(0, hitMarkerTime - dt);
    if (hitMarkerTime === 0) {
      crosshair.classList.remove("hit");
      crosshair.classList.remove("headshot");
    }
    tracers = tracers.filter(tracer => {
      tracer.life -= dt;
      return tracer.life > 0;
    });
    updateHud();
  }

  function render() {
    const inLobby = state === "lobby";
    gameFrame.classList.toggle("is-lobby", inLobby);
    gameFrame.classList.toggle("has-menu-overlay", !inLobby && !overlay.hidden);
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
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || target.matches("input, textarea, select"))) return;
    if (event.code === "Enter" && state === "lobby") enterSelectedMode();
    else if (event.code === "Enter" && state === "armory") start();
    else if (event.code === "Enter" && state === "results") showLobby();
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

  armorCards.forEach(card => {
    card.addEventListener("click", () => buyArmor(Number(card.dataset.armor)));
  });

  medkitCards.forEach(card => {
    card.addEventListener("click", () => buyMedkit(card.dataset.medkit));
  });

  weaponSlotButtons.forEach((button, index) => {
    button.addEventListener("click", () => switchWeaponSlot(index));
  });

  healButton.addEventListener("click", useMedkit);
  healTouchButton.addEventListener("click", useMedkit);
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
