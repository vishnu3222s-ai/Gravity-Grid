// Gravity Grid — steer the ball by changing the direction of gravity.
(() => {
    'use strict';

    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    const TILE = 40;
    const COLS = 15;
    const ROWS = 11;
    const SPEED = 175;
    const DIRECTIONS = {
        up: { x: 0, y: -1, label: 'Up' },
        down: { x: 0, y: 1, label: 'Down' },
        left: { x: -1, y: 0, label: 'Left' },
        right: { x: 1, y: 0, label: 'Right' }
    };

    // Each tile is [column, row]. The outside edge of the board is also a wall.
    const levels = [
        {
            start: [1, 1], goal: [13, 9],
            walls: [[4,1],[4,2],[4,3],[4,4],[7,2],[8,2],[9,2],[2,6],[3,6],[4,6],[7,7],[8,7],[9,7],[11,5],[11,6],[11,7]],
            hazards: []
        },
        {
            start: [1, 1], goal: [13, 9],
            walls: [[3,1],[3,2],[3,3],[6,2],[7,2],[8,2],[8,3],[8,4],[2,7],[3,7],[4,7],[10,6],[11,6],[12,6],[6,9],[7,9],[8,9]],
            hazards: [[5,4],[6,4],[10,3],[11,3],[4,9],[12,8]]
        },
        {
            start: [1, 9], goal: [13, 1],
            walls: [[3,3],[3,4],[3,5],[5,1],[5,2],[5,3],[7,6],[8,6],[9,6],[11,7],[11,8],[11,9],[1,5],[2,5],[5,8],[6,8]],
            hazards: [[7,2],[8,2],[9,2],[4,7],[12,4]]
        },
        {
            start: [13, 1], goal: [1, 9],
            walls: [[2,2],[3,2],[4,2],[4,3],[4,4],[7,1],[7,2],[7,3],[9,5],[10,5],[11,5],[2,7],[3,7],[4,7],[8,8],[9,8],[10,8]],
            hazards: [[6,5],[7,5],[12,7],[5,9],[1,4]]
        },
        {
            start: [1, 1], goal: [13, 9],
            walls: [[2,3],[3,3],[4,3],[6,1],[6,2],[6,3],[8,5],[9,5],[10,5],[3,7],[4,7],[5,7],[11,2],[11,3],[11,4],[7,9],[8,9]],
            hazards: [[4,1],[9,2],[10,2],[1,6],[6,6],[12,8],[2,9]]
        }
    ];

    const $ = (id) => document.getElementById(id);
    const state = {
        level: 0,
        score: 0,
        best: readBestScore(),
        elapsed: 0,
        gravity: 'down',
        mode: 'ready',
        ball: { x: 0, y: 0, radius: 11 },
        lastFrame: 0
    };

    function readBestScore() {
        try { return Number(localStorage.getItem('gravity-grid-best')) || 0; }
        catch { return 0; }
    }

    function saveBestScore() {
        if (state.score <= state.best) return;
        state.best = state.score;
        try { localStorage.setItem('gravity-grid-best', String(state.best)); }
        catch { /* The game remains playable when storage is disabled. */ }
    }

    function currentLevel() { return levels[state.level]; }
    function centerOf(tile) { return { x: tile[0] * TILE + TILE / 2, y: tile[1] * TILE + TILE / 2 }; }

    function loadLevel() {
        const start = centerOf(currentLevel().start);
        state.ball = { ...start, radius: 11 };
        state.gravity = 'down';
        updateHUD();
        draw();
    }

    function setMode(mode, message, buttonText) {
        state.mode = mode;
        $('message').textContent = message;
        $('startBtn').innerHTML = `${buttonText} <span aria-hidden="true">→</span>`;
        $('pauseBtn').disabled = mode !== 'playing' && mode !== 'paused';
        $('pauseBtn').textContent = mode === 'paused' ? 'Resume' : 'Pause';
        updateDirectionButtons();
    }

    function updateHUD() {
        $('level').innerHTML = `${String(state.level + 1).padStart(2, '0')} <small>/ ${String(levels.length).padStart(2, '0')}</small>`;
        $('score').textContent = String(state.score).padStart(4, '0');
        $('bestScore').textContent = String(state.best).padStart(4, '0');
        const seconds = Math.floor(state.elapsed);
        $('timer').textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
        $('gravityLabel').textContent = DIRECTIONS[state.gravity].label;
        document.querySelector('.gravity-indicator').dataset.direction = state.gravity;
    }

    function updateDirectionButtons() {
        document.querySelectorAll('[data-direction]').forEach((button) => {
            button.setAttribute('aria-pressed', String(button.dataset.direction === state.gravity));
        });
    }

    function changeGravity(direction) {
        if (!DIRECTIONS[direction] || (state.mode !== 'playing' && state.mode !== 'ready')) return;
        state.gravity = direction;
        updateHUD();
        updateDirectionButtons();
    }

    function isWall(column, row) {
        if (column < 0 || row < 0 || column >= COLS || row >= ROWS) return true;
        return currentLevel().walls.some(([x, y]) => x === column && y === row);
    }

    function circleHitsTile(x, y, tile) {
        const left = tile[0] * TILE;
        const top = tile[1] * TILE;
        const nearestX = Math.max(left, Math.min(x, left + TILE));
        const nearestY = Math.max(top, Math.min(y, top + TILE));
        return Math.hypot(x - nearestX, y - nearestY) < state.ball.radius;
    }

    function updateBall(delta) {
        const direction = DIRECTIONS[state.gravity];
        const nextX = state.ball.x + direction.x * SPEED * delta;
        const nextY = state.ball.y + direction.y * SPEED * delta;
        const hitWall = currentLevel().walls.some((tile) => circleHitsTile(nextX, nextY, tile));
        const hitEdge = nextX < state.ball.radius || nextY < state.ball.radius || nextX > canvas.width - state.ball.radius || nextY > canvas.height - state.ball.radius;

        if (!hitWall && !hitEdge) {
            state.ball.x = nextX;
            state.ball.y = nextY;
        }

        const column = Math.floor(state.ball.x / TILE);
        const row = Math.floor(state.ball.y / TILE);
        if (currentLevel().hazards.some(([x, y]) => x === column && y === row)) {
            setMode('lost', 'Oof, that was a hot one. Give it another try!', 'Try again');
            return;
        }

        const goal = centerOf(currentLevel().goal);
        if (Math.hypot(state.ball.x - goal.x, state.ball.y - goal.y) < 20) {
            state.score += 100 + Math.max(0, 60 - Math.floor(state.elapsed));
            saveBestScore();
            updateHUD();
            if (state.level === levels.length - 1) {
                setMode('won', `You cleared every grid! Final score: ${state.score}.`, 'Play again');
            } else {
                setMode('levelComplete', 'Portal found! Ready for the next grid?', 'Next level');
            }
        }
    }

    function roundedRect(x, y, width, height, radius) {
        ctx.beginPath();
        ctx.roundRect(x, y, width, height, radius);
    }

    function drawGrid() {
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        gradient.addColorStop(0, '#101a31');
        gradient.addColorStop(1, '#13223b');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = 'rgba(125, 157, 202, .10)';
        ctx.lineWidth = 1;
        for (let x = 0; x <= canvas.width; x += TILE) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
        }
        for (let y = 0; y <= canvas.height; y += TILE) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
        }
    }

    function drawWalls() {
        currentLevel().walls.forEach(([column, row]) => {
            const x = column * TILE; const y = row * TILE;
            const gradient = ctx.createLinearGradient(x, y, x + TILE, y + TILE);
            gradient.addColorStop(0, '#435879'); gradient.addColorStop(1, '#293b58');
            ctx.fillStyle = gradient;
            roundedRect(x + 3, y + 3, TILE - 6, TILE - 6, 7); ctx.fill();
            ctx.strokeStyle = 'rgba(177, 201, 235, .13)'; ctx.stroke();
        });
    }

    function drawHazards() {
        currentLevel().hazards.forEach(([column, row]) => {
            const x = column * TILE; const y = row * TILE;
            ctx.fillStyle = 'rgba(255, 91, 112, .13)';
            roundedRect(x + 3, y + 3, TILE - 6, TILE - 6, 7); ctx.fill();
            ctx.strokeStyle = 'rgba(255, 107, 125, .5)'; ctx.stroke();
            ctx.fillStyle = '#ff7184'; ctx.font = 'bold 19px system-ui';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('×', x + TILE / 2, y + TILE / 2 + 1);
        });
    }

    function drawGoal() {
        const goal = centerOf(currentLevel().goal);
        ctx.save();
        ctx.shadowColor = '#69f0b4'; ctx.shadowBlur = 20;
        ctx.beginPath(); ctx.arc(goal.x, goal.y, 14, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(105, 240, 180, .2)'; ctx.fill();
        ctx.shadowBlur = 0;
        ctx.lineWidth = 3; ctx.strokeStyle = '#69f0b4'; ctx.stroke();
        ctx.beginPath(); ctx.arc(goal.x, goal.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#baffdf'; ctx.fill();
        ctx.restore();
    }

    function drawBall() {
        const { x, y, radius } = state.ball;
        ctx.save();
        ctx.shadowColor = '#8faeff'; ctx.shadowBlur = 18;
        const gradient = ctx.createRadialGradient(x - 4, y - 5, 2, x, y, radius + 2);
        gradient.addColorStop(0, '#f2f5ff'); gradient.addColorStop(.35, '#a8bbff'); gradient.addColorStop(1, '#6685f5');
        ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = gradient; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.stroke();
        ctx.restore();
    }

    function draw() {
        drawGrid(); drawWalls(); drawHazards(); drawGoal(); drawBall();
        if (state.mode === 'paused') {
            ctx.fillStyle = 'rgba(8, 15, 29, .68)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#fff'; ctx.font = '700 28px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('PAUSED', canvas.width / 2, canvas.height / 2);
        }
    }

    function frame(timestamp) {
        if (state.mode === 'playing') {
            const delta = state.lastFrame ? Math.min((timestamp - state.lastFrame) / 1000, 0.04) : 0;
            state.elapsed += delta;
            updateBall(delta);
            updateHUD();
        }
        state.lastFrame = timestamp;
        draw();
        requestAnimationFrame(frame);
    }

    function beginGame() {
        if (state.mode === 'levelComplete') {
            state.level += 1;
            loadLevel();
        } else if (state.mode === 'lost' || state.mode === 'won') {
            state.level = 0; state.score = 0; state.elapsed = 0;
            loadLevel();
        }
        setMode('playing', 'Nice and easy — find a route to the glowing portal.', 'Start game');
        state.lastFrame = performance.now();
    }

    function togglePause() {
        if (state.mode === 'playing') setMode('paused', 'Take your time. The grid will wait.', 'Resume');
        else if (state.mode === 'paused') {
            setMode('playing', 'Back in the grid. Find that portal!', 'Start game');
            state.lastFrame = performance.now();
        }
    }

    function restartGame() {
        state.level = 0; state.score = 0; state.elapsed = 0; state.lastFrame = 0;
        loadLevel();
        setMode('ready', 'Fresh grid, fresh start. You’ve got this.', 'Start game');
        updateHUD();
    }

    document.querySelectorAll('[data-direction]').forEach((button) => {
        button.addEventListener('click', () => changeGravity(button.dataset.direction));
    });
    $('startBtn').addEventListener('click', beginGame);
    $('pauseBtn').addEventListener('click', togglePause);
    $('restartBtn').addEventListener('click', restartGame);

    document.addEventListener('keydown', (event) => {
        const key = event.key.toLowerCase();
        const keys = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' };
        if (keys[key]) {
            event.preventDefault();
            changeGravity(keys[key]);
        } else if (key === ' ' || key === 'escape') {
            if (state.mode === 'playing' || state.mode === 'paused') {
                event.preventDefault(); togglePause();
            }
        }
    });

    loadLevel();
    updateHUD();
    updateDirectionButtons();
    requestAnimationFrame(frame);
})();
