// Ice-Blue Curling Hall — tiny deterministic stone physics.
// Coordinates are canvas pixels. The house sits near the top of the sheet;
// stones are delivered upward from the hack near the bottom.
(function () {
  "use strict";

  var SHEET = {
    width: 560,
    height: 820,
    centreX: 280,
    houseY: 150,
    houseRadius: 112,
    buttonRadius: 18,
    stoneRadius: 21,
    hackY: 742,
    hogY: 300,
    backY: 28,
    sideMargin: 42
  };

  function clamp(value, low, high) {
    return Math.max(low, Math.min(high, value));
  }

  function distance(a, b) {
    var dx = a.x - b.x;
    var dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function makeStone(team, x, y) {
    return {
      team: team,
      x: x,
      y: y,
      vx: 0,
      vy: 0,
      spin: 0,
      moving: false,
      touched: false,
      delivered: false,
      trail: []
    };
  }

  function speedOf(stone) {
    return Math.sqrt(stone.vx * stone.vx + stone.vy * stone.vy);
  }

  // Advance every stone by dt seconds. Sweeping only helps the stone that
  // was just delivered, which keeps the brush decision readable.
  function step(stones, activeStone, sweeping, dt) {
    var anyMoving = false;
    var i;
    var stone;
    var speed;
    var friction;
    var nextSpeed;
    var scale;

    for (i = 0; i < stones.length; i += 1) {
      stone = stones[i];
      speed = speedOf(stone);
      if (speed <= 0) continue;
      anyMoving = true;
      stone.moving = true;

      // Curl grows as the stone slows, like a real turning handle.
      // About two degrees per second at most: a gentle, readable bend.
      if (stone.spin !== 0) {
        var curl = stone.spin * 0.038 * dt * clamp(1.15 - speed / 650, 0.25, 1);
        var cos = Math.cos(curl);
        var sin = Math.sin(curl);
        var turnedX = stone.vx * cos - stone.vy * sin;
        stone.vy = stone.vx * sin + stone.vy * cos;
        stone.vx = turnedX;
      }

      // Tuned so a 62% draw (speed ~585 px/s) stops near the button,
      // 592 px from the hack; sweeping stretches the same shot further.
      friction = stone === activeStone && sweeping ? 248 : 288;
      nextSpeed = Math.max(0, speed - friction * dt);
      if (nextSpeed === 0) {
        stone.vx = 0;
        stone.vy = 0;
        stone.moving = false;
      } else {
        scale = nextSpeed / speed;
        stone.vx *= scale;
        stone.vy *= scale;
        stone.x += stone.vx * dt;
        stone.y += stone.vy * dt;
      }

      if (stone === activeStone && speed > 55) {
        stone.trail.push({ x: stone.x, y: stone.y, life: 1 });
        if (stone.trail.length > 90) stone.trail.shift();
      }
    }

    resolveCollisions(stones);
    fadeTrails(stones, dt);
    return anyMoving || stones.some(function (s) { return speedOf(s) > 0; });
  }

  function resolveCollisions(stones) {
    var i;
    var j;
    for (i = 0; i < stones.length; i += 1) {
      for (j = i + 1; j < stones.length; j += 1) {
        collide(stones[i], stones[j]);
      }
    }
  }

  function collide(a, b) {
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var minimum = SHEET.stoneRadius * 2;
    if (dist === 0 || dist >= minimum) return;

    var nx = dx / dist;
    var ny = dy / dist;
    var overlap = (minimum - dist) / 2;
    a.x -= nx * overlap;
    a.y -= ny * overlap;
    b.x += nx * overlap;
    b.y += ny * overlap;

    var relative = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (relative >= 0) return;

    // Equal masses, slightly lively ice: exchange the normal component.
    var impulse = -relative * 0.94;
    a.vx -= impulse * nx;
    a.vy -= impulse * ny;
    b.vx += impulse * nx;
    b.vy += impulse * ny;
    a.touched = true;
    b.touched = true;
    a.moving = speedOf(a) > 0;
    b.moving = speedOf(b) > 0;
  }

  function fadeTrails(stones, dt) {
    stones.forEach(function (stone) {
      stone.trail.forEach(function (point) { point.life -= dt * 0.55; });
      stone.trail = stone.trail.filter(function (point) { return point.life > 0; });
    });
  }

  // A stone leaves play beyond the back/side lines. A delivered stone that
  // never crosses the far hog line and hits nothing is also removed.
  function removeDeadStones(stones, deliveredStone) {
    return stones.filter(function (stone) {
      if (stone.x < SHEET.sideMargin || stone.x > SHEET.width - SHEET.sideMargin) return false;
      if (stone.y < SHEET.backY) return false;
      if (stone === deliveredStone && !stone.touched && stone.y > SHEET.hogY) return false;
      return true;
    });
  }

  function houseDistance(stone) {
    return distance(stone, { x: SHEET.centreX, y: SHEET.houseY });
  }

  function inHouse(stone) {
    return houseDistance(stone) <= SHEET.houseRadius + SHEET.stoneRadius;
  }

  // Standard end scoring: only the team with the closest stone scores,
  // one point for each of its stones nearer than the opponent's best.
  function scoreEnd(stones) {
    var ranked = stones.filter(inHouse).sort(function (a, b) {
      return houseDistance(a) - houseDistance(b);
    });
    if (!ranked.length) return { team: null, points: 0, ranked: ranked };
    var winner = ranked[0].team;
    var points = 0;
    for (var i = 0; i < ranked.length; i += 1) {
      if (ranked[i].team !== winner) break;
      points += 1;
    }
    return { team: winner, points: points, ranked: ranked };
  }

  window.CurlingPhysics = {
    SHEET: SHEET,
    clamp: clamp,
    makeStone: makeStone,
    speedOf: speedOf,
    step: step,
    removeDeadStones: removeDeadStones,
    houseDistance: houseDistance,
    inHouse: inHouse,
    scoreEnd: scoreEnd
  };
}());
