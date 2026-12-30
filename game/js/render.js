// Ice-Blue Curling Hall — all canvas painting lives here.
// Palette: ice blue, cream and a little ribbon pink; no borrowed art.
(function () {
  "use strict";

  var P = window.CurlingPhysics;
  var S = P.SHEET;

  function roundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function circle(ctx, x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function drawIce(ctx) {
    var gradient = ctx.createLinearGradient(0, 0, 0, S.height);
    gradient.addColorStop(0, "#f4fcff");
    gradient.addColorStop(0.55, "#dff3fb");
    gradient.addColorStop(1, "#cdeaf7");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, S.width, S.height);

    // Fine pebbled-ice sparkle, fixed positions so screenshots are calm.
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    for (var i = 0; i < 150; i += 1) {
      var x = (i * 83) % S.width;
      var y = (i * 137) % S.height;
      ctx.fillRect(x, y, 2, 2);
    }

    // Side boards in cream, with a pink ribbon stripe.
    ctx.fillStyle = "#fff8ec";
    ctx.fillRect(0, 0, 30, S.height);
    ctx.fillRect(S.width - 30, 0, 30, S.height);
    ctx.fillStyle = "#f6b8c8";
    ctx.fillRect(30, 0, 5, S.height);
    ctx.fillRect(S.width - 35, 0, 5, S.height);
  }

  function drawLines(ctx) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(90,169,214,0.55)";
    ctx.beginPath();
    ctx.moveTo(S.centreX, 18);
    ctx.lineTo(S.centreX, S.height - 18);
    ctx.stroke();

    line(ctx, S.houseY, "#e88aa5", "T 线");
    line(ctx, S.hogY, "#5aa9d6", "前掷线");
    line(ctx, S.backY + 12, "#9fc9de", "后线");
    line(ctx, S.hackY, "#9fc9de", "起投线");

    // The hack: two little cream footholds.
    ctx.fillStyle = "#fff8ec";
    roundedRect(ctx, S.centreX - 34, S.hackY + 18, 26, 12, 6); ctx.fill();
    roundedRect(ctx, S.centreX + 8, S.hackY + 18, 26, 12, 6); ctx.fill();
  }

  function line(ctx, y, colour, label) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(38, y);
    ctx.lineTo(S.width - 38, y);
    ctx.stroke();
    ctx.fillStyle = "#6d8aa0";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(label, 44, y - 7);
  }

  function drawHouse(ctx) {
    circle(ctx, S.centreX, S.houseY, S.houseRadius, "#a8d8ee");
    circle(ctx, S.centreX, S.houseY, 82, "#fff8ec");
    circle(ctx, S.centreX, S.houseY, 52, "#f6cbd8");
    circle(ctx, S.centreX, S.houseY, 30, "#fff8ec");
    circle(ctx, S.centreX, S.houseY, S.buttonRadius, "#e88aa5");
    ctx.fillStyle = "#fff";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("大本营", S.centreX, S.houseY + 5);
  }

  function drawBrushTrail(ctx, stone) {
    if (!stone.trail || stone.trail.length < 2) return;
    ctx.lineCap = "round";
    for (var i = 1; i < stone.trail.length; i += 1) {
      var a = stone.trail[i - 1];
      var b = stone.trail[i];
      ctx.strokeStyle = "rgba(255,255,255," + (0.14 + b.life * 0.38) + ")";
      ctx.lineWidth = 10 * b.life + 3;
      ctx.beginPath();
      ctx.moveTo(a.x - 13, a.y + 16);
      ctx.lineTo(b.x - 13, b.y + 16);
      ctx.moveTo(a.x + 13, a.y + 16);
      ctx.lineTo(b.x + 13, b.y + 16);
      ctx.stroke();
    }
  }

  function drawStone(ctx, stone, isActive) {
    drawBrushTrail(ctx, stone);
    ctx.save();
    ctx.shadowColor = "rgba(49,83,107,0.35)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 5;
    circle(ctx, stone.x, stone.y, S.stoneRadius, "#f7f2e7");
    ctx.restore();

    ctx.beginPath();
    ctx.arc(stone.x, stone.y, S.stoneRadius - 2, 0, Math.PI * 2);
    ctx.strokeStyle = "#c9d8df";
    ctx.lineWidth = 3;
    ctx.stroke();

    var handle = stone.team === "you" ? "#2f7fb8" : "#e88aa5";
    circle(ctx, stone.x, stone.y, 13, handle);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(stone.x - 8, stone.y);
    ctx.lineTo(stone.x + 8, stone.y);
    ctx.stroke();
    circle(ctx, stone.x, stone.y, 3.5, "#fff8ec");

    if (isActive) {
      ctx.beginPath();
      ctx.arc(stone.x, stone.y, S.stoneRadius + 7, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(232,138,165,0.85)";
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 7]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function drawAim(ctx, state) {
    if (state.phase !== "aim" || state.turn !== "you") return;
    var angle = state.aim.angle * Math.PI / 180;
    var length = 170 + state.aim.power * 4.6;
    var startX = S.centreX;
    var startY = S.hackY;
    var endX = startX + Math.sin(angle) * length;
    var endY = startY - Math.cos(angle) * length;

    ctx.save();
    ctx.strokeStyle = "rgba(47,127,184,0.8)";
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(startX, startY - S.stoneRadius);
    ctx.quadraticCurveTo(
      startX + Math.sin(angle) * length * 0.55 + state.aim.spin * 22,
      startY - length * 0.55,
      endX,
      endY
    );
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(endX, endY, 24, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(232,138,165,0.9)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  function drawSweeping(ctx, state) {
    if (!state.sweeping || !state.activeStone) return;
    var stone = state.activeStone;
    ctx.save();
    ctx.translate(stone.x, stone.y + 38);
    ctx.rotate(-0.5);
    ctx.fillStyle = "#8a6844";
    roundedRect(ctx, -4, -58, 8, 62, 4); ctx.fill();
    ctx.fillStyle = "#f6b8c8";
    roundedRect(ctx, -34, 0, 68, 17, 8); ctx.fill();
    ctx.fillStyle = "#fff8ec";
    for (var i = -28; i <= 28; i += 8) ctx.fillRect(i, 15, 4, 13);
    ctx.restore();
  }

  function draw(ctx, state) {
    drawIce(ctx);
    drawHouse(ctx);
    drawLines(ctx);
    drawAim(ctx, state);
    state.stones.forEach(function (stone) {
      drawStone(ctx, stone, stone === state.activeStone);
    });
    if (state.phase === "aim" && state.turn === "you") {
      drawStone(ctx, P.makeStone("you", S.centreX, S.hackY), true);
    }
    drawSweeping(ctx, state);
  }

  window.CurlingRender = { draw: draw };
}());
