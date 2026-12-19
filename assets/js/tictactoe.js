(() => {
  const root = document.querySelector(".tictactoe");
  const cells = [...root.querySelectorAll(".cell")];
  const status = root.querySelector(".status");
  const again = root.querySelector(".again");
  const NAMES = { x: "Martin", o: "Cathy" };
  const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

  let board, turn, you, over, timer;

  const other = (side) => (side === "x" ? "o" : "x");
  const open = (b) => b.flatMap((v, i) => (v ? [] : [i]));
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const winningLine = (b) => LINES.find(([p, q, r]) => b[p] && b[p] === b[q] && b[p] === b[r]);

  // Score of the position for `side`, who moves next. Quick wins score higher.
  function score(b, side) {
    if (winningLine(b)) return -1 - open(b).length;
    const moves = open(b);
    if (!moves.length) return 0;
    return Math.max(...moves.map((i) => -score(b.with(i, side), other(side))));
  }

  function bestMoves(b, side) {
    const scored = open(b).map((i) => [i, -score(b.with(i, side), other(side))]);
    const top = Math.max(...scored.map(([, s]) => s));
    return scored.filter(([, s]) => s === top).map(([i]) => i);
  }

  // Cathy never makes a mistake. Martin takes a win when he sees one, but his
  // mind wanders the rest of the time.
  function chooseMove(side) {
    if (side === "o" || Math.random() < 0.5) return pick(bestMoves(board, side));
    const win = open(board).find((i) => winningLine(board.with(i, side)));
    return win ?? pick(open(board));
  }

  function place(i) {
    board[i] = turn;
    const cell = cells[i];
    cell.append(root.querySelector(`template[data-mark=${turn}]`).content.cloneNode(true));
    cell.classList.add(turn);
    cell.setAttribute("aria-label", cell.getAttribute("aria-label").replace("empty", NAMES[turn]));

    const line = winningLine(board);
    if (line || !open(board).length) return finish(line);
    turn = other(turn);
    next();
  }

  function finish(line) {
    over = true;
    line?.forEach((i) => cells[i].classList.add("won"));
    root.classList.add("over");
    again.textContent = "Play again";
    if (!line) status.textContent = "A tie. Nobody has to do the dishes.";
    else if (turn === you) status.textContent = `You beat ${NAMES[turn]}!`;
    else status.textContent = `${NAMES[turn]} wins this one.`;
  }

  function next() {
    if (turn === you) {
      status.textContent = "Your move.";
      return;
    }
    status.textContent = `${NAMES[turn]} is thinking…`;
    timer = setTimeout(() => place(chooseMove(turn)), 650);
  }

  function start() {
    clearTimeout(timer);
    board = Array(9).fill(null);
    turn = "x";
    over = false;
    you = root.querySelector("input[name=side]:checked").value;
    root.classList.remove("over");
    again.textContent = "Start over";
    cells.forEach((cell, i) => {
      cell.replaceChildren();
      cell.classList.remove("x", "o", "won");
      cell.setAttribute("aria-label", `Row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}, empty`);
    });
    next();
  }

  cells.forEach((cell, i) => cell.addEventListener("click", () => {
    if (!over && turn === you && !board[i]) place(i);
  }));
  root.querySelectorAll("input[name=side]").forEach((input) => input.addEventListener("change", start));
  again.addEventListener("click", start);
  start();
})();
