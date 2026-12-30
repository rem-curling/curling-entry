// Ice-Blue Curling Hall — a small, readable AI skip.
// It guards the button when ahead in the house, draws when the house is
// empty, and tries a takeout when the player owns the closest stone.
(function () {
  "use strict";

  var LEVELS = {
    easy: { angleError: 2.6, powerError: 9 },
    normal: { angleError: 1.45, powerError: 5.5 },
    hard: { angleError: 0.7, powerError: 3 }
  };

  function jitter(amount) {
    return (Math.random() * 2 - 1) * amount;
  }

  function closest(stones, team) {
    var physics = window.CurlingPhysics;
    var best = null;
    stones.forEach(function (stone) {
      if (stone.team !== team || !physics.inHouse(stone)) return;
      if (!best || physics.houseDistance(stone) < physics.houseDistance(best)) best = stone;
    });
    return best;
  }

  function chooseShot(state) {
    var physics = window.CurlingPhysics;
    var sheet = physics.SHEET;
    var level = LEVELS[state.level] || LEVELS.normal;
    var playerBest = closest(state.stones, "you");
    var aiBest = closest(state.stones, "ai");
    var targetX = sheet.centreX;
    var targetY = sheet.houseY;
    var power = 63;
    var spin = Math.random() < 0.5 ? -1 : 1;
    var plan = "AI 想把壶停在大本营中心";

    if (playerBest && (!aiBest || physics.houseDistance(playerBest) < physics.houseDistance(aiBest))) {
      targetX = playerBest.x;
      targetY = playerBest.y;
      power = 82;
      spin = 0;
      plan = "AI 瞄准你的壶，想来一次击打";
    } else if (aiBest && state.stonesLeft.ai > 1) {
      targetY = sheet.houseY + 118;
      power = 55;
      plan = "AI 在大本营前方放一颗守卫壶";
    }

    var dx = targetX - sheet.centreX;
    var dy = sheet.hackY - targetY;
    var angle = Math.atan2(dx, dy) * 180 / Math.PI;

    return {
      angle: physics.clamp(angle + jitter(level.angleError), -9, 9),
      power: physics.clamp(power + jitter(level.powerError), 35, 96),
      spin: spin,
      plan: plan
    };
  }

  window.CurlingAI = { chooseShot: chooseShot };
}());
