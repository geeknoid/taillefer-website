(() => {
  const root = document.querySelector(".tictactoe");
  const cells = [...root.querySelectorAll(".cell")];
  const status = root.querySelector(".status");
  const again = root.querySelector(".again");
  const NAMES = { x: "Martin", o: "Cathy" };
  const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

  let board, turn, you, over, timer;
  let stopFireworks = () => {};

  const other = (side) => (side === "x" ? "o" : "x");
  const open = (b) => b.flatMap((v, i) => (v ? [] : [i]));
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const winningLine = (b) => LINES.find(([p, q, r]) => b[p] && b[p] === b[q] && b[p] === b[r]);

  const after = (b, i, side) => b.map((v, at) => (at === i ? side : v));

  // Score of the position for `side`, who moves next. Quick wins score higher.
  // Remembering scores keeps the search from holding up the page.
  const scores = new Map();
  function score(b, side) {
    const key = side + b.map((v) => v ?? "-").join("");
    if (!scores.has(key)) {
      const moves = open(b);
      let best = 0;
      if (winningLine(b)) best = -1 - moves.length;
      else if (moves.length) best = Math.max(...moves.map((i) => -score(after(b, i, side), other(side))));
      scores.set(key, best);
    }
    return scores.get(key);
  }

  function bestMoves(b, side) {
    const scored = open(b).map((i) => [i, -score(after(b, i, side), other(side))]);
    const top = Math.max(...scored.map(([, s]) => s));
    return scored.filter(([, s]) => s === top).map(([i]) => i);
  }

  // The computer plays its best move half of the time. Otherwise it takes a win
  // if it sees one, or plays anywhere.
  function chooseMove(side) {
    if (Math.random() < 0.5) return pick(bestMoves(board, side));
    const win = open(board).find((i) => winningLine(after(board, i, side)));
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
    status.textContent = line ? `${NAMES[turn]} wins.` : "A tie.";
    if (line) stopFireworks = launchFireworks(document.querySelector(`.person.${turn} .portrait`));
  }

  // Sets off fireworks over a portrait for 2.5 seconds. Returns a function that
  // ends them early.
  function launchFireworks(portrait) {
    const LENGTH = 2500;
    const BURST = 1000;
    const canvas = document.createElement("canvas");
    canvas.className = "fireworks";
    portrait.append(canvas);
    portrait.classList.add("winner");
    portrait.scrollIntoView({ block: "nearest", behavior: "smooth" });
    let frame;
    const stop = () => {
      cancelAnimationFrame(frame);
      clearTimeout(ending);
      canvas.remove();
      portrait.classList.remove("winner");
    };
    const ending = setTimeout(stop, LENGTH);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return stop;

    const size = canvas.clientWidth;
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = canvas.height = size * scale;
    const context = canvas.getContext("2d");
    context.scale(scale, scale);
    context.lineCap = "round";
    const colors = [getComputedStyle(portrait).getPropertyValue("--side"), "#ffd24d", "#fff", "#5fe3c0"];
    const between = (low, high) => low + Math.random() * (high - low);
    const bursts = Array.from({ length: 9 }, (_, i) => ({
      start: (i * (LENGTH - BURST)) / 8,
      x: size * between(0.22, 0.78),
      y: size * between(0.2, 0.65),
      sparks: Array.from({ length: 40 }, (_, n) => ({
        angle: (n / 40) * 2 * Math.PI + between(-0.1, 0.1),
        reach: size * between(0.12, 0.32),
        color: colors[(i + (n % 2)) % colors.length],
      })),
    }));
    const began = performance.now();

    function draw(now) {
      context.clearRect(0, 0, size, size);
      for (const { start, x, y, sparks } of bursts) {
        const age = (now - began - start) / BURST;
        if (age <= 0 || age >= 1) continue;
        context.globalAlpha = Math.min(1, 2 * (1 - age));
        context.lineWidth = size * 0.022 * (1 - age / 2);
        for (const { angle, reach, color } of sparks) {
          const at = (t) => {
            const far = reach * (1 - (1 - t) ** 3);
            return [x + Math.cos(angle) * far, y + Math.sin(angle) * far + size * 0.12 * t * t];
          };
          context.strokeStyle = color;
          context.beginPath();
          context.moveTo(...at(Math.max(0, age - 0.09)));
          context.lineTo(...at(age));
          context.stroke();
        }
      }
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return stop;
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
    stopFireworks();
    board = Array(9).fill(null);
    over = false;
    you = root.querySelector("input[name=side]:checked").value;
    turn = you;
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
