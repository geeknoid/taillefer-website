// Three ways to unscramble a picture cut into a 4x4 grid. A puzzle's data-game
// attribute picks one of them: slide, swap or turn.
(() => {
  const N = 4;
  const COUNT = N * N;
  const IDS = Array.from({ length: COUNT }, (_, i) => i);
  const random = (n) => Math.floor(Math.random() * n);
  const inOrder = (slots) => slots.every((id, position) => id === position);

  // Each game keeps its state in:
  //   slots   the tile at each position
  //   angles  how far each tile is turned, in degrees
  // play(position) returns true when it made a move. left() counts the tiles
  // still wrong, for the games where that is useful to know.
  const GAMES = {
    slide() {
      const gapTile = COUNT - 1;
      const game = {
        unit: ["move", "moves"],
        gapTile,
        slots: [...IDS],
        angles: IDS.map(() => 0),
        // Random slides from the finished picture, so every shuffle can be solved.
        shuffle() {
          do {
            for (let i = 0; i < 200; i += 1) game.play(random(COUNT));
          } while (inOrder(game.slots));
        },
        // Slides every tile between `position` and the gap, if they line up.
        play(position) {
          const { slots } = game;
          let gap = slots.indexOf(gapTile);
          const sameRow = Math.floor(position / N) === Math.floor(gap / N);
          const sameColumn = position % N === gap % N;
          if (position === gap || (!sameRow && !sameColumn)) return false;
          const step = (sameRow ? 1 : N) * Math.sign(position - gap);
          while (gap !== position) {
            slots[gap] = slots[gap + step];
            gap += step;
          }
          slots[gap] = gapTile;
          return true;
        },
        solved: () => inOrder(game.slots),
      };
      return game;
    },

    swap() {
      const game = {
        unit: ["swap", "swaps"],
        slots: [...IDS],
        angles: IDS.map(() => 0),
        picked: null, // position of the first tile of a pair
        // Reorders until no tile is where it belongs.
        shuffle() {
          game.picked = null;
          do {
            for (let i = COUNT - 1; i > 0; i -= 1) exchange(i, random(i + 1));
          } while (game.slots.some((id, position) => id === position));
        },
        play(position) {
          const first = game.picked;
          game.picked = first === null ? position : null;
          if (first === null || first === position) return false;
          exchange(first, position);
          return true;
        },
        left: () => game.slots.filter((id, position) => id !== position).length,
        solved: () => inOrder(game.slots),
      };
      function exchange(a, b) {
        [game.slots[a], game.slots[b]] = [game.slots[b], game.slots[a]];
      }
      return game;
    },

    turn() {
      const game = {
        unit: ["turn", "turns"],
        slots: [...IDS],
        angles: IDS.map(() => 0),
        shuffle() {
          game.angles = IDS.map(() => 90 * (1 + random(3)));
        },
        // Angles only ever grow, so a tile always turns clockwise.
        play(position) {
          game.angles[position] += 90;
          return true;
        },
        left: () => game.angles.filter((angle) => angle % 360).length,
        solved: () => game.left() === 0,
      };
      return game;
    },
  };

  function setUp(root) {
    const { image } = root.dataset;
    const game = GAMES[root.dataset.game]();
    const tray = root.querySelector(".tray");
    const status = root.querySelector(".status");
    const peek = root.querySelector(".peek");
    const shuffler = root.querySelector(".shuffle");
    let moves = 0;
    let solved = false;
    let solvedAt = 0;

    const tiles = IDS.map((id) => {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "tile";
      tile.style.backgroundImage = `url("${image}")`;
      tile.style.backgroundPosition =
        `${((id % N) / (N - 1)) * 100}% ${(Math.floor(id / N) / (N - 1)) * 100}%`;
      if (id === game.gapTile) {
        tile.classList.add("gap");
        tile.tabIndex = -1;
        tile.setAttribute("aria-hidden", "true");
      }
      tray.append(tile);
      return tile;
    });
    const picture = document.createElement("img");
    picture.className = "picture";
    picture.src = image;
    picture.alt = "";
    tray.append(picture);

    function render() {
      game.slots.forEach((id, position) => {
        const row = Math.floor(position / N);
        const column = position % N;
        const angle = game.angles[id] % 360;
        const tile = tiles[id];
        tile.style.translate = `${column * 100}% ${row * 100}%`;
        tile.style.rotate = `${game.angles[id]}deg`;
        tile.classList.toggle("picked", position === game.picked);
        if (id !== game.gapTile) {
          tile.setAttribute("aria-label",
            `Tile ${id + 1}, row ${row + 1}, column ${column + 1}${angle ? `, turned ${angle} degrees` : ""}`);
        }
        if ("picked" in game) tile.setAttribute("aria-pressed", position === game.picked);
      });
      root.classList.toggle("solved", solved);
      shuffler.textContent = solved ? "Play again" : "Shuffle";
    }

    // Every click does something: it puts away the picture, starts a new round
    // once the puzzle is solved, or plays a tile.
    function play(position) {
      if (root.classList.contains("peeking")) return showPicture(false);
      if (solved) {
        // Ignore the tail end of a burst of clicks that solved the puzzle.
        if (performance.now() - solvedAt > 1000) shuffle();
        return;
      }
      if (game.play(position)) {
        moves += 1;
        solved = game.solved();
        solvedAt = performance.now();
      }
      status.textContent = describe();
      render();
    }

    function describe() {
      if (game.picked != null) return "Now pick a tile to swap it with.";
      if (!moves) return "";
      const count = `${moves} ${game.unit[moves === 1 ? 0 : 1]}`;
      if (solved) return `Good dog! Solved in ${count}.`;
      return game.left ? `${count}, ${game.left()} tiles to go`.replace(" 1 tiles", " 1 tile") : count;
    }

    function shuffle() {
      game.shuffle();
      moves = 0;
      solved = false;
      status.textContent = "";
      showPicture(false);
      render();
    }

    function showPicture(on) {
      root.classList.toggle("peeking", on);
      peek.textContent = on ? "Hide picture" : "Show picture";
    }

    // The tray handles clicks, by where they land: a click that starts on one tile
    // and ends on another, as when tiles are still moving, never reaches a tile.
    tray.addEventListener("click", (event) => {
      if (event.detail === 0) { // from the keyboard
        const id = tiles.indexOf(event.target);
        if (id >= 0) play(game.slots.indexOf(id));
        return;
      }
      const box = tray.getBoundingClientRect();
      const cell = (offset, size) => Math.min(N - 1, Math.max(0, Math.floor((offset / size) * N)));
      const row = cell(event.clientY - box.top - tray.clientTop, tray.clientHeight);
      const column = cell(event.clientX - box.left - tray.clientLeft, tray.clientWidth);
      play(row * N + column);
    });

    // Arrow keys push a tile into the gap, or move between tiles if there is none.
    tray.addEventListener("keydown", (event) => {
      const [down, right] = {
        ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1],
      }[event.key] ?? [0, 0];
      if (!down && !right) return;
      event.preventDefault();
      const sliding = game.gapTile !== undefined;
      const start = game.slots.indexOf(sliding ? game.gapTile : tiles.indexOf(event.target));
      if (start < 0) return;
      const sign = sliding ? -1 : 1;
      const row = Math.floor(start / N) + sign * down;
      const column = (start % N) + sign * right;
      if (row < 0 || row >= N || column < 0 || column >= N) return;
      const position = row * N + column;
      if (sliding) play(position);
      else tiles[game.slots[position]].focus();
    });
    shuffler.addEventListener("click", shuffle);
    peek.addEventListener("click", () => showPicture(!root.classList.contains("peeking")));
    shuffle();
  }

  document.querySelectorAll(".puzzle").forEach(setUp);
})();
