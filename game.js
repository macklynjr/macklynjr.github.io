(() => {
  "use strict";

  const canvas = document.querySelector("#game");
  const ctx = canvas.getContext("2d");
  const messageElement = document.querySelector("#message");
  const objectiveElement = document.querySelector("#objective");
  const inventoryElement = document.querySelector("#inventory");
  const restartButton = document.querySelector("#restart");

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const heldKeys = new Set();
  const items = new Set();
  const collected = new Set();
  const player = { x: 480, y: 390, speed: 190, facing: 1 };
  let scene = "village";
  let won = false;
  let lastTime = 0;
  let animationTime = 0;

  const itemLabels = {
    key: "Old brass key",
    lantern: "Firefly lantern",
    shard: "Echo shard"
  };

  const scenes = {
    village: {
      title: "Mossbell Village",
      subtitle: "A place that feels almost familiar",
      sky: "#9bc5cf",
      ground: "#678b58",
      horizon: 278,
      entities: [
        { id: "well", x: 245, y: 326, label: "The old well", action: "well" },
        { id: "gate", x: 832, y: 276, label: "The woodland gate", action: "gate" },
        { id: "sign", x: 542, y: 338, label: "A crooked signpost", action: "sign" }
      ]
    },
    woods: {
      title: "The Hushwood",
      subtitle: "Every leaf seems to know your name",
      sky: "#526c68",
      ground: "#385344",
      horizon: 250,
      entities: [
        { id: "fireflies", x: 248, y: 327, label: "A drifting firefly", action: "fireflies" },
        { id: "stone", x: 568, y: 336, label: "A listening stone", action: "stone" },
        { id: "arch", x: 848, y: 272, label: "The ivy arch", action: "arch" }
      ]
    },
    library: {
      title: "The Forgotten Library",
      subtitle: "Dust, moonlight, and the hush of old stories",
      sky: "#292f52",
      ground: "#31354c",
      horizon: 277,
      entities: [
        { id: "pedestal", x: 520, y: 340, label: "A book on the pedestal", action: "pedestal" }
      ]
    }
  };

  function setMessage(text) {
    messageElement.textContent = text;
  }

  function addItem(id, message) {
    items.add(id);
    collected.add(id);
    renderInventory();
    setMessage(message);
  }

  function renderInventory() {
    inventoryElement.replaceChildren();
    if (items.size === 0) {
      const empty = document.createElement("li");
      empty.className = "empty-pocket";
      empty.textContent = "Nothing yet";
      inventoryElement.append(empty);
      return;
    }
    for (const id of items) {
      const entry = document.createElement("li");
      entry.textContent = itemLabels[id];
      inventoryElement.append(entry);
    }
  }

  function nearEnough(entity) {
    return Math.hypot(entity.x - player.x, entity.y - player.y) < 82;
  }

  function closestEntity() {
    const entities = scenes[scene].entities;
    return entities
      .filter(nearEnough)
      .sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) -
        Math.hypot(b.x - player.x, b.y - player.y))[0];
  }

  function interact(entity) {
    if (!entity || won) return;
    switch (entity.action) {
      case "well":
        if (collected.has("key")) {
          setMessage("The well gives back only your own quiet reflection.");
        } else {
          addItem("key", "Something glints between the stones: an old brass key. You have the oddest feeling you once knew what it opened.");
        }
        break;
      case "gate":
        if (items.has("key")) {
          changeScene("woods", 80, 380, "The key turns with a sleepy click. The woods welcome you in, though you can't say why they feel familiar.");
        } else {
          setMessage("The gate is locked. A brass key might be somewhere around the village.");
        }
        break;
      case "sign":
        setMessage("The faded lettering reads: 'Hushwood, Library, and all the things you meant to remember.'");
        break;
      case "fireflies":
        if (collected.has("lantern")) {
          setMessage("The fireflies circle your lantern like tiny, patient stars.");
        } else {
          addItem("lantern", "A firefly drifts into your cupped hands. It glows warmly inside an empty glass lantern you found on your belt.");
        }
        break;
      case "stone":
        if (items.has("lantern")) {
          if (collected.has("shard")) {
            setMessage("The listening stone hums a tune you almost remember.");
          } else {
            addItem("shard", "Your lantern shines into a crack in the stone. A blue echo shard slips free, ringing with a voice from long ago.");
          }
        } else {
          setMessage("The stone whispers: 'Bring a little light, and I will return a little of what was lost.'");
        }
        break;
      case "arch":
        if (items.has("shard")) {
          changeScene("library", 485, 420, "The shard chimes against the ivy arch. Beyond it waits a library lit by moonlight.");
        } else {
          setMessage("An invisible hush seals the arch. The stone nearby seems to be waiting for something.");
        }
        break;
      case "pedestal":
        if (items.has("key") && items.has("lantern") && items.has("shard")) {
          won = true;
          objectiveElement.textContent = "You found the Book of Remembering. Take your time turning the pages.";
          setMessage("The book opens beneath your hand. A name, a kitchen window, laughter around a table—memories return, not all at once, but gently. You are Uncle Mack. You were loved, and you are still here.");
        } else {
          setMessage("The book is bound shut. Its clasp bears three little shapes: a key, a light, and a blue stone.");
        }
        break;
      default:
        break;
    }
  }

  function changeScene(nextScene, x, y, message) {
    scene = nextScene;
    player.x = x;
    player.y = y;
    setMessage(message);
  }

  function movePlayer(delta) {
    if (won) return;
    let dx = 0;
    let dy = 0;
    if (heldKeys.has("ArrowLeft") || heldKeys.has("a")) dx -= 1;
    if (heldKeys.has("ArrowRight") || heldKeys.has("d")) dx += 1;
    if (heldKeys.has("ArrowUp") || heldKeys.has("w")) dy -= 1;
    if (heldKeys.has("ArrowDown") || heldKeys.has("s")) dy += 1;

    if (dx || dy) {
      const length = Math.hypot(dx, dy);
      player.x += (dx / length) * player.speed * delta;
      player.y += (dy / length) * player.speed * delta;
      player.facing = dx === 0 ? player.facing : Math.sign(dx);
      player.x = Math.max(32, Math.min(WIDTH - 32, player.x));
      player.y = Math.max(236, Math.min(HEIGHT - 43, player.y));
    }
  }

  function roundRect(x, y, width, height, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fill();
  }

  function drawSky() {
    const current = scenes[scene];
    const gradient = ctx.createLinearGradient(0, 0, 0, current.horizon + 100);
    gradient.addColorStop(0, current.sky);
    gradient.addColorStop(1, scene === "village" ? "#d1d6b1" : scene === "woods" ? "#82906c" : "#6e6684");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, current.horizon + 30);

    if (scene === "library") {
      ctx.fillStyle = "#f4e3a8";
      ctx.beginPath();
      ctx.arc(760, 92, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 238, 178, .18)";
      ctx.fillRect(716, 120, 88, 166);
      for (let i = 0; i < 30; i++) {
        const x = (i * 173 + 31) % WIDTH;
        const y = (i * 67 + 21) % 205;
        ctx.fillStyle = i % 3 ? "rgba(255, 235, 181, .58)" : "rgba(255,255,255,.82)";
        ctx.fillRect(x, y, 2, 2);
      }
    } else {
      const sunX = scene === "village" ? 764 : 145;
      ctx.fillStyle = scene === "village" ? "#ffe5a0" : "#d7d79a";
      ctx.beginPath();
      ctx.arc(sunX, 83, 33, 0, Math.PI * 2);
      ctx.fill();
      drawCloud(165, 100, .85);
      drawCloud(590, 135, .64);
    }

    ctx.fillStyle = current.ground;
    ctx.fillRect(0, current.horizon, WIDTH, HEIGHT - current.horizon);
    ctx.fillStyle = "rgba(20, 32, 34, .12)";
    ctx.fillRect(0, current.horizon, WIDTH, 9);
    drawGroundDetails();
  }

  function drawCloud(x, y, scale) {
    ctx.fillStyle = "rgba(248, 242, 219, .55)";
    ctx.beginPath();
    ctx.ellipse(x, y, 33 * scale, 12 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 20 * scale, y + 3 * scale, 18 * scale, 9 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 18 * scale, y + 4 * scale, 21 * scale, 10 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawGroundDetails() {
    for (let i = 0; i < 48; i++) {
      const x = (i * 197 + 29) % WIDTH;
      const y = scenes[scene].horizon + 24 + ((i * 83) % 230);
      ctx.fillStyle = i % 4 === 0 ? "rgba(241, 220, 147, .3)" : "rgba(24, 44, 37, .16)";
      ctx.fillRect(x, y, i % 3 === 0 ? 3 : 2, 2);
    }
    if (scene === "village") {
      ctx.fillStyle = "#bd9b67";
      ctx.beginPath();
      ctx.moveTo(420, 540);
      ctx.lineTo(500, 300);
      ctx.lineTo(554, 300);
      ctx.lineTo(632, 540);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 232, 179, .25)";
      ctx.beginPath();
      ctx.moveTo(443, 540);
      ctx.lineTo(510, 304);
      ctx.lineTo(523, 304);
      ctx.lineTo(505, 540);
      ctx.fill();
      drawHouse(85, 200, "#d29e6f", "#814e45");
      drawHouse(667, 204, "#c8aa79", "#765443");
      drawTree(364, 244, "#547444");
      drawTree(608, 255, "#496e45");
    } else if (scene === "woods") {
      for (let i = 0; i < 9; i++) {
        const x = i * 122 - 15;
        drawTree(x, 245 + (i % 3) * 12, i % 2 ? "#284b3c" : "#345741", true);
      }
      ctx.fillStyle = "rgba(200, 220, 154, .08)";
      ctx.beginPath();
      ctx.moveTo(420, 250);
      ctx.lineTo(540, 250);
      ctx.lineTo(730, 540);
      ctx.lineTo(285, 540);
      ctx.fill();
    } else {
      drawBookshelf(70, 125);
      drawBookshelf(805, 125);
      ctx.fillStyle = "#5b463e";
      ctx.fillRect(0, 278, WIDTH, 24);
      ctx.fillStyle = "#9c7951";
      ctx.fillRect(0, 278, WIDTH, 5);
      ctx.fillStyle = "rgba(228, 213, 168, .12)";
      ctx.fillRect(320, 303, 320, 237);
    }
  }

  function drawHouse(x, y, wall, roof) {
    ctx.fillStyle = "rgba(20, 28, 27, .18)";
    ctx.fillRect(x - 12, y + 85, 151, 15);
    ctx.fillStyle = wall;
    ctx.fillRect(x, y + 32, 126, 67);
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 37);
    ctx.lineTo(x + 62, y - 10);
    ctx.lineTo(x + 138, y + 37);
    ctx.fill();
    ctx.fillStyle = "#514235";
    ctx.fillRect(x + 49, y + 60, 29, 39);
    ctx.fillStyle = "#f2d594";
    ctx.fillRect(x + 15, y + 48, 20, 19);
    ctx.fillRect(x + 92, y + 48, 20, 19);
    ctx.fillStyle = "#637b7a";
    ctx.fillRect(x + 18, y + 51, 14, 13);
    ctx.fillRect(x + 95, y + 51, 14, 13);
  }

  function drawTree(x, y, color, tall) {
    const trunkHeight = tall ? 98 : 53;
    ctx.fillStyle = "#584737";
    ctx.fillRect(x - 8, y + 20, 17, trunkHeight);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, tall ? 47 : 36, 0, Math.PI * 2);
    ctx.arc(x - 26, y + 22, tall ? 31 : 25, 0, Math.PI * 2);
    ctx.arc(x + 28, y + 24, tall ? 33 : 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(206, 220, 133, .18)";
    ctx.beginPath();
    ctx.arc(x - 13, y - 13, tall ? 17 : 12, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBookshelf(x, y) {
    ctx.fillStyle = "#654b3f";
    ctx.fillRect(x, y, 86, 164);
    for (let row = 0; row < 4; row++) {
      ctx.fillStyle = "#b18a57";
      ctx.fillRect(x - 3, y + row * 39 + 36, 92, 5);
      for (let col = 0; col < 5; col++) {
        const colors = ["#9b594c", "#d0ad67", "#647766", "#655b85", "#bd7952"];
        ctx.fillStyle = colors[(row + col) % colors.length];
        ctx.fillRect(x + 6 + col * 15, y + row * 39 + 7, 11, 27 - (col % 2) * 4);
      }
    }
  }

  function drawEntity(entity) {
    const { x, y, id } = entity;
    const pulse = Math.sin(animationTime * 2.4) * 2;
    if (id === "well") {
      ctx.fillStyle = "#6b6857";
      ctx.fillRect(x - 35, y - 4, 70, 28);
      ctx.fillStyle = "#a79772";
      ctx.fillRect(x - 40, y - 11, 80, 12);
      ctx.fillStyle = "#293d4b";
      ctx.beginPath();
      ctx.ellipse(x, y - 8, 29, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#59453e";
      ctx.fillRect(x - 26, y - 48, 5, 38);
      ctx.fillRect(x + 21, y - 48, 5, 38);
      ctx.fillRect(x - 28, y - 50, 57, 5);
      if (!collected.has("key")) drawKey(x + 8, y - 14, .72);
    } else if (id === "gate") {
      ctx.fillStyle = "#674a3b";
      ctx.fillRect(x - 32, y - 60, 64, 112);
      ctx.fillStyle = "#2d463b";
      ctx.fillRect(x - 24, y - 52, 48, 96);
      ctx.fillStyle = "#b89a65";
      ctx.fillRect(x - 35, y - 61, 70, 8);
      ctx.fillRect(x - 35, y + 42, 70, 9);
      for (let i = 0; i < 4; i++) ctx.fillRect(x - 18 + i * 12, y - 48, 4, 91);
      ctx.fillStyle = "#d3b56f";
      ctx.fillRect(x + 13, y - 7, 4, 4);
    } else if (id === "sign") {
      ctx.fillStyle = "#624b36";
      ctx.fillRect(x - 4, y - 35, 8, 53);
      roundRect(x - 38, y - 39, 78, 28, 3, "#aa8353");
      ctx.fillStyle = "#584635";
      ctx.fillRect(x - 28, y - 28, 55, 3);
      ctx.fillRect(x - 24, y - 20, 41, 2);
    } else if (id === "fireflies") {
      ctx.fillStyle = "rgba(243, 234, 134, .18)";
      ctx.beginPath();
      ctx.arc(x, y - 20, 42 + pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff3a1";
      for (let i = 0; i < 5; i++) {
        const fx = x + Math.sin(animationTime * 1.4 + i * 1.8) * (15 + i * 4);
        const fy = y - 26 + Math.cos(animationTime * 1.7 + i) * (11 + i * 2);
        ctx.beginPath();
        ctx.arc(fx, fy, i % 2 ? 3 : 2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!collected.has("lantern")) drawLantern(x, y + 5, .8);
    } else if (id === "stone") {
      ctx.fillStyle = "#6e7c77";
      ctx.beginPath();
      ctx.moveTo(x - 43, y + 15);
      ctx.lineTo(x - 35, y - 20);
      ctx.lineTo(x - 13, y - 39);
      ctx.lineTo(x + 18, y - 35);
      ctx.lineTo(x + 39, y - 6);
      ctx.lineTo(x + 44, y + 15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#9ac9c4";
      ctx.fillRect(x - 3, y - 25, 6, 14);
      ctx.fillRect(x - 8, y - 20, 16, 5);
      if (items.has("lantern") && !collected.has("shard")) drawShard(x + 27, y - 18, .45);
    } else if (id === "arch") {
      ctx.strokeStyle = "#867b5d";
      ctx.lineWidth = 19;
      ctx.beginPath();
      ctx.arc(x, y + 1, 49, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = "#263342";
      ctx.fillRect(x - 58, y, 18, 48);
      ctx.fillRect(x + 40, y, 18, 48);
      ctx.strokeStyle = "#526948";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(x - 2, y + 2, 48, Math.PI * 1.1, Math.PI * 1.85);
      ctx.stroke();
    } else if (id === "pedestal") {
      ctx.fillStyle = "rgba(239, 213, 155, .17)";
      ctx.beginPath();
      ctx.ellipse(x, y - 22, 105 + pulse, 80, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#75604d";
      ctx.beginPath();
      ctx.moveTo(x - 47, y + 26);
      ctx.lineTo(x - 35, y - 18);
      ctx.lineTo(x + 36, y - 18);
      ctx.lineTo(x + 48, y + 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#a78c63";
      ctx.fillRect(x - 52, y + 21, 104, 12);
      drawBook(x, y - 28);
      if (!won) {
        ctx.fillStyle = "#f3db9a";
        ctx.fillRect(x - 5, y - 37, 10, 4);
      }
    }
  }

  function drawKey(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.strokeStyle = "#f0cf75";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-5, 0, 7, 0, Math.PI * 2);
    ctx.moveTo(2, 0);
    ctx.lineTo(22, 0);
    ctx.lineTo(22, 6);
    ctx.moveTo(14, 0);
    ctx.lineTo(14, 5);
    ctx.stroke();
    ctx.restore();
  }

  function drawLantern(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#c29c5c";
    ctx.fillRect(-10, -5, 20, 28);
    ctx.strokeStyle = "#e7d09c";
    ctx.lineWidth = 2;
    ctx.strokeRect(-8, -3, 16, 22);
    ctx.beginPath();
    ctx.arc(0, -6, 8, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = "#fff3a2";
    ctx.fillRect(-3, 4, 6, 10);
    ctx.restore();
  }

  function drawShard(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#a5e5e3";
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(9, -3);
    ctx.lineTo(0, 14);
    ctx.lineTo(-8, -3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawBook(x, y) {
    ctx.fillStyle = "#a95749";
    ctx.beginPath();
    ctx.moveTo(x - 28, y - 17);
    ctx.quadraticCurveTo(x - 4, y - 24, x, y - 15);
    ctx.quadraticCurveTo(x + 5, y - 23, x + 28, y - 17);
    ctx.lineTo(x + 26, y + 13);
    ctx.quadraticCurveTo(x + 5, y + 9, x, y + 17);
    ctx.quadraticCurveTo(x - 6, y + 9, x - 27, y + 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#f0d7a4";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 14);
    ctx.lineTo(x, y + 13);
    ctx.moveTo(x - 21, y - 10);
    ctx.lineTo(x - 5, y - 10);
    ctx.moveTo(x + 6, y - 10);
    ctx.lineTo(x + 21, y - 10);
    ctx.stroke();
  }

  function drawPlayer() {
    const { x, y, facing } = player;
    const bob = Math.sin(animationTime * 8) * 1.5;
    ctx.fillStyle = "rgba(22, 28, 27, .27)";
    ctx.beginPath();
    ctx.ellipse(x, y + 19, 17, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(facing, 1);
    ctx.fillStyle = "#4b3944";
    ctx.fillRect(-12, 8, 10, 15);
    ctx.fillRect(3, 8, 10, 15);
    ctx.fillStyle = "#302d35";
    ctx.fillRect(-14, 20, 14, 5);
    ctx.fillRect(2, 20, 14, 5);
    ctx.fillStyle = "#547a78";
    ctx.fillRect(-16, -10, 32, 22);
    ctx.fillStyle = "#d1b987";
    ctx.fillRect(-13, -9, 26, 5);
    ctx.fillStyle = "#d8aa7b";
    ctx.beginPath();
    ctx.arc(0, -20, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#5a4338";
    ctx.beginPath();
    ctx.arc(0, -24, 13, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-12, -24, 24, 5);
    ctx.fillStyle = "#282c35";
    ctx.fillRect(4, -21, 2, 2);
    ctx.fillStyle = "#b7835e";
    ctx.fillRect(-4, -11, 8, 3);
    ctx.restore();
  }

  function drawSceneLabels() {
    const current = scenes[scene];
    ctx.fillStyle = "rgba(16, 23, 36, .72)";
    roundRect(18, 17, 248, 54, 7, "rgba(16, 23, 36, .74)");
    ctx.fillStyle = "#f4dfaa";
    ctx.font = "500 18px Georgia, serif";
    ctx.fillText(current.title, 31, 40);
    ctx.fillStyle = "#c4c9c3";
    ctx.font = "12px sans-serif";
    ctx.fillText(current.subtitle, 31, 59);

    const nearby = closestEntity();
    if (nearby && !won) {
      const label = "E  " + nearby.label;
      ctx.font = "500 14px sans-serif";
      const width = Math.min(330, ctx.measureText(label).width + 28);
      roundRect((WIDTH - width) / 2, HEIGHT - 52, width, 34, 6, "rgba(16, 23, 36, .82)");
      ctx.fillStyle = "#ffe6a1";
      ctx.textAlign = "center";
      ctx.fillText(label, WIDTH / 2, HEIGHT - 30);
      ctx.textAlign = "left";
    }
    if (won) {
      ctx.fillStyle = "rgba(15, 20, 32, .78)";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = "#ffe6a1";
      ctx.textAlign = "center";
      ctx.font = "400 35px Georgia, serif";
      ctx.fillText("A little more of the story returns", WIDTH / 2, HEIGHT / 2 - 13);
      ctx.fillStyle = "#f4edda";
      ctx.font = "16px sans-serif";
      ctx.fillText("You found the Book of Remembering. Press R to begin again.", WIDTH / 2, HEIGHT / 2 + 23);
      ctx.textAlign = "left";
    }
  }

  function draw() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawSky();
    for (const entity of scenes[scene].entities) drawEntity(entity);
    drawPlayer();
    drawSceneLabels();
  }

  function frame(timestamp) {
    const delta = Math.min((timestamp - (lastTime || timestamp)) / 1000, 0.04);
    lastTime = timestamp;
    animationTime += delta;
    movePlayer(delta);
    draw();
    requestAnimationFrame(frame);
  }

  function resetGame() {
    scene = "village";
    player.x = 480;
    player.y = 390;
    items.clear();
    collected.clear();
    won = false;
    objectiveElement.textContent = "Find a way through the woods and search the old library for a book that might bring your memories home.";
    renderInventory();
    setMessage("A cool breeze stirs the grass. Somewhere beyond the village, a forgotten book is waiting.");
  }

  window.addEventListener("keydown", (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) event.preventDefault();
    if (key === "e" || event.key === " ") {
      interact(closestEntity());
    } else if (key === "r") {
      resetGame();
    } else {
      heldKeys.add(key);
    }
  });

  window.addEventListener("keyup", (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    heldKeys.delete(key);
  });

  window.addEventListener("blur", () => heldKeys.clear());
  restartButton.addEventListener("click", resetGame);
  canvas.addEventListener("pointerdown", () => {
    canvas.focus();
    interact(closestEntity());
  });

  renderInventory();
  requestAnimationFrame(frame);
})();
