// Offline copy of 02_inputs/cases.json. No fetch, even when opened from file://.
window.LAB_CASES = [
  {
    "id": "exchange",
    "title": "弹性正碰",
    "e": 1,
    "mu": 0,
    "a": {
      "m": 2,
      "r": 0.5,
      "x": -1.5,
      "y": 0,
      "vx": 2,
      "vy": 0,
      "w": 0
    },
    "b": {
      "m": 2,
      "r": 0.5,
      "x": 1.5,
      "y": 0,
      "vx": 0,
      "vy": 0,
      "w": 0
    },
    "duration": 2
  },
  {
    "id": "inelastic",
    "title": "非弹性正碰",
    "e": 0.5,
    "mu": 0,
    "a": {
      "m": 2,
      "r": 0.5,
      "x": -2,
      "y": 0,
      "vx": 3,
      "vy": 0,
      "w": 0
    },
    "b": {
      "m": 1,
      "r": 0.5,
      "x": 2,
      "y": 0,
      "vx": 0,
      "vy": 0,
      "w": 0
    },
    "duration": 2
  },
  {
    "id": "slide",
    "title": "偏心滑动",
    "e": 1,
    "mu": 0.08,
    "a": {
      "m": 2,
      "r": 0.5,
      "x": -3,
      "y": 0,
      "vx": 2,
      "vy": 0,
      "w": 0
    },
    "b": {
      "m": 2,
      "r": 0.5,
      "x": -0.2,
      "y": 0.6,
      "vx": 0,
      "vy": 0,
      "w": 0
    },
    "duration": 2
  },
  {
    "id": "stick",
    "title": "消除滑移",
    "e": 1,
    "mu": 0.2,
    "a": {
      "m": 2,
      "r": 0.5,
      "x": -3,
      "y": 0,
      "vx": 2,
      "vy": 0,
      "w": 0
    },
    "b": {
      "m": 2,
      "r": 0.5,
      "x": -0.2,
      "y": 0.6,
      "vx": 0,
      "vy": 0,
      "w": 0
    },
    "duration": 2
  },
  {
    "id": "sweep",
    "title": "高速穿透",
    "e": 1,
    "mu": 0,
    "a": {
      "m": 1,
      "r": 0.05,
      "x": -2,
      "y": 0,
      "vx": 300,
      "vy": 0,
      "w": 0
    },
    "b": {
      "m": 1,
      "r": 0.05,
      "x": 0,
      "y": 0,
      "vx": 0,
      "vy": 0,
      "w": 0
    },
    "duration": 0.016666666666666666
  }
];
