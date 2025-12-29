// src/logic/boardUtils.js
import { ACTUAL_ROWS, ACTUAL_COLS, TILE_TYPES } from "../constants/tileData";

export const createInitialBoard = () => {
  // 1. 牌を90枚用意する (15種類 × 6枚ずつ)
  let types = [];
  TILE_TYPES.forEach((type) => {
    for (let i = 0; i < 6; i++) {
      types.push(type);
    }
  });

  // 2. シャッフル
  for (let i = types.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [types[i], types[j]] = [types[j], types[i]];
  }

  const board = [];
  let typeIndex = 0;

  for (let r = 0; r < ACTUAL_ROWS; r++) {
    const row = [];
    for (let c = 0; c < ACTUAL_COLS; c++) {
      // 外周1マス（0行目、7行目、0列目、16列目）だけを道（空）にする
      const isMargin =
        r === 0 || r === ACTUAL_ROWS - 1 || c === 0 || c === ACTUAL_COLS - 1;

      if (isMargin) {
        row.push({ id: `r${r}c${c}`, type: null, isEmpty: true });
      } else {
        // 中央の 6行 × 15列 はすべて牌で埋める
        row.push({
          id: `r${r}c${c}`,
          type: types[typeIndex++],
          isEmpty: false,
        });
      }
    }
    board.push(row);
  }
  return board;
};

export const shuffleBoard = (currentBoard) => {
  const remainingTypes = [];
  currentBoard.forEach((row) => {
    row.forEach((tile) => {
      if (!tile.isEmpty) remainingTypes.push(tile.type);
    });
  });
  for (let i = remainingTypes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [remainingTypes[i], remainingTypes[j]] = [
      remainingTypes[j],
      remainingTypes[i],
    ];
  }
  let index = 0;
  return currentBoard.map((row) =>
    row.map((tile) => {
      if (tile.isEmpty) return { ...tile };
      return { ...tile, type: remainingTypes[index++] };
    })
  );
};
