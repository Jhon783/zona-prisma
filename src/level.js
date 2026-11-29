(() => {
  const teamObstacles = [
    { x: -9, z: -5, w: 4, d: 1.8, h: 1.6, color: [.29, .43, .43] },
    { x: -3, z: -8, w: 2, d: 4, h: 2.4, color: [.34, .4, .46] },
    { x: 4, z: -7, w: 4.5, d: 2, h: 1.3, color: [.31, .46, .43] },
    { x: 10, z: -2, w: 2, d: 4, h: 2, color: [.36, .41, .47] },
    { x: -11, z: 3, w: 2, d: 4.2, h: 2, color: [.33, .45, .42] },
    { x: -4, z: 6, w: 4.2, d: 2, h: 1.5, color: [.37, .43, .47] },
    { x: 4, z: 5, w: 3.2, d: 2, h: 1.8, color: [.29, .44, .45] },
    { x: 10, z: 10, w: 4, d: 2, h: 1.4, color: [.34, .42, .48] },
    { x: -1, z: 0, w: 2.4, d: 2.4, h: 2.5, color: [.25, .48, .47] },
    { x: -15, z: -8, w: 2, d: 5, h: 1.2, color: [.38, .43, .43] },
    { x: 15, z: 2, w: 2, d: 5, h: 1.5, color: [.31, .47, .45] },
    { x: -8, z: 14, w: 5, d: 1.8, h: 1.2, color: [.35, .43, .5] }
  ];

  const cityBuildings = [
    { x: -25, z: -25, w: 6, d: 6, h: 4, color: [.42, .48, .49] },
    { x: -14, z: -27, w: 6, d: 6, h: 5.5, color: [.48, .43, .4] },
    { x: -6, z: -23, w: 6, d: 7, h: 3.8, color: [.38, .48, .48] },
    { x: -25, z: -11, w: 6, d: 6, h: 4.5, color: [.48, .47, .4] },
    { x: -13, z: -11, w: 6, d: 7, h: 4, color: [.39, .47, .49] }
  ];
  const cars = [
    { x: 6, z: -7, angle: .3, color: [.78, .3, .23] },
    { x: 22, z: 18, angle: -.6, color: [.19, .39, .54] }
  ];
  const motorcycles = [
    { x: 13, z: -2, angle: .5, color: [.91, .66, .22] },
    { x: 25, z: -7, angle: -1, color: [.25, .68, .58] }
  ];
  const trees = [
    { x: -31, z: 2 }, { x: -27, z: 14 }, { x: -20, z: 26 },
    { x: -5, z: 30 }, { x: 9, z: 28 }, { x: 28, z: 26 },
    { x: 31, z: 2 }, { x: 29, z: -16 }, { x: 18, z: -30 },
    { x: 5, z: -30 }, { x: -19, z: 1 }, { x: -30, z: -2 }
  ];
  const desert = [
    { x: 16, z: -22 }, { x: 24, z: -17 }, { x: 30, z: -9 },
    { x: 16, z: 1 }, { x: 29, z: 8 }, { x: 16, z: 24 }
  ];
  const openLoot = [
    { x: -18, z: 17, weaponId: "carbine" },
    { x: 3, z: 20, weaponId: "rapid" },
    { x: 17, z: -1, weaponId: "lance" },
    { x: 1, z: -16, weaponId: "carbine" },
    { x: -25, z: -2, weaponId: "rapid" },
    { x: -9, z: 0, type: "armor", amount: 50 },
    { x: 11, z: -22, type: "medkit", amount: 1 }
  ];
  const teamLoot = [
    { x: 0, z: -2, weaponId: "carbine" },
    { x: -16, z: 16, weaponId: "rapid" },
    { x: 16, z: -15, weaponId: "lance" },
    { x: 0, z: 5, type: "armor", amount: 50 },
    { x: -16, z: 0, type: "medkit", amount: 1 }
  ];
  const openBotSpawns = [
    { x: -26, z: 8 }, { x: -28, z: -7 }, { x: -24, z: -26 },
    { x: -14, z: -31 }, { x: 0, z: -31 }, { x: 15, z: -29 },
    { x: 28, z: -20 }, { x: 30, z: -4 }, { x: 29, z: 14 },
    { x: 18, z: 29 }, { x: 3, z: 30 }, { x: -13, z: 29 },
    { x: -17, z: 11 }, { x: -2, z: 20 }, { x: 12, z: 19 },
    { x: 25, z: 8 }, { x: 21, z: -9 }, { x: 1, z: -18 },
    { x: -14, z: -7 }
  ];
  const teamBotSpawns = [
    { x: -4, z: 15, team: "blue" }, { x: 4, z: 17, team: "blue" },
    { x: 0, z: 11, team: "blue" },
    { x: -15, z: -12, team: "red" }, { x: 14, z: -12, team: "red" },
    { x: -16, z: 11, team: "red" }, { x: 16, z: 14, team: "red" }
  ];

  const maps = {
    island: {
      name: "Isla abierta · 20 jugadores",
      bounds: 35,
      zoneCenterX: 0,
      zoneCenterZ: 0,
      startZoneRadius: 27,
      minZoneRadius: 7,
      zoneShrinkDelay: 15,
      zoneDuration: 180,
      teamMode: false,
      teamObstacles: [],
      buildings: cityBuildings,
      terrain: [
        { x: -16, z: -19, w: 34, d: 20, color: [.34, .39, .39] },
        { x: 23, z: 3, w: 24, d: 40, color: [.61, .49, .31] }
      ],
      roads: [
        { x: -16, z: -19, w: 33, d: 3 },
        { x: -16, z: -19, w: 3, d: 21 },
        { x: -12, z: -18, w: 3, d: 20 },
        { x: -18, z: -9, w: 24, d: 3 }
      ],
      cars,
      motorcycles,
      trees,
      desert,
      loot: openLoot,
      botSpawns: openBotSpawns
    },
    teams: {
      name: "Duelo por equipos · 4 vs 4",
      bounds: 22,
      zoneCenterX: 0,
      zoneCenterZ: 0,
      startZoneRadius: 21,
      minZoneRadius: 8,
      zoneShrinkDelay: 90,
      zoneDuration: 180,
      teamMode: true,
      teamObstacles,
      buildings: [],
      terrain: [],
      roads: [],
      cars: [{ x: -16, z: -14, angle: .3, color: [.78, .3, .23] }],
      motorcycles: [{ x: 16, z: -14, angle: -.5, color: [.25, .68, .58] }],
      trees: [{ x: -18, z: 18 }, { x: 18, z: 18 }, { x: -18, z: -18 }, { x: 18, z: -18 }],
      desert: [],
      loot: teamLoot,
      botSpawns: teamBotSpawns
    }
  };

  const botColors = [
    [.85, .3, .38], [.92, .57, .25], [.65, .35, .83], [.28, .63, .92],
    [.85, .37, .7], [.67, .75, .3], [.27, .73, .67], [.91, .46, .28],
    [.55, .4, .88], [.3, .72, .45], [.9, .4, .3], [.28, .58, .78],
    [.78, .55, .26], [.62, .35, .48], [.35, .67, .63], [.83, .4, .28],
    [.47, .62, .88], [.74, .44, .68], [.39, .7, .39]
  ];

  function makeBots(mode) {
    const map = maps[mode];
    return map.botSpawns.map((spawn, index) => ({
      ...spawn,
      name: `Rival ${String(index + 1).padStart(2, "0")}`,
      health: 100,
      alive: true,
      speed: 1.15 + (index % 3) * .18,
      fireCooldown: 2.5 + (index % 5) * .35,
      strafeDirection: index % 2 === 0 ? 1 : -1,
      color: spawn.team === "blue" ? [.22, .58, .88] : spawn.team === "red" ? [.88, .3, .35] : botColors[index]
    }));
  }

  window.GameLevel = { maps, makeBots };
})();
