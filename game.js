// ============================================
// FLAPPY SKY
// 2D HTML5 Canvas Game
// ============================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

const GROUND_HEIGHT = 72;
const GROUND_Y = HEIGHT - GROUND_HEIGHT;

const PIPE_WIDTH = 68;

const MAX_LEVEL = 12;
const POINTS_PER_LEVEL = 5;


// ============================================
// HTML ELEMENTS
// ============================================

const startScreen = document.getElementById("startScreen");
const gameOverScreen = document.getElementById("gameOverScreen");

const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");

const scoreDisplay = document.getElementById("scoreDisplay");
const highScoreDisplay = document.getElementById("highScore");
const levelDisplay = document.getElementById("levelDisplay");

const finalScore = document.getElementById("finalScore");
const newBest = document.getElementById("newBest");

const bigLevel = document.getElementById("bigLevel");
const levelName = document.getElementById("levelName");
const levelDescription =
  document.getElementById("levelDescription");

const levelProgress =
  document.getElementById("levelProgress");

const nextLevelScore =
  document.getElementById("nextLevelScore");

const levelPopup =
  document.getElementById("levelPopup");

const soundBtn =
  document.getElementById("soundBtn");


// ============================================
// LEVEL INFORMATION
// ============================================

const levelNames = [
  "Warm-Up",
  "Breezy",
  "Getting Zippy",
  "Turbo Wings",
  "Storm Runner",
  "Rocket Bird",
  "Neon Rush",
  "Sky Panic",
  "Hyper Wing",
  "Insane Mode",
  "Total Chaos",
  "Flappy Legend"
];

const levelDescriptions = [
  "Easy skies. Learn how your little bird flies.",
  "Things are starting to move a little faster.",
  "Your reflexes are officially being tested.",
  "Welcome to turbo territory.",
  "The skies are getting dangerous.",
  "Fast wings and quick reactions required.",
  "Welcome to the serious leagues.",
  "Tiny gaps. Big pressure.",
  "There is almost no time to think.",
  "Only skilled flyers survive here.",
  "Absolute aerial madness.",
  "You have entered legendary territory."
];


// ============================================
// GAME STATE
// ============================================

let gameState = "ready";

let score = 0;
let level = 1;

let pipes = [];

let spawnTimer = 0;

let lastTime = 0;

let soundEnabled = true;

let clouds = [];

let levelPopupTimer = null;


// ============================================
// HIGH SCORE
// ============================================

let highScore =
  Number(localStorage.getItem("flappySkyHighScore")) || 0;

highScoreDisplay.textContent = highScore;


// ============================================
// BIRD
// ============================================

const bird = {
  x: 95,

  y: HEIGHT / 2,

  radius: 16,

  velocity: 0,

  rotation: 0
};


// ============================================
// LEVEL SETTINGS
// ============================================

function getLevelSettings(currentLevel) {

  return {
    speed:
      145 + (currentLevel - 1) * 14,

    gap:
      Math.max(
        122,
        180 - (currentLevel - 1) * 5
      ),

    spawnInterval:
      Math.max(
        1.18,
        1.68 - (currentLevel - 1) * 0.045
      ),

    gravity:
      1020 + (currentLevel - 1) * 12,

    flapStrength:
      -385
  };
}


// ============================================
// CLOUDS
// ============================================

function createClouds() {

  clouds = [];

  for (let i = 0; i < 7; i++) {

    clouds.push({
      x: Math.random() * WIDTH,

      y:
        40 +
        Math.random() * (GROUND_Y - 180),

      size:
        25 + Math.random() * 35,

      speed:
        6 + Math.random() * 10
    });
  }
}

createClouds();


// ============================================
// SOUND ENGINE
// ============================================

let audioContext = null;

function initialiseAudio() {

  if (!audioContext) {

    audioContext =
      new (
        window.AudioContext ||
        window.webkitAudioContext
      )();
  }

}


function playSound(
  frequency,
  duration,
  type = "sine",
  volume = 0.05
) {

  if (!soundEnabled) return;

  initialiseAudio();

  const oscillator =
    audioContext.createOscillator();

  const gain =
    audioContext.createGain();

  oscillator.type = type;

  oscillator.frequency.value =
    frequency;

  gain.gain.value =
    volume;

  oscillator.connect(gain);

  gain.connect(
    audioContext.destination
  );

  oscillator.start();

  gain.gain.exponentialRampToValueAtTime(
    0.001,
    audioContext.currentTime + duration
  );

  oscillator.stop(
    audioContext.currentTime + duration
  );
}


// ============================================
// RESET GAME
// ============================================

function resetGame() {

  score = 0;
  level = 1;

  pipes = [];

  spawnTimer = 0;

  bird.y = HEIGHT / 2;

  bird.velocity = 0;

  bird.rotation = 0;

  newBest.classList.add("hidden");

  updateUI();
}


// ============================================
// START GAME
// ============================================

function startGame() {

  resetGame();

  gameState = "playing";

  startScreen.classList.add("hidden");

  gameOverScreen.classList.add("hidden");

  lastTime = performance.now();

  playSound(
    550,
    0.12,
    "sine",
    0.04
  );
}


// ============================================
// FLAP
// ============================================

function flap() {

  if (gameState !== "playing") {
    return;
  }

  const settings =
    getLevelSettings(level);

  bird.velocity =
    settings.flapStrength;

  bird.rotation = -0.35;

  playSound(
    660,
    0.07,
    "triangle",
    0.035
  );
}


// ============================================
// GAME OVER
// ============================================

function endGame() {

  if (gameState !== "playing") {
    return;
  }

  gameState = "gameover";

  playSound(
    110,
    0.35,
    "sawtooth",
    0.05
  );

  let isNewHighScore = false;

  if (score > highScore) {

    highScore = score;

    localStorage.setItem(
      "flappySkyHighScore",
      highScore
    );

    highScoreDisplay.textContent =
      highScore;

    isNewHighScore = true;
  }

  finalScore.textContent =
    score;

  if (isNewHighScore && score > 0) {

    newBest.classList.remove("hidden");

  } else {

    newBest.classList.add("hidden");
  }

  setTimeout(() => {

    gameOverScreen.classList.remove(
      "hidden"
    );

  }, 350);
}


// ============================================
// CREATE PIPE
// ============================================

function createPipe() {

  const settings =
    getLevelSettings(level);

  const padding = 85;

  const minGapCenter =
    padding + settings.gap / 2;

  const maxGapCenter =
    GROUND_Y -
    padding -
    settings.gap / 2;

  const gapCenter =
    minGapCenter +
    Math.random() *
    (maxGapCenter - minGapCenter);

  pipes.push({
    x: WIDTH + 20,

    gapTop:
      gapCenter -
      settings.gap / 2,

    gapBottom:
      gapCenter +
      settings.gap / 2,

    scored: false
  });
}


// ============================================
// UPDATE GAME
// ============================================

function update(deltaTime) {

  if (gameState !== "playing") {
    updateBackground(deltaTime);
    return;
  }

  const settings =
    getLevelSettings(level);


  // ------------------------------
  // BIRD PHYSICS
  // ------------------------------

  bird.velocity +=
    settings.gravity * deltaTime;

  bird.y +=
    bird.velocity * deltaTime;

  bird.rotation =
    Math.min(
      1.15,
      bird.rotation + 2.4 * deltaTime
    );


  // ------------------------------
  // PIPE SPAWNING
  // ------------------------------

  spawnTimer += deltaTime;

  if (
    spawnTimer >=
    settings.spawnInterval
  ) {

    createPipe();

    spawnTimer = 0;
  }


  // ------------------------------
  // MOVE PIPES
  // ------------------------------

  pipes.forEach(pipe => {

    pipe.x -=
      settings.speed * deltaTime;


    // SCORE
    if (
      !pipe.scored &&
      pipe.x + PIPE_WIDTH <
      bird.x
    ) {

      pipe.scored = true;

      score++;

      playSound(
        880,
        0.09,
        "sine",
        0.045
      );

      const previousLevel =
        level;

      level =
        Math.min(
          MAX_LEVEL,
          Math.floor(
            score /
            POINTS_PER_LEVEL
          ) + 1
        );


      if (
        level > previousLevel
      ) {

        showLevelUp();

        playSound(
          1100,
          0.22,
          "square",
          0.025
        );
      }

      updateUI();
    }


    // COLLISION
    if (
      bird.x + bird.radius >
        pipe.x &&

      bird.x - bird.radius <
        pipe.x + PIPE_WIDTH
    ) {

      if (
        bird.y - bird.radius <
          pipe.gapTop ||

        bird.y + bird.radius >
          pipe.gapBottom
      ) {

        endGame();
      }
    }
  });


  // REMOVE OLD PIPES

  pipes =
    pipes.filter(
      pipe =>
        pipe.x + PIPE_WIDTH >
        -20
    );


  // ------------------------------
  // TOP / GROUND COLLISION
  // ------------------------------

  if (
    bird.y - bird.radius <= 0 ||
    bird.y + bird.radius >=
      GROUND_Y
  ) {

    endGame();
  }


  updateBackground(deltaTime);
}


// ============================================
// BACKGROUND MOVEMENT
// ============================================

function updateBackground(deltaTime) {

  clouds.forEach(cloud => {

    cloud.x -=
      cloud.speed * deltaTime;

    if (
      cloud.x <
      -cloud.size * 3
    ) {

      cloud.x =
        WIDTH +
        cloud.size * 3;

      cloud.y =
        30 +
        Math.random() *
        (GROUND_Y - 160);
    }
  });
}


// ============================================
// LEVEL UP POPUP
// ============================================

function showLevelUp() {

  levelPopup.textContent =
    `LEVEL ${level} 🚀`;

  levelPopup.classList.add(
    "show"
  );

  clearTimeout(
    levelPopupTimer
  );

  levelPopupTimer =
    setTimeout(() => {

      levelPopup.classList.remove(
        "show"
      );

    }, 1400);
}


// ============================================
// UPDATE HTML UI
// ============================================

function updateUI() {

  scoreDisplay.textContent =
    score;

  levelDisplay.textContent =
    level;

  bigLevel.textContent =
    String(level).padStart(
      2,
      "0"
    );

  levelName.textContent =
    levelNames[level - 1];

  levelDescription.textContent =
    levelDescriptions[level - 1];


  if (level < MAX_LEVEL) {

    const scoreInsideLevel =
      score % POINTS_PER_LEVEL;

    const percentage =
      (
        scoreInsideLevel /
        POINTS_PER_LEVEL
      ) * 100;

    levelProgress.style.width =
      `${percentage}%`;

    const targetScore =
      level * POINTS_PER_LEVEL;

    nextLevelScore.textContent =
      `${targetScore} pts`;

  } else {

    levelProgress.style.width =
      "100%";

    nextLevelScore.textContent =
      "MAX 🔥";
  }
}


// ============================================
// DRAW SKY
// ============================================

function drawBackground() {

  const gradient =
    ctx.createLinearGradient(
      0,
      0,
      0,
      GROUND_Y
    );

  const hueShift =
    Math.min(
      45,
      (level - 1) * 4
    );

  gradient.addColorStop(
    0,
    `hsl(${195 + hueShift}, 90%, 73%)`
  );

  gradient.addColorStop(
    1,
    `hsl(${210 + hueShift}, 85%, 88%)`
  );

  ctx.fillStyle =
    gradient;

  ctx.fillRect(
    0,
    0,
    WIDTH,
    GROUND_Y
  );


  // SUN

  ctx.beginPath();

  ctx.arc(
    335,
    85,
    38,
    0,
    Math.PI * 2
  );

  ctx.fillStyle =
    "rgba(255, 235, 102, 0.95)";

  ctx.fill();


  // CLOUDS

  clouds.forEach(cloud => {

    drawCloud(
      cloud.x,
      cloud.y,
      cloud.size
    );

  });
}


// ============================================
// DRAW CLOUD
// ============================================

function drawCloud(x, y, size) {

  ctx.save();

  ctx.globalAlpha = 0.6;

  ctx.fillStyle = "#ffffff";

  ctx.beginPath();

  ctx.arc(
    x,
    y,
    size * 0.6,
    0,
    Math.PI * 2
  );

  ctx.arc(
    x + size * 0.6,
    y - size * 0.15,
    size * 0.75,
    0,
    Math.PI * 2
  );

  ctx.arc(
    x + size * 1.25,
    y,
    size * 0.55,
    0,
    Math.PI * 2
  );

  ctx.fill();

  ctx.restore();
}


// ============================================
// DRAW PIPES
// ============================================

function drawPipes() {

  pipes.forEach(pipe => {

    drawPipePart(
      pipe.x,
      0,
      PIPE_WIDTH,
      pipe.gapTop,
      true
    );

    drawPipePart(
      pipe.x,
      pipe.gapBottom,
      PIPE_WIDTH,
      GROUND_Y -
      pipe.gapBottom,
      false
    );

  });
}


function drawPipePart(
  x,
  y,
  width,
  height,
  isTop
) {

  const pipeGradient =
    ctx.createLinearGradient(
      x,
      0,
      x + width,
      0
    );

  pipeGradient.addColorStop(
    0,
    "#45d96e"
  );

  pipeGradient.addColorStop(
    0.45,
    "#7bf08d"
  );

  pipeGradient.addColorStop(
    1,
    "#28a84d"
  );

  ctx.fillStyle =
    pipeGradient;

  ctx.strokeStyle =
    "#208c42";

  ctx.lineWidth = 4;


  ctx.beginPath();

  ctx.roundRect(
    x,
    y,
    width,
    height,
    8
  );

  ctx.fill();
  ctx.stroke();


  // PIPE CAP

  const capHeight = 28;

  const capY =
    isTop
      ? y + height - capHeight
      : y;

  ctx.fillStyle =
    "#61e67d";

  ctx.beginPath();

  ctx.roundRect(
    x - 5,
    capY,
    width + 10,
    capHeight,
    7
  );

  ctx.fill();
  ctx.stroke();
}


// ============================================
// DRAW GROUND
// ============================================

function drawGround() {

  ctx.fillStyle =
    "#f5ce55";

  ctx.fillRect(
    0,
    GROUND_Y,
    WIDTH,
    GROUND_HEIGHT
  );


  ctx.fillStyle =
    "#74d957";

  ctx.fillRect(
    0,
    GROUND_Y,
    WIDTH,
    12
  );


  // grass details

  ctx.fillStyle =
    "rgba(255,255,255,0.3)";

  for (
    let x = -20;
    x < WIDTH;
    x += 35
  ) {

    ctx.beginPath();

    ctx.moveTo(
      x,
      GROUND_Y + 12
    );

    ctx.lineTo(
      x + 15,
      GROUND_Y + 28
    );

    ctx.lineTo(
      x + 25,
      GROUND_Y + 12
    );

    ctx.fill();
  }
}


// ============================================
// DRAW BIRD
// ============================================

function drawBird() {

  ctx.save();

  ctx.translate(
    bird.x,
    bird.y
  );

  ctx.rotate(
    bird.rotation
  );


  // SHADOW

  ctx.beginPath();

  ctx.ellipse(
    0,
    5,
    20,
    17,
    0,
    0,
    Math.PI * 2
  );

  ctx.fillStyle =
    "rgba(0,0,0,0.15)";

  ctx.fill();


  // BODY

  ctx.beginPath();

  ctx.ellipse(
    0,
    0,
    20,
    17,
    0,
    0,
    Math.PI * 2
  );

  ctx.fillStyle =
    "#ffe259";

  ctx.fill();

  ctx.strokeStyle =
    "#ddaa27";

  ctx.lineWidth = 3;

  ctx.stroke();


  // WING

  const wingOffset =
    Math.sin(
      performance.now() * 0.02
    ) * 3;

  ctx.beginPath();

  ctx.ellipse(
    -8,
    5 + wingOffset,
    11,
    7,
    -0.3,
    0,
    Math.PI * 2
  );

  ctx.fillStyle =
    "#ffb43c";

  ctx.fill();

  ctx.stroke();


  // EYE

  ctx.beginPath();

  ctx.arc(
    9,
    -6,
    6,
    0,
    Math.PI * 2
  );

  ctx.fillStyle =
    "#ffffff";

  ctx.fill();


  ctx.beginPath();

  ctx.arc(
    11,
    -6,
    2.8,
    0,
    Math.PI * 2
  );

  ctx.fillStyle =
    "#28233a";

  ctx.fill();


  // BEAK

  ctx.beginPath();

  ctx.moveTo(
    17,
    -1
  );

  ctx.lineTo(
    31,
    4
  );

  ctx.lineTo(
    17,
    8
  );

  ctx.closePath();

  ctx.fillStyle =
    "#ff7354";

  ctx.fill();

  ctx.strokeStyle =
    "#c84935";

  ctx.lineWidth = 2;

  ctx.stroke();


  ctx.restore();
}


// ============================================
// SCORE INSIDE GAME
// ============================================

function drawScore() {

  if (
    gameState !== "playing"
  ) {
    return;
  }

  ctx.save();

  ctx.font =
    "900 42px Arial";

  ctx.textAlign =
    "center";

  ctx.fillStyle =
    "rgba(35, 33, 71, 0.22)";

  ctx.fillText(
    score,
    WIDTH / 2 + 3,
    70 + 3
  );

  ctx.fillStyle =
    "#ffffff";

  ctx.fillText(
    score,
    WIDTH / 2,
    70
  );

  ctx.restore();
}


// ============================================
// DRAW LEVEL BADGE
// ============================================

function drawLevelBadge() {

  if (
    gameState !== "playing"
  ) {
    return;
  }

  ctx.save();

  ctx.fillStyle =
    "rgba(255,255,255,0.75)";

  ctx.beginPath();

  ctx.roundRect(
    14,
    14,
    82,
    31,
    16
  );

  ctx.fill();

  ctx.fillStyle =
    "#494078";

  ctx.font =
    "bold 12px Arial";

  ctx.textAlign =
    "center";

  ctx.fillText(
    `LEVEL ${level}`,
    55,
    34
  );

  ctx.restore();
}


// ============================================
// DRAW EVERYTHING
// ============================================

function draw() {

  ctx.clearRect(
    0,
    0,
    WIDTH,
    HEIGHT
  );

  drawBackground();

  drawPipes();

  drawGround();

  drawBird();

  drawScore();

  drawLevelBadge();
}


// ============================================
// GAME LOOP
// ============================================

function gameLoop(timestamp) {

  let deltaTime =
    (timestamp - lastTime) /
    1000;

  if (
    !lastTime ||
    deltaTime > 0.04
  ) {

    deltaTime =
      Math.min(
        deltaTime || 0,
        0.04
      );
  }

  lastTime =
    timestamp;

  update(deltaTime);

  draw();

  requestAnimationFrame(
    gameLoop
  );
}


// ============================================
// CONTROLS
// ============================================

startBtn.addEventListener(
  "click",
  event => {

    event.stopPropagation();

    startGame();
  }
);


restartBtn.addEventListener(
  "click",
  event => {

    event.stopPropagation();

    startGame();
  }
);


// CLICK / TOUCH

canvas.addEventListener(
  "pointerdown",
  event => {

    event.preventDefault();

    if (
      gameState === "ready"
    ) {

      startGame();

      flap();

      return;
    }

    if (
      gameState === "playing"
    ) {

      flap();
    }

  }
);


// KEYBOARD

window.addEventListener(
  "keydown",
  event => {

    if (
      event.code === "Space"
    ) {

      event.preventDefault();


      if (
        gameState === "ready"
      ) {

        startGame();

        flap();

        return;
      }


      if (
        gameState === "gameover"
      ) {

        startGame();

        flap();

        return;
      }


      flap();
    }

  }
);


// SOUND

soundBtn.addEventListener(
  "click",
  () => {

    soundEnabled =
      !soundEnabled;

    soundBtn.textContent =
      soundEnabled
        ? "🔊 Sound"
        : "🔇 Muted";
  }
);


// ============================================
// INITIALIZE
// ============================================

updateUI();

requestAnimationFrame(
  gameLoop
);