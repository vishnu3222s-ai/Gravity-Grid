const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const TILE = 40;
const COLS = 15;
const ROWS = 11;

let ball;
let goal;
let gravity = "down";
let level = 1;
let score = 0;
let time = 0;
let running = false;
let gameOver = false;
let lastTime = 0;

let timerInterval;

const levels = [
    {
        start: [1, 1],
        goal: [13, 9],
        walls: [
            [4,1], [4,2], [4,3], [4,4],
            [7,2], [8,2], [9,2],
            [2,6], [3,6], [4,6],
            [7,7], [8,7], [9,7],
            [11,5], [11,6], [11,7]
        ],
        hazards: []
    },
    {
        start: [1, 1],
        goal: [13, 9],
        walls: [
            [3,1], [3,2], [3,3],
            [6,2], [7,2], [8,2],
            [8,3], [8,4],
            [2,7], [3,7], [4,7],
            [10,6], [11,6], [12,6],
            [6,9], [7,9], [8,9]
        ],
        hazards: [
            [5,4], [6,4], [10,3],
            [11,3], [4,9], [12,8]
        ]
    }
];

let walls = [];
let hazards = [];

function loadLevel() {

    let data = levels[level - 1];

    ball = {
        x: data.start[0] * TILE + TILE / 2,
        y: data.start[1] * TILE + TILE / 2,
        radius: 12
    };

    goal = {
        x: data.goal[0] * TILE + TILE / 2,
        y: data.goal[1] * TILE + TILE / 2
    };

    walls = data.walls;
    hazards = data.hazards;

    gravity = "down";

    document.getElementById("level").innerText = level;

    draw();
}

function drawGrid() {

    ctx.fillStyle = "#0e1930";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "#263b61";

    for (let x = 0; x <= canvas.width; x += TILE) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }

    for (let y = 0; y <= canvas.height; y += TILE) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }
}

function drawWalls() {

    walls.forEach(wall => {

        let x = wall[0] * TILE;
        let y = wall[1] * TILE;

        ctx.fillStyle = "#64748b";
        ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);

    });
}

function drawHazards() {

    hazards.forEach(hazard => {

        let x = hazard[0] * TILE;
        let y = hazard[1] * TILE;

        ctx.fillStyle = "#e74c3c";
        ctx.fillRect(x + 3, y + 3, TILE - 6, TILE - 6);

        ctx.fillStyle = "white";
        ctx.font = "20px Arial";
        ctx.fillText("!", x + 15, y + 27);

    });
}

function drawGoal() {

    ctx.fillStyle = "#2ecc71";

    ctx.beginPath();
    ctx.arc(goal.x, goal.y, 17, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "white";
    ctx.font = "bold 13px Arial";
    ctx.textAlign = "center";
    ctx.fillText("GO", goal.x, goal.y + 5);

}

function drawBall() {

    ctx.fillStyle = "#3498db";

    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "white";
    ctx.lineWidth = 2;
    ctx.stroke();

}

function draw() {

    drawGrid();
    drawWalls();
    drawHazards();
    drawGoal();
    drawBall();

}

function changeGravity(direction) {

    if (!running || gameOver) return;

    gravity = direction;

}

function isBlocked(x, y) {

    if (
        x < 0 ||
        y < 0 ||
        x >= COLS ||
        y >= ROWS
    ) {
        return true;
    }

    return walls.some(wall =>
        wall[0] === x && wall[1] === y
    );

}

function moveBall(deltaTime) {

    let speed = 160;

    let dx = 0;
    let dy = 0;

    if (gravity === "up") dy = -speed * deltaTime;
    if (gravity === "down") dy = speed * deltaTime;
    if (gravity === "left") dx = -speed * deltaTime;
    if (gravity === "right") dx = speed * deltaTime;

    let nextX = ball.x + dx;
    let nextY = ball.y + dy;

    let cellX = Math.floor(nextX / TILE);
    let cellY = Math.floor(nextY / TILE);

    if (!isBlocked(cellX, cellY)) {

        ball.x = nextX;
        ball.y = nextY;

    } else {

        if (dx > 0) ball.x = cellX * TILE - ball.radius;
        if (dx < 0) ball.x = (cellX + 1) * TILE + ball.radius;

        if (dy > 0) ball.y = cellY * TILE - ball.radius;
        if (dy < 0) ball.y = (cellY + 1) * TILE + ball.radius;

    }

    checkCollision();

}

function checkCollision() {

    let x = Math.floor(ball.x / TILE);
    let y = Math.floor(ball.y / TILE);

    let hazardHit = hazards.some(h =>
        h[0] === x && h[1] === y
    );

    if (hazardHit) {

        endGame("Game Over! You hit a hazard.");
        return;
    }

    let distance = Math.hypot(
        ball.x - goal.x,
        ball.y - goal.y
    );

    if (distance < 20) {

        if (level === 1) {

            score += 100;

            document.getElementById("score").innerText = score;

            running = false;

            document.getElementById("message").innerText =
                "Level 1 Completed!";

            document.getElementById("startBtn").innerText =
                "Next Level";

        } else {

            score += 200;

            document.getElementById("score").innerText = score;

            endGame("Congratulations! You Won!");

        }

    }

}

function gameLoop(timestamp) {

    if (!running) return;

    let deltaTime = Math.min(
        (timestamp - lastTime) / 1000,
        0.04
    );

    lastTime = timestamp;

    moveBall(deltaTime);

    draw();

    if (running) {
        requestAnimationFrame(gameLoop);
    }

}

function startGame() {

    if (level === 1 &&
        document.getElementById("message").innerText ===
        "Level 1 Completed!") {

        level = 2;
        loadLevel();

    } else if (gameOver) {

        restartGame();
    }

    gameOver = false;
    running = true;

    document.getElementById("message").innerText =
        "Game Started!";

    document.getElementById("startBtn").style.display =
        "none";

    lastTime = performance.now();

    requestAnimationFrame(gameLoop);

    startTimer();

}

function startTimer() {

    clearInterval(timerInterval);

    timerInterval = setInterval(() => {

        if (running) {

            time++;

            document.getElementById("timer").innerText =
                time;

        }

    }, 1000);

}

function endGame(message) {

    running = false;
    gameOver = true;

    clearInterval(timerInterval);

    document.getElementById("message").innerText =
        message;

    document.getElementById("startBtn").innerText =
        "Play Again";

    document.getElementById("startBtn").style.display =
        "inline-block";

}

function restartGame() {

    running = false;
    gameOver = false;

    clearInterval(timerInterval);

    level = 1;
    score = 0;
    time = 0;

    document.getElementById("score").innerText = 0;
    document.getElementById("timer").innerText = 0;
    document.getElementById("message").innerText =
        "Press Start to Play!";

    document.getElementById("startBtn").innerText =
        "Start Game";

    document.getElementById("startBtn").style.display =
        "inline-block";

    loadLevel();

}

// Keyboard controls

document.addEventListener("keydown", function(event) {

    const keys = {
        ArrowUp: "up",
        ArrowDown: "down",
        ArrowLeft: "left",
        ArrowRight: "right",
        w: "up",
        s: "down",
        a: "left",
        d: "right"
    };

    if (keys[event.key]) {

        event.preventDefault();
        changeGravity(keys[event.key]);

    }

});

// Initialize game

loadLevel();