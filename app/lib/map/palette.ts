const light = {
  Quiet: ["#85d6b2", "#449a83", "#65b79c"],
  Moderate: ["#ffd78c", "#df9f54", "#f0b963"],
  Busy: ["#ffada4", "#d46863", "#eb867c"],
  Closed: ["#d4d9e1", "#9eaab5", "#b8c2cb"],
};

const night = {
  Quiet: ["#35b998", "#196a62", "#268b77"],
  Moderate: ["#ecb157", "#9a613c", "#bc8346"],
  Busy: ["#eb786e", "#984750", "#c15954"],
  Closed: ["#8595ad", "#4b5c75", "#677692"],
};

// Ground and building colors stay separate so the streets remain legible in both projections.
export const palettes = {
  day: {
    land: "#eeeee9",
    park: "#c5e6bc",
    grass: "#d0ebc6",
    field: "#acdba9",
    chalk: "#f3f9ed",

    water: "#98d2f2",
    shore: "#91c9eb",

    parking: "#e2e3e1",
    rail: "#d3d4d2",
    paving: "#faf9f3",
    path: "#fffefa",
    drive: "#fcfcfb",
    curb: "#dcded9",
    street: "#fff",
    main: "#fff",

    building: ["#fdfcfa", "#abb3bd", "#cdd1d4"],
    floor: "#ffffff46",
    flat: "#d8dce0",
    edge: "#bdc4cb",
    outline: "#c5cbd2",
    highlight: "#335bf8",

    spots: light,
    leaves: ["#92c593", "#acd49c", "#86be92", "#9ece93"],
    sun: "#d5efa051",
    shade: "#42674122",
    shadow: "#46526825",

    halo: "#ffffffde",
    roadName: "#728092",
    areaName: "#627781",
  },

  night: {
    land: "#202d42",
    park: "#163738",
    grass: "#21413f",
    field: "#205046",
    chalk: "#407063",

    water: "#164e79",
    shore: "#25669a",

    parking: "#253449",
    rail: "#1a263e",
    paving: "#304355",
    path: "#384b5c",
    drive: "#34445a",
    curb: "#1a2738",
    street: "#435470",
    main: "#516381",

    building: ["#445773", "#233249", "#31425d"],
    floor: "#90b1da40",
    flat: "#374a67",
    edge: "#5a708c",
    outline: "#506484",
    highlight: "#c1d4ff",

    spots: night,
    leaves: ["#23524a", "#326458", "#24564f", "#2c5e50"],
    sun: "#72babf24",
    shade: "#0617245c",
    shadow: "#080f217a",

    halo: "#111d31e0",
    roadName: "#b6c8df",
    areaName: "#a5b9cb",
  },
};
