// Ice-Blue Curling Hall — game flow, input and the scoreboard.
// Three ends, four stones per team in each end, hammer to the team that
// did not score (a blank end keeps the hammer where it was).
(function () {
  "use strict";

  var P = window.CurlingPhysics;
  var S = P.SHEET;
  var canvas = document.getElementById("sheet");
  var ctx = canvas.getContext("2d");
  var els = {
    end: document.getElementById("endLabel"),
    hammer: document.getElementById("hammerLabel"),
    score: document.getElementById("scoreLabel"),
    stones: document.getElementById("stonesLabel"),
    turn: document.getElementById("turnLabel"),
    message: document.getElementById("message"),
    banner: document.getElementById("banner"),
    powerFill: document.getElementById("powerFill"),
    powerValue: document.getElementById("powerValue"),
    angleFill: document.getElementById("angleFill"),
    angleValue: document.getElementById("angleValue"),
    throwButton: document.getElementById("throwButton"),
    sweepButton: document.getElementById("sweepButton"),
    newGameButton: document.getElementById("newGameButton")
  };

  var state;
  var showcaseMode = false;

  function freshState() {
    return {
      end: 1,
      totalEnds: 3,
      hammer: "ai",
      turn: "you",
      phase: "aim",
      stones: [],
      stonesLeft: { you: 4, ai: 4 },
      score: { you: 0, ai: 0 },
      aim: { angle: 0, power: 62, spin: 0 },
      level: "normal",
      activeStone: null,
      sweeping: false,
      dragging: false,
      lastTime: 0,
      aiTimer: 0
    };
  }

  function other(team) { return team === "you" ? "ai" : "you"; }
  function teamName(team) { return team === "you" ? "你" : "AI"; }

  function startEnd() {
    state.stones = [];
    state.stonesLeft = { you: 4, ai: 4 };
    state.turn = other(state.hammer);
    state.phase = "aim";
    state.activeStone = null;
    state.sweeping = false;
    say(
      "第 " + state.end + " 局开始，" + teamName(state.hammer) + "后手 🔨",
      state.turn === "you" ? "拖拽冰面瞄准，松开投壶；壶滑行时按住空格扫冰。" : "AI 先投，稍等一下。"
    );
    maybeAiTurn();
    sync();
  }

  function newGame() {
    var level = state ? state.level : "normal";
    state = freshState();
    state.level = level;
    hideBanner();
    startEnd();
  }

  function say(turn, message) {
    els.turn.textContent = turn;
    if (message) els.message.textContent = message;
  }

  function showBanner(text) {
    els.banner.textContent = text;
    els.banner.hidden = false;
  }

  function hideBanner() { els.banner.hidden = true; }

  function dots(count) {
    var out = "";
    for (var i = 0; i < 4; i += 1) out += i < count ? "●" : "○";
    return out;
  }

  function sync() {
    els.end.textContent = "第 " + state.end + " / " + state.totalEnds + " 局";
    els.hammer.textContent = teamName(state.hammer) + " 后手 🔨";
    els.score.textContent = "你 " + state.score.you + " : " + state.score.ai + " AI";
    els.stones.textContent =
      "你 " + dots(state.stonesLeft.you) + "　AI " + dots(state.stonesLeft.ai);
    els.powerFill.style.width = state.aim.power + "%";
    els.powerValue.textContent = Math.round(state.aim.power) + "%";
    els.angleFill.style.left = (50 + state.aim.angle * 4.5) + "%";
    els.angleValue.textContent = state.aim.angle.toFixed(1) + "°";
    els.throwButton.disabled = !(state.phase === "aim" && state.turn === "you");
    els.sweepButton.classList.toggle("active", state.sweeping);
    document.querySelectorAll("[data-spin]").forEach(function (button) {
      button.classList.toggle("selected", Number(button.dataset.spin) === state.aim.spin);
    });
    document.querySelectorAll("[data-level]").forEach(function (button) {
      button.classList.toggle("selected", button.dataset.level === state.level);
    });
  }

  function deliver(team, shot) {
    if (state.phase !== "aim" || state.stonesLeft[team] <= 0) return;
    state.stonesLeft[team] -= 1;
    var stone = P.makeStone(team, S.centreX, S.hackY);
    var speed = 250 + shot.power * 5.4;
    var angle = shot.angle * Math.PI / 180;
    stone.vx = Math.sin(angle) * speed;
    stone.vy = -Math.cos(angle) * speed;
    stone.spin = shot.spin;
    stone.delivered = true;
    stone.moving = true;
    state.stones.push(stone);
    state.activeStone = stone;
    state.phase = "sliding";
    say(teamName(team) + "的壶滑出去啦", team === "you" ? "按住空格或扫冰按钮，让它滑得更远。" : "看看它最后停在哪里。");
    sync();
  }

  function finishShot() {
    var delivered = state.activeStone;
    state.stones = P.removeDeadStones(state.stones, delivered);
    state.activeStone = null;
    state.sweeping = false;

    if (state.stonesLeft.you === 0 && state.stonesLeft.ai === 0) {
      finishEnd();
      return;
    }
    state.turn = other(state.turn);
    state.phase = "aim";
    say(
      "轮到" + teamName(state.turn) + "投壶",
      state.turn === "you" ? "拖拽瞄准，松开投壶；也可以用方向键微调。" : "AI 正在想这一壶怎么打。"
    );
    sync();
    maybeAiTurn();
  }

  function finishEnd() {
    var result = P.scoreEnd(state.stones);
    state.phase = "end";
    if (result.team) {
      state.score[result.team] += result.points;
      state.hammer = other(result.team);
      showBanner("第 " + state.end + " 局 · " + teamName(result.team) + " 得 " + result.points + " 分");
      say("本局计分完成", teamName(result.team) + "离圆心最近的壶决定了得分，下一局" + teamName(state.hammer) + "后手 🔨");
    } else {
      showBanner("第 " + state.end + " 局 · 空局");
      say("本局没有壶留在大本营", "空局不换后手，下一局还是" + teamName(state.hammer) + "后手 🔨");
    }
    sync();

    window.setTimeout(function () {
      hideBanner();
      if (state.end >= state.totalEnds) {
        finishMatch();
      } else {
        state.end += 1;
        startEnd();
      }
    }, 2600);
  }

  function finishMatch() {
    state.phase = "over";
    var text;
    if (state.score.you > state.score.ai) text = "你赢啦 🎉 " + state.score.you + " : " + state.score.ai;
    else if (state.score.ai > state.score.you) text = "AI 赢啦 " + state.score.you + " : " + state.score.ai;
    else text = "平局 🤝 " + state.score.you + " : " + state.score.ai;
    showBanner(text);
    say("比赛结束", "点「重新开始」再来一局，或者换个难度试试。");
    sync();
  }

  function maybeAiTurn() {
    if (state.phase !== "aim" || state.turn !== "ai") return;
    state.aiTimer = window.setTimeout(function () {
      if (state.phase !== "aim" || state.turn !== "ai") return;
      var shot = window.CurlingAI.chooseShot(state);
      state.aim = { angle: shot.angle, power: shot.power, spin: shot.spin };
      say("AI 投壶", shot.plan + "。");
      sync();
      window.setTimeout(function () { deliver("ai", shot); }, 450);
    }, 750);
  }

  function frame(timestamp) {
    if (showcaseMode) {
      window.CurlingRender.draw(ctx, state);
      return;
    }
    if (!state.lastTime) state.lastTime = timestamp;
    var dt = Math.min(0.033, (timestamp - state.lastTime) / 1000);
    state.lastTime = timestamp;
    if (state.phase === "sliding") {
      var moving = P.step(state.stones, state.activeStone, state.sweeping, dt);
      if (!moving) finishShot();
    } else {
      P.step(state.stones, null, false, dt);
    }
    window.CurlingRender.draw(ctx, state);
    window.requestAnimationFrame(frame);
  }

  function canvasPoint(event) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * S.width / rect.width,
      y: (event.clientY - rect.top) * S.height / rect.height
    };
  }

  function aimFromPoint(point) {
    var dx = point.x - S.centreX;
    var dy = S.hackY - point.y;
    if (dy < 40) return;
    state.aim.angle = P.clamp(Math.atan2(dx, dy) * 180 / Math.PI, -9, 9);
    state.aim.power = P.clamp(38 + dy / 9.5, 35, 96);
    sync();
  }

  canvas.addEventListener("pointerdown", function (event) {
    if (state.phase === "sliding" && state.activeStone && state.activeStone.team === "you") {
      state.sweeping = true;
      sync();
      return;
    }
    if (state.phase !== "aim" || state.turn !== "you") return;
    state.dragging = true;
    canvas.setPointerCapture(event.pointerId);
    aimFromPoint(canvasPoint(event));
  });
  canvas.addEventListener("pointermove", function (event) {
    if (state.dragging) aimFromPoint(canvasPoint(event));
  });
  canvas.addEventListener("pointerup", function () {
    if (state.sweeping) { state.sweeping = false; sync(); }
    if (!state.dragging) return;
    state.dragging = false;
    deliver("you", state.aim);
  });
  canvas.addEventListener("pointercancel", function () {
    state.dragging = false;
    state.sweeping = false;
    sync();
  });

  els.throwButton.addEventListener("click", function () {
    if (state.phase === "aim" && state.turn === "you") deliver("you", state.aim);
  });
  els.newGameButton.addEventListener("click", newGame);

  function setSweeping(on) {
    state.sweeping = on && state.phase === "sliding";
    sync();
  }
  els.sweepButton.addEventListener("pointerdown", function () { setSweeping(true); });
  els.sweepButton.addEventListener("pointerup", function () { setSweeping(false); });
  els.sweepButton.addEventListener("pointerleave", function () { setSweeping(false); });

  document.querySelectorAll("[data-spin]").forEach(function (button) {
    button.addEventListener("click", function () {
      state.aim.spin = Number(button.dataset.spin);
      sync();
    });
  });
  document.querySelectorAll("[data-level]").forEach(function (button) {
    button.addEventListener("click", function () {
      state.level = button.dataset.level;
      say("难度已切换", "AI 接下来会按「" + button.textContent + "」的准头投壶。");
      sync();
    });
  });

  document.addEventListener("keydown", function (event) {
    if (event.code === "Space") {
      event.preventDefault();
      if (!event.repeat) setSweeping(true);
      return;
    }
    if (state.phase !== "aim" || state.turn !== "you") return;
    if (event.key === "ArrowLeft") state.aim.angle = P.clamp(state.aim.angle - 0.4, -9, 9);
    else if (event.key === "ArrowRight") state.aim.angle = P.clamp(state.aim.angle + 0.4, -9, 9);
    else if (event.key === "ArrowUp") state.aim.power = P.clamp(state.aim.power + 2, 35, 96);
    else if (event.key === "ArrowDown") state.aim.power = P.clamp(state.aim.power - 2, 35, 96);
    else if (event.key === "q" || event.key === "Q") state.aim.spin = -1;
    else if (event.key === "e" || event.key === "E") state.aim.spin = 1;
    else if (event.key === "Enter") { deliver("you", state.aim); return; }
    else return;
    event.preventDefault();
    sync();
  });
  document.addEventListener("keyup", function (event) {
    if (event.code === "Space") setSweeping(false);
  });

  // Deterministic showcase scenes for the entry screenshots. Each one is
  // the real game state rendered by the real renderer: both teams in the
  // house, a brush trail, and end / hammer / score on the scoreboard.
  function showcase(name) {
    state = freshState();
    function place(team, x, y, withTrail) {
      var stone = P.makeStone(team, x, y);
      if (withTrail) {
        for (var i = 0; i < 34; i += 1) {
          stone.trail.push({ x: x + Math.sin(i / 7) * 5, y: y + 18 + i * 9, life: 1 - i / 42 });
        }
      }
      state.stones.push(stone);
      return stone;
    }

    if (name === "cover") {
      state.end = 1; state.hammer = "ai"; state.score = { you: 0, ai: 0 };
      state.stonesLeft = { you: 2, ai: 2 }; state.turn = "you"; state.phase = "sliding";
      place("you", 262, 132, false);
      place("ai", 312, 176, false);
      place("you", 226, 196, false);
      state.activeStone = place("ai", 292, 104, true);
      state.sweeping = true;
      say("AI 的壶正在滑向大本营", "扫冰刷痕留在冰面上，看看它能不能抢到圆心。");
    } else if (name === "aim") {
      state.end = 1; state.hammer = "ai"; state.score = { you: 0, ai: 0 };
      state.stonesLeft = { you: 2, ai: 3 }; state.turn = "you"; state.phase = "aim";
      state.aim = { angle: 2.2, power: 68, spin: 1 };
      place("ai", 300, 138, true);
      place("you", 238, 188, false);
      place("ai", 344, 214, false);
      say("轮到你投壶", "瞄准线对着大本营，右旋会让壶慢慢弯回来。");
    } else if (name === "end2") {
      state.end = 2; state.hammer = "you"; state.score = { you: 0, ai: 2 };
      state.stonesLeft = { you: 1, ai: 2 }; state.turn = "ai"; state.phase = "sliding";
      place("you", 272, 146, false);
      place("ai", 326, 128, false);
      place("you", 214, 172, false);
      state.activeStone = place("ai", 252, 96, true);
      state.sweeping = true;
      say("第 2 局 · 你后手 🔨", "AI 先得 2 分，这一局最后一壶在你手里。");
    } else if (name === "score") {
      state.end = 2; state.hammer = "ai"; state.score = { you: 1, ai: 0 };
      state.stonesLeft = { you: 0, ai: 0 }; state.turn = "you"; state.phase = "end";
      place("you", 278, 142, true);
      place("you", 318, 182, false);
      place("ai", 224, 116, false);
      place("ai", 352, 226, false);
      showBanner("第 2 局 · 你 得 1 分");
      say("本局计分完成", "你的壶离圆心最近，下一局 AI 后手 🔨");
    }
    sync();
    window.CurlingRender.draw(ctx, state);
  }

  var shot = new URLSearchParams(window.location.search).get("shot");
  if (shot) {
    showcaseMode = true;
    showcase(shot);
  } else {
    state = freshState();
    startEnd();
  }
  window.requestAnimationFrame(frame);
}());
