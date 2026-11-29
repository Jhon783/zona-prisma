(() => {
  window.GameWeapons = {
    sidearm: {
      id: "sidearm",
      name: "Pulso",
      cost: 0,
      caliber: "bajo",
      damage: 18,
      fireInterval: .2,
      magazine: 18,
      reserveStart: 72,
      color: [.22, .76, .68]
    },
    carbine: {
      id: "carbine",
      name: "Carabina",
      cost: 400,
      caliber: "medio",
      damage: 32,
      fireInterval: .13,
      magazine: 24,
      reserveStart: 96,
      color: [.34, .71, .91]
    },
    rapid: {
      id: "rapid",
      name: "Ráfaga",
      cost: 600,
      caliber: "bajo",
      damage: 14,
      fireInterval: .085,
      magazine: 32,
      reserveStart: 128,
      color: [.95, .62, .25]
    },
    lance: {
      id: "lance",
      name: "Lanza",
      cost: 700,
      caliber: "alto",
      damage: 60,
      fireInterval: .65,
      magazine: 6,
      reserveStart: 30,
      color: [.75, .48, .94]
    }
  };
})();
