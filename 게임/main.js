const COLS = 17;
const ROWS = 10;
const GAME_DURATION = 120; // 120 seconds

let board = [];
let score = 0;
let timeLeft = GAME_DURATION;
let timerInterval = null;
let isDragging = false;

let startCell = null;
let currentCell = null;
let selectedCells = [];

const dom = {
    startScreen: document.getElementById('start-screen'),
    gameScreen: document.getElementById('game-screen'),
    endScreen: document.getElementById('end-screen'),
    board: document.getElementById('game-board'),
    selectionBox: document.getElementById('selection-box'),
    score: document.getElementById('score'),
    timer: document.getElementById('timer'),
    finalScore: document.getElementById('final-score'),
    startBtn: document.getElementById('start-btn'),
    restartBtn: document.getElementById('restart-btn'),
    timerBox: document.querySelector('.timer-box')
};

function init() {
    dom.startBtn.addEventListener('click', startGame);
    dom.restartBtn.addEventListener('click', startGame);

    // Mouse and touch bindings
    dom.board.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('mousemove', handlePointerMove);
    document.addEventListener('mouseup', handlePointerUp);

    dom.board.addEventListener('touchstart', handlePointerDown, { passive: false });
    document.addEventListener('touchmove', handlePointerMove, { passive: false });
    document.addEventListener('touchend', handlePointerUp);
    document.addEventListener('touchcancel', handlePointerUp);
}

function startGame() {
    score = 0;
    timeLeft = GAME_DURATION;
    board = [];
    selectedCells = [];
    isDragging = false;
    
    dom.score.textContent = score;
    dom.timer.textContent = timeLeft;
    dom.timerBox.classList.remove('timer-warn');
    
    dom.startScreen.classList.remove('active');
    dom.endScreen.classList.remove('active');
    dom.gameScreen.classList.add('active');

    generateBoard();
    
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(updateTimer, 1000);
}

function generateBoard() {
    dom.board.innerHTML = '';
    
    for (let r = 0; r < ROWS; r++) {
        let row = [];
        for (let c = 0; c < COLS; c++) {
            const num = Math.floor(Math.random() * 9) + 1;
            
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.textContent = num;
            cell.dataset.r = r;
            cell.dataset.c = c;
            
            // Pop in animation delay
            cell.style.animationDelay = `${Math.random() * 0.3}s`;
            cell.classList.add('appear');
            
            // Allow clicking to implicitly start drag on cell
            cell.ondragstart = () => false;
            
            dom.board.appendChild(cell);
            
            row.push({
                val: num,
                el: cell,
                popped: false
            });
        }
        board.push(row);
    }
}

function updateTimer() {
    timeLeft--;
    dom.timer.textContent = timeLeft;
    
    if (timeLeft <= 10) {
        dom.timerBox.classList.add('timer-warn');
    }
    
    if (timeLeft <= 0) {
        endGame();
    }
}

function endGame() {
    clearInterval(timerInterval);
    dom.gameScreen.classList.remove('active');
    dom.endScreen.classList.add('active');
    dom.finalScore.textContent = score;
    isDragging = false;
    hideSelectionBox();
}

function getPointerPos(e) {
    if (e.touches && e.touches.length > 0) {
        return { clientX: e.touches[0].clientX, clientY: e.touches[0].clientY };
    }
    return { clientX: e.clientX, clientY: e.clientY };
}

function getCellFromCoordinates(x, y) {
    // Avoid using document.elementFromPoint alone due to selection-box covering cells occasionally
    // We temporally disable pointer events on selection box via CSS
    const el = document.elementFromPoint(x, y);
    if (!el || !el.classList.contains('cell')) return null;
    
    const r = parseInt(el.dataset.r);
    const c = parseInt(el.dataset.c);
    if (isNaN(r) || isNaN(c)) return null;
    return { r, c, el };
}

function handlePointerDown(e) {
    if (!dom.gameScreen.classList.contains('active')) return;
    
    const pos = getPointerPos(e);
    const cell = getCellFromCoordinates(pos.clientX, pos.clientY);
    
    if (cell && !board[cell.r][cell.c].popped) {
        isDragging = true;
        startCell = cell;
        currentCell = cell;
        
        clearSelectionClasses();
        updateSelectionBox();
        if (e.type !== 'touchstart') {
            e.preventDefault();
        }
    }
}

function handlePointerMove(e) {
    if (!isDragging) return;
    if (e.type === 'touchmove') {
        e.preventDefault(); // Prevents scrolling on mobile
    }
    
    const pos = getPointerPos(e);
    
    // 계산식을 통해 마우스가 보드 영역을 벗어나도 가장 가까운 칸으로 인식하게 함 
    const boardRect = dom.board.getBoundingClientRect();
    const relX = pos.clientX - boardRect.left;
    const relY = pos.clientY - boardRect.top;
    
    let c = Math.floor(relX / 39); // 36px cell + 3px gap
    let r = Math.floor(relY / 39);
    
    c = Math.max(0, Math.min(COLS - 1, c));
    r = Math.max(0, Math.min(ROWS - 1, r));
    
    if (r !== currentCell.r || c !== currentCell.c) {
        currentCell = { r, c, el: board[r][c].el };
        updateSelectionBox();
    }
}

function handlePointerUp(e) {
    if (!isDragging) return;
    isDragging = false;
    
    hideSelectionBox();
    checkIfTen();
    clearSelectionClasses();
    startCell = null;
    currentCell = null;
}

function updateSelectionBox() {
    if (!startCell || !currentCell) return;
    
    const minR = Math.min(startCell.r, currentCell.r);
    const maxR = Math.max(startCell.r, currentCell.r);
    const minC = Math.min(startCell.c, currentCell.c);
    const maxC = Math.max(startCell.c, currentCell.c);
    
    const startEl = board[minR][minC].el;
    const endEl = board[maxR][maxC].el;
    
    const containerRect = dom.board.parentElement.getBoundingClientRect();
    const startRect = startEl.getBoundingClientRect();
    const endRect = endEl.getBoundingClientRect();
    
    // Calculate relative to the offset parent (.board-container), accounting for its 1px border
    const top = startRect.top - containerRect.top - 1;
    const left = startRect.left - containerRect.left - 1;
    const width = endRect.right - startRect.left;
    const height = endRect.bottom - startRect.top;
    
    dom.selectionBox.style.display = 'block';
    dom.selectionBox.style.top = `${top}px`;
    dom.selectionBox.style.left = `${left}px`;
    dom.selectionBox.style.width = `${width}px`;
    dom.selectionBox.style.height = `${height}px`;
    
    clearSelectionClasses();
    selectedCells = [];
    
    for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
            const cellData = board[r][c];
            if (!cellData.popped) {
                selectedCells.push(cellData);
                cellData.el.classList.add('selected');
            }
        }
    }
}

function clearSelectionClasses() {
    selectedCells.forEach(cell => cell.el.classList.remove('selected'));
}

function hideSelectionBox() {
    dom.selectionBox.style.display = 'none';
}

function checkIfTen() {
    if (selectedCells.length === 0) return;
    
    let sum = 0;
    for (const cell of selectedCells) {
        sum += cell.val;
    }
    
    if (sum === 10) {
        // Success
        let pointsEarned = selectedCells.length;
        score += pointsEarned;
        dom.score.textContent = score;
        
        for (const cell of selectedCells) {
            cell.popped = true;
            cell.el.classList.remove('appear');
            cell.el.classList.add('explode');
            createBurst(cell.el);
        }
    }
}

function createBurst(el) {
    const rect = el.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    // 키위 과육이 터지는 느낌의 파티클 8개 생성
    for (let i = 0; i < 8; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        document.body.appendChild(particle);
        
        // 랜덤한 각도(360도) 와 거리 설정
        const angle = Math.random() * Math.PI * 2;
        const velocity = 35 + Math.random() * 45; 
        const tx = Math.cos(angle) * velocity;
        const ty = Math.sin(angle) * velocity;
        
        particle.style.left = `${centerX}px`;
        particle.style.top = `${centerY}px`;
        // 키위 안쪽 노란색과 과육 초록색 혼합
        particle.style.backgroundColor = Math.random() > 0.4 ? '#84cc16' : '#fef08a';
        
        // Web Animations API로 부채꼴/원형으로 흩어지는 애니메이션
        particle.animate([
            { transform: 'translate(-50%, -50%) scale(1.5)', opacity: 1 },
            { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(0)`, opacity: 0 }
        ], {
            duration: 400 + Math.random() * 200,
            easing: 'cubic-bezier(0.15, 0.9, 0.3, 1)'
        }).onfinish = () => particle.remove();
    }
}

document.addEventListener('DOMContentLoaded', init);
