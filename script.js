let pieces = ["bb", "bk", "bn", "bp", "bq", "br", "wb", "wk", "wn", "wp", "wq", "wr"];
let elements = document.querySelectorAll(".piece");
let board = [
    ["wr", "wn", "wb", "wq", "wk", "wb", "wn", "wr"],
    ["wp", "wp", "wp", "wp", "wp", "wp", "wp", "wp"],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    ["bp", "bp", "bp", "bp", "bp", "bp", "bp", "bp"],
    ["br", "bn", "bb", "bq", "bk", "bb", "bn", "br"]
];
let currentTurn = "white";
let gameOver = false;
const pieceSymbols = {
  wp: "♙",
  wr: "♖",
  wn: "♘",
  wb: "♗",
  wq: "♕",
  wk: "♔",
  bp: "♟︎",
  br: "♜",
  bn: "♞",
  bb: "♝",
  bq: "♛",
  bk: "♚"
};
let moveHistory = [];
const moveSound = new Audio("./assets/sounds/move.mp3");
const captureSound = new Audio("./assets/sounds/capture.mp3");
const undoSound = new Audio("./assets/sounds/undo.mp3");

for (let i = 0; i < elements.length; i++) {
    for (let y = 0; y < pieces.length; y++) {
        if (elements[i].classList.contains(pieces[y])) {
            elements[i].style.backgroundImage = `url("./assets/${pieces[y]}.png")`;
            break;
        }
    }
}
const styleSheet = document.getElementById('chessStyles');
let css = '';

for (let row = 1; row <= 8; row++) {
    for (let col = 1; col <= 8; col++) {
        const x = (col - 1) * 100;
        const y = (8 - row) * 100;
        css += `.square-${row}${col} { transform: translate(${x}%, ${y}%); }\n`;
    }
}

styleSheet.textContent = css;

function hoverPiece(elements, element) {
    let isLight = element.classList.contains("piece-hover-light");
    let isDark = element.classList.contains("piece-hover-dark");
    elements.forEach(el => el.classList.remove("piece-hover-light", "piece-hover-dark"))
    if (isLight || isDark) return;
    const squareClass = Array.from(element.classList).find(c => c.startsWith('square-'));

    if (squareClass) {
        const numPart = squareClass.split('-')[1];

        const row = parseInt(numPart.charAt(0));
        const col = parseInt(numPart.charAt(1));

        const bothEven = row % 2 === 0 && col % 2 === 0;
        const bothOdd = row % 2 !== 0 && col % 2 !== 0;

        if (bothEven || bothOdd) {
            element.classList.add("piece-hover-light");
        } else {
            element.classList.add("piece-hover-dark");
        }
    }
}

const pieceDirections = {
    king: [
        [1, 0], [-1, 0], [0, 1], [0, -1],
        [1, 1], [1, -1], [-1, 1], [-1, -1]
    ],

    queen: [
        [1, 0], [-1, 0], [0, 1], [0, -1],
        [1, 1], [1, -1], [-1, 1], [-1, -1]
    ],

    rook: [
        [1, 0], [-1, 0], [0, 1], [0, -1]
    ],

    bishop: [
        [1, 1], [1, -1], [-1, 1], [-1, -1]
    ],

    knight: [
        [2, 1], [1, 2], [-1, 2], [-2, 1],
        [-2, -1], [-1, -2], [1, -2], [2, -1]
    ],

    pawnWhite: {
        move: [[0, 1]],
        capture: [[1, 1], [-1, 1]]
    },

    pawnBlack: {
        move: [[0, -1]],
        capture: [[1, -1], [-1, -1]]
    }
};

function getPossibleMoves(board, x, y) {
    if (x < 1 || x > 8 || y < 1 || y > 8) return [];

    const piece = board[x - 1][y - 1];
    if (!piece) return [];

    const color = piece[0] === "w" ? "white" : "black";
    const type = piece[1];

    const pieceName = {
        p: color === "white" ? "pawnWhite" : "pawnBlack",
        r: "rook",
        n: "knight",
        b: "bishop",
        q: "queen",
        k: "king"
    }[type];

    let directions = pieceDirections[pieceName];
    let moves = [];

    // 🟨 Pawn handling
    if (pieceName.includes("pawn")) {
        const moveDirs = directions.move;
        const captureDirs = directions.capture;

        // forward moves
        for (const [dx, dy] of moveDirs) {
            let nx = x + (color === "white" ? dy : -dy); // vertical
            let ny = y + dx; // horizontal

            if (nx >= 1 && nx <= 8 && ny >= 1 && ny <= 8 && !board[nx - 1][ny - 1]) {
                moves.push([nx, ny]);

                // ✅ handle first double move safely
                const startRow = color === "white" ? 2 : 7;
                const nx2 = x + (color === "white" ? 2 * dy : -2 * dy);

                if (
                    x === startRow &&
                    nx2 >= 1 && nx2 <= 8 &&
                    !board[nx2 - 1][ny - 1]
                ) {
                    moves.push([nx2, ny]);
                }
            }
        }

        // capture moves
        for (const [dx, dy] of captureDirs) {
            let nx = x + (color === "white" ? dy : -dy);
            let ny = y + dx;

            if (nx >= 1 && nx <= 8 && ny >= 1 && ny <= 8) {
                const target = board[nx - 1][ny - 1];
                if (target && target[0] !== piece[0]) moves.push([nx, ny]);
            }
        }

        return moves;
    }

    // 🟩 Other pieces
    for (const [dx, dy] of directions) {
        let nx = x + dx;
        let ny = y + dy;

        while (nx >= 1 && nx <= 8 && ny >= 1 && ny <= 8) {
            const target = board[nx - 1][ny - 1];
            if (!target) {
                moves.push([nx, ny]);
            } else {
                if (target[0] !== piece[0]) moves.push([nx, ny]);
                break;
            }

            if (!["rook", "bishop", "queen"].includes(pieceName)) break;
            nx += dx;
            ny += dy;
        }
    }

    return moves;
}


let boardElement = document.querySelector(".pieces");
let activeHints = [];
let selectedPiece = null;

function clearHints() {
    activeHints.forEach(hint => hint.remove());
    activeHints = [];
}

function onlyKingsLeft() {
    let count = 0;
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const piece = board[row][col];
            if (piece && piece[1] !== "k") return false;
            if (piece) count++;
        }
    }
    return count === 2; // both kings only
}

function endGame(message) {
    alert(message);
    gameOver = true;
    return true;
}

function checkGameEnd() {
    if (gameOver) return true;

    let whiteKingAlive = false;
    let blackKingAlive = false;
    let whiteHasMoves = false;
    let blackHasMoves = false;

// ✅ Scan board once to gather all info
for (let row = 1; row <= 8; row++) {
    for (let col = 1; col <= 8; col++) {
        const piece = board[row - 1][col - 1];
        if (!piece) continue;

        const color = piece[0] === "w" ? "white" : "black";
        const type = piece[1];

        // Check for kings
        if (type === "k") {
            if (color === "white") whiteKingAlive = true;
            else blackKingAlive = true;
        }

        // Skip move generation if already found moves
        if ((color === "white" && whiteHasMoves) || (color === "black" && blackHasMoves))
            continue;

        // Check if this piece has valid moves
        const moves = getPossibleMoves(board, row, col);
        if (moves.length > 0) {
            if (color === "white") whiteHasMoves = true;
            else blackHasMoves = true;
        }
    }
}

// 🎯 Evaluate all endgame scenarios in order of importance

// 1️⃣ King captured — immediate win/loss
if (!blackKingAlive) return endGame("🎉 You win! Black king captured!");
if (!whiteKingAlive) return endGame("💀 You lose! White king captured!");

// 2️⃣ Stalemate — no legal moves left but king still alive
if (!blackHasMoves) return endGame("🧩 Draw! Black has no moves (stalemate).");
if (!whiteHasMoves) return endGame("🧩 Draw! You have no moves (stalemate).");

// 3️⃣ Draw — only kings remain
if (onlyKingsLeft()) return endGame("🤝 Draw! Only kings remain.");

// Game continues
return false;
}


function checkForCheck(board, color) {
// Find the king’s position
let kingPos = null;
for (let row = 1; row <= 8; row++) {
for (let col = 1; col <= 8; col++) {
const piece = board[row - 1][col - 1];
if (piece === (color === "white" ? "wk" : "bk")) {
kingPos = [row, col];
break;
}
}
if (kingPos) break;
}

if (!kingPos) return false; // king missing (captured)

// Check if any opponent move can hit the king
const opponent = color === "white" ? "b" : "w";
for (let row = 1; row <= 8; row++) {
for (let col = 1; col <= 8; col++) {
const piece = board[row - 1][col - 1];
if (!piece || piece[0] !== opponent) continue;

     const moves = getPossibleMoves(board, row, col);
     if (moves.some(([r, c]) => r === kingPos[0] && c === kingPos[1])) {
         return true; // an opponent piece attacks your king
     }
 }
}

return false;
}

function checkForCheckmate(board, color) {
// If not in check → cannot be checkmate
if (!checkForCheck(board, color)) return false;

// Try all possible moves of that color
for (let row = 1; row <= 8; row++) {
for (let col = 1; col <= 8; col++) {
const piece = board[row - 1][col - 1];
if (!piece || (color === "white" ? piece[0] !== "w" : piece[0] !== "b"))
continue;

     const moves = getPossibleMoves(board, row, col);

     for (const [newRow, newCol] of moves) {
         // Simulate move
         const backup = JSON.parse(JSON.stringify(board));
         const movingPiece = board[row - 1][col - 1];
         const captured = board[newRow - 1][newCol - 1];

         board[row - 1][col - 1] = null;
         board[newRow - 1][newCol - 1] = movingPiece;

         const stillInCheck = checkForCheck(board, color);

         // Restore board
         board[row - 1][col - 1] = movingPiece;
         board[newRow - 1][newCol - 1] = captured;

         if (!stillInCheck) return false; // Found at least one escape
     }
 }

}
// No legal escape found → checkmate
return true;
}


let moveCount = 1;
function logMove(piece, fromRow, fromCol, toRow, toCol, capturedPiece = null, isCheck = false, isMate = false) {
  const movesList = document.getElementById("movesList");
  if (!movesList) return;

  const color = piece[0] === "w" ? "White" : "Black";
  const fromSquare = String.fromCharCode(96 + fromCol) + fromRow;
  const toSquare = String.fromCharCode(96 + toCol) + toRow;

  const pieceSymbol = pieceSymbols[piece] || "?";

  // ♟ add capture mark and suffix
  let moveText = `${pieceSymbol}`;
  moveText += capturedPiece ? `x${toSquare}` : ` ${toSquare}`;
  if (isMate) moveText += "#";
  else if (isCheck) moveText += "+";

  if (color === "White") {
    const rowDiv = document.createElement("div");
    rowDiv.classList.add("move-row");
    rowDiv.innerHTML = `${moveCount}. <strong>${moveText}</strong>`;
    movesList.appendChild(rowDiv);
  } else {
    const rows = movesList.querySelectorAll(".move-row");
    const lastRow = rows[rows.length - 1];
    if (lastRow) {
      lastRow.innerHTML += ` &nbsp;&nbsp; <strong>${moveText}</strong>`;
    }
    moveCount++;
  }

  movesList.scrollTop = movesList.scrollHeight;
}

function movePiece(fromRow, fromCol, toRow, toCol) {
    if(checkGameEnd()) return;
    const isCheck = checkForCheck(board, "white");
    const isMate = checkForCheckmate(board, "white");
    if(isMate) endGame("You Lose! The king is in CheckMate.")
        else if(isCheck) alert("The king is in Check.")
    
    // Save current board state before move
    moveHistory.push(JSON.parse(JSON.stringify(board)));
    const piece = board[fromRow - 1][fromCol - 1];
    board[fromRow - 1][fromCol - 1] = null;
    const captured = board[toRow - 1][toCol - 1];
    board[toRow - 1][toCol - 1] = piece;

    if (captured === "bk") {
        alert("🎉 You win! Black king captured!");
        gameOver = true;
        return;
    } else if (captured === "wk") {
        alert("💀 You lose! White king captured!");
        gameOver = true;
        return;
    }

    // Remove captured piece (if exists)
    const existingPiece = Array.from(document.querySelectorAll(".piece"))
        .find(el => el.classList.contains(`square-${toRow}${toCol}`) && el.style.backgroundImage);
    if (existingPiece) existingPiece.remove();

    // Find moving piece element
    const fromSquareClass = `square-${fromRow}${fromCol}`;
    const pieceElement = Array.from(document.querySelectorAll(".piece"))
        .find(el => el.classList.contains(fromSquareClass) && el.style.backgroundImage);

    if (!pieceElement) return;

    pieceElement.classList.remove(fromSquareClass);
    pieceElement.classList.add(`square-${toRow}${toCol}`);

    if (captured != null) captureSound.play();
    else moveSound.play();

    clearHints();
    elements.forEach(el => el.classList.remove("piece-hover-light", "piece-hover-dark"));
    selectedPiece = null;
    logMove(piece, fromRow, fromCol, toRow, toCol, captured, isCheck, isMate);
    if (isMate) endGame("🏁 Checkmate! You win!");
    else if (isCheck) alert("⚠️ Black is in check!");

     // Switch turns
    currentTurn = currentTurn === "white" ? "black" : "white";

    // If it's now black's turn, make bot move
    if (currentTurn === "black") {
        if (!gameOver) setTimeout(botMove, 500); // small delay for realism
    }
}

function botMove() {
    if(checkGameEnd()) return;
    let allMoves = [];

    // Collect all black moves
    for (let row = 1; row <= 8; row++) {
        for (let col = 1; col <= 8; col++) {
            const piece = board[row - 1][col - 1];
            if (piece && piece[0] === "b") {
                const moves = getPossibleMoves(board, row, col)
                    .filter(([nx, ny]) => {
                        // Ensure destination is valid
                        return nx >= 1 && nx <= 8 && ny >= 1 && ny <= 8;
                    });

                if (moves.length > 0) {
                    allMoves.push({ from: [row, col], moves });
                }
            }
        }
    }

    if (allMoves.length === 0) {
        return;
    }

    // Pick a random piece and random move
    const randomPiece = allMoves[Math.floor(Math.random() * allMoves.length)];
    const randomMove = randomPiece.moves[Math.floor(Math.random() * randomPiece.moves.length)];

    const [fromRow, fromCol] = randomPiece.from;
    const [toRow, toCol] = randomMove;

    movePiece(fromRow, fromCol, toRow, toCol);
}

function showHints(element) {
    const squareClass = Array.from(element.classList).find(c => c.startsWith('square-'));

    if (!squareClass) return;
    const numPart = squareClass.split('-')[1];

    const row = parseInt(numPart.charAt(0));
    const col = parseInt(numPart.charAt(1));

    if (selectedPiece === element) {
        clearHints();
        selectedPiece = null;
        return;
    }

    clearHints();
    selectedPiece = element;
    const moves = getPossibleMoves(board, row, col)

    if (moves.length === 0) return;

    moves.forEach(([nx, ny]) => {
        const hint = document.createElement("div");
        hint.classList.add("piece");
        hint.classList.add(`square-${nx}${ny}`)

        const circle = document.createElement("div");
        circle.classList.add("move-hint")
        hint.appendChild(circle);

    hint.addEventListener("click", (e) => {
        e.stopPropagation();
        const squareClass = Array.from(selectedPiece.classList).find(c => c.startsWith("square-"));
        if (!squareClass) return;

        const numPart = squareClass.split('-')[1];
        const fromRow = parseInt(numPart.charAt(0));
        const fromCol = parseInt(numPart.charAt(1));

        movePiece(fromRow, fromCol, nx, ny);
    });

        boardElement.appendChild(hint);
        activeHints.push(hint);
    });
}

function undoLastMove() {
if (moveHistory.length < 2) return alert("No moves to undo!");

// Restore last board state
moveHistory.pop();
board = moveHistory.pop();
moveCount--;

// Clear the entire board in DOM
document.querySelectorAll(".piece").forEach(el => el.remove());

// Recreate pieces from restored board
for (let row = 1; row <= 8; row++) {
    for (let col = 1; col <= 8; col++) {
        const piece = board[row - 1][col - 1];
        if (!piece) continue;

        const pieceElement = document.createElement("div");
        pieceElement.classList.add("piece", piece, `square-${row}${col}`);
        pieceElement.style.backgroundImage = `url("./assets/${piece}.png")`;

        document.querySelector(".pieces").appendChild(pieceElement);
    }
}

// Refresh elements and event listeners
elements = document.querySelectorAll(".piece");
elements.forEach(element => {
    element.addEventListener("click", () => {
        const pieceClass = Array.from(element.classList).find(c => pieces.includes(c));
        if (pieceClass && pieceClass.startsWith("b")) return; // prevent controlling black
        hoverPiece(elements, element);
        showHints(element);
    });
});

const moveContainer = document.getElementById("movesList");
if (moveContainer && moveContainer.children.length > 0) {
    // Remove the last move (or both if you want to undo a full turn)
    moveContainer.removeChild(moveContainer.lastElementChild);
}
clearHints();
selectedPiece = null;


}

function resetGame() {
  document.getElementById("movesList").innerHTML = "";
  moveCount = 1;
}

elements.forEach(element => {
    element.addEventListener("click", () => {
        if (gameOver) return;
        const pieceClass = Array.from(element.classList).find(c => pieces.includes(c));
        if (pieceClass && pieceClass.startsWith("b")) return;

        hoverPiece(elements, element);
        showHints(element);
    });
});

document.addEventListener("click", (e) => {
    // if the click target is NOT a piece
    if (!e.target.classList.contains("piece")) {
        clearHints();
        selectedPiece = null;

        // remove hover highlight classes
        elements.forEach(el => el.classList.remove("piece-hover-light", "piece-hover-dark"));
    }
});

document.getElementById("undo").addEventListener("click", undoLastMove);