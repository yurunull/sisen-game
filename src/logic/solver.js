// 直線で結べるか判定
const canConnectDirectly = (board, r1, c1, r2, c2) => {
  if (r1 !== r2 && c1 !== c2) return false;
  const minR = Math.min(r1, r2);
  const maxR = Math.max(r1, r2);
  const minC = Math.min(c1, c2);
  const maxC = Math.max(c1, c2);

  if (r1 === r2) {
    for (let c = minC + 1; c < maxC; c++) {
      if (!board[r1][c].isEmpty) return false;
    }
  } else {
    for (let r = minR + 1; r < maxR; r++) {
      if (!board[r][c1].isEmpty) return false;
    }
  }
  return true;
};

// 1回折れ曲がり（L字）を判定
const canConnectWithOneBend = (board, r1, c1, r2, c2) => {
  // 角1: (r1, c2)
  if (
    board[r1][c2].isEmpty &&
    canConnectDirectly(board, r1, c1, r1, c2) &&
    canConnectDirectly(board, r1, c2, r2, c2)
  ) {
    return true;
  }
  // 角2: (r2, c1)
  if (
    board[r2][c1].isEmpty &&
    canConnectDirectly(board, r1, c1, r2, c1) &&
    canConnectDirectly(board, r2, c1, r2, c2)
  ) {
    return true;
  }
  return false;
};

// 四川省の基本ルール：2角取り判定
export const canClear = (board, r1, c1, r2, c2) => {
  if ((r1 === r2 && c1 === c2) || board[r1][c1].type !== board[r2][c2].type) {
    return false;
  }

  // 1. 直線でいけるか（隣り合っている場合もここで解決）
  if (canConnectDirectly(board, r1, c1, r2, c2)) return true;

  // 2. 1回折れ曲がりでいけるか
  if (canConnectWithOneBend(board, r1, c1, r2, c2)) return true;

  // 3. 2回折れ曲がりでいけるか
  const rows = board.length;
  const cols = board[0].length;
  const directions = [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ];

  for (let [dr, dc] of directions) {
    let nr = r1 + dr;
    let nc = c1 + dc;

    // nr, nc が「ターゲットそのもの（r2, c2）」になった場合も
    // 本来は2角取りのルール内ですが、今のwhile条件だと弾かれる可能性があります。
    while (
      nr >= 0 &&
      nr < rows &&
      nc >= 0 &&
      nc < cols &&
      board[nr][nc].isEmpty
    ) {
      if (canConnectWithOneBend(board, nr, nc, r2, c2)) return true;
      nr += dr;
      nc += dc;
    }
  }

  return false;
};
