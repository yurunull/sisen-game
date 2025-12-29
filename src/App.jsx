import React, { useState, useEffect, useRef } from "react";
import { createInitialBoard, shuffleBoard } from "./logic/boardUtils";
import { canClear } from "./logic/solver";
import "./index.css";

function App() {
  const [board, setBoard] = useState([]);
  const [selectedTile, setSelectedTile] = useState(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [hintTiles, setHintTiles] = useState([]);
  const [score, setScore] = useState(0);
  const [ranking, setRanking] = useState(() => {
    return JSON.parse(localStorage.getItem("shisenRanking")) || [];
  });
  const [isRankingOpen, setIsRankingOpen] = useState(false);
  const [streak, setStreak] = useState(() => {
    return Number(localStorage.getItem("shisenStreak")) || 0;
  });
  const [lastPlayDate, setLastPlayDate] = useState(() => {
    return localStorage.getItem("shisenLastPlayDate") || "";
  });

  const [tileWidth, setTileWidth] = useState(() => {
    return Number(localStorage.getItem("shisenSize")) || 50;
  });
  const tileHeight = Math.floor(tileWidth * 1.4);

  const [seconds, setSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isClear, setIsClear] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    localStorage.setItem("shisenSize", tileWidth);
  }, [tileWidth]);

  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isRunning]);

  useEffect(() => {
    setBoard(createInitialBoard());
  }, []);

  const getPossibleMove = (currentBoard) => {
    for (let r1 = 0; r1 < currentBoard.length; r1++) {
      for (let c1 = 0; c1 < currentBoard[r1].length; c1++) {
        if (currentBoard[r1][c1].isEmpty) continue;
        for (let r2 = 0; r2 < currentBoard.length; r2++) {
          for (let c2 = 0; c2 < currentBoard[r2].length; c2++) {
            if (r1 === r2 && c1 === c2) continue;
            if (
              currentBoard[r2][c2].isEmpty ||
              currentBoard[r1][c1].type !== currentBoard[r2][c2].type
            )
              continue;
            if (canClear(currentBoard, r1, c1, r2, c2))
              return { p1: { r: r1, c: c1 }, p2: { r: r2, c: c2 } };
          }
        }
      }
    }
    return null;
  };

  const handleStartGame = () => {
    setGameStarted(true);
    setIsRunning(true);
  };

  const findHint = () => {
    const move = getPossibleMove(board);
    if (move) {
      setScore((prev) => Math.max(0, prev - 50));
      setHintTiles([move.p1, move.p2]);
      setTimeout(() => setHintTiles([]), 3000);
    } else {
      alert("消せる牌がありません。自動でシャッフルします。");
      setBoard(shuffleBoard(board));
    }
  };

  // App.jsx の handleTileClick 関数内

  const handleTileClick = (r, c, tile) => {
    if (!gameStarted || tile.isEmpty || isClear) return;
    setHintTiles([]);

    if (selectedTile) {
      // 1. 同じ牌をクリックしたら選択解除
      if (selectedTile.r === r && selectedTile.c === c) {
        setSelectedTile(null);
        return;
      }

      // 2. 種類が同じ場合
      if (selectedTile.type === tile.type) {
        // 現在残っている牌の数を数える
        const remainingCount = board.flat().filter((t) => !t.isEmpty).length;
        if (
          canClear(board, selectedTile.r, selectedTile.c, r, c) ||
          remainingCount === 2
        ) {
          const newBoard = board.map((row) => row.map((t) => ({ ...t })));
          newBoard[selectedTile.r][selectedTile.c].isEmpty = true;
          newBoard[r][c].isEmpty = true;

          setScore((prev) => prev + 100);
          setBoard(newBoard);
          setSelectedTile(null);

          // クリア判定
          const afterRemaining = newBoard
            .flat()
            .filter((t) => !t.isEmpty).length;
          // handleTileClick 内の afterRemaining === 0 の中
          if (afterRemaining === 0) {
            setIsRunning(false);
            setIsClear(true);

            const today = new Date().toLocaleDateString();
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayStr = yesterday.toLocaleDateString();

            let newStreak = streak;
            if (lastPlayDate === yesterdayStr) {
              // 昨日プレイしていれば継続
              newStreak = streak + 1;
            } else if (lastPlayDate !== today) {
              // 昨日プレイしておらず、今日初めてのクリアなら1日目から
              newStreak = 1;
            }
            // 今日すでにクリア済みの場合は streak はそのまま

            setStreak(newStreak);
            setLastPlayDate(today);
            localStorage.setItem("shisenStreak", newStreak);
            localStorage.setItem("shisenLastPlayDate", today);

            const finalScore = score + 100;
            const currentResult = {
              score: finalScore,
              time: seconds,
              date: new Date().toLocaleDateString("ja-JP", {
                month: "narrow",
                day: "numeric",
              }), // 「12/29」のような形式
            };

            const savedRanking =
              JSON.parse(localStorage.getItem("shisenRanking")) || [];
            const newRanking = [...savedRanking, currentResult]
              .sort((a, b) => b.score - a.score || a.time - b.time)
              .slice(0, 10);

            setRanking(newRanking);
            localStorage.setItem("shisenRanking", JSON.stringify(newRanking));
          }
        } else {
          // 道がつながっていない場合は、新しく選んだ方を「選択」にする（ミス扱い）
          setSelectedTile({ r, c, type: tile.type });
        }
      } else {
        // 種類が違う場合は選択を切り替え
        setSelectedTile({ r, c, type: tile.type });
      }
    } else {
      // 最初の一枚を選択
      setSelectedTile({ r, c, type: tile.type });
    }
  };

  const formatTime = (s) => {
    const min = Math.floor(s / 60);
    const sec = s % 60;
    return `${min}:${sec.toString().padStart(2, "0")}`;
  };

  return (
    <div className="game-container">
      <div className="status-bar">
        <div style={{ display: "flex", gap: "40px", alignItems: "center" }}>
          <div style={{ color: "white", fontSize: "28px", fontWeight: "bold" }}>
            タイム : {formatTime(seconds)}
          </div>
          <div
            style={{ color: "#00e676", fontSize: "28px", fontWeight: "bold" }}
          >
            得点 : {score.toLocaleString()}
          </div>
        </div>
        {gameStarted && !isClear && (
          <button onClick={findHint} className="hint-btn">
            ヒント(-50点)
          </button>
        )}
        <div
          style={{
            color: "#ff7043",
            fontSize: "28px",
            fontWeight: "bold",
            marginLeft: "20px",
          }}
        >
          🔥 {streak}日連続
        </div>
      </div>

      <div className="menu-container">
        <button
          className="menu-button"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        >
          ☰
        </button>
        {isMenuOpen && (
          <div className="menu-content">
            <p>設定</p>
            <label>牌の大きさ</label>
            <input
              type="range"
              min="30"
              max="80"
              value={tileWidth}
              onChange={(e) => setTileWidth(Number(e.target.value))}
              style={{ width: "100%", margin: "10px 0" }}
            />
            <div style={{ textAlign: "center" }}>{tileWidth}px</div>
            <button
              onClick={() => {
                setIsRankingOpen(true);
                setIsMenuOpen(false);
              }}
              style={{
                width: "100%",
                marginTop: "10px",
                backgroundColor: "#ffc107",
                color: "black",
                fontWeight: "bold",
              }}
            >
              過去の記録（TOP10）
            </button>
            <button
              onClick={() => setIsMenuOpen(false)}
              style={{ width: "100%", marginTop: "10px" }}
            >
              閉じる
            </button>
          </div>
        )}
      </div>

      <h1 style={{ marginTop: "20px" }}>おじいちゃんのための四川省</h1>

      <div
        className="board-wrapper"
        style={{ position: "relative", width: "fit-content", margin: "0 auto" }}
      >
        {!gameStarted && !isClear && (
          <div className="start-overlay">
            <button onClick={handleStartGame} className="hero-start-btn">
              ゲーム開始
            </button>
          </div>
        )}

        <div
          className="board"
          style={{
            gridTemplateColumns: `repeat(17, ${tileWidth}px)`,
            gap: "2px",
          }}
        >
          {board.map((row, r) =>
            row.map((tile, c) => {
              const isHint = hintTiles.some((h) => h.r === r && h.c === c);
              const isSelected = selectedTile?.r === r && selectedTile?.c === c;
              return (
                <div
                  key={tile.id}
                  className={`tile ${tile.isEmpty ? "empty" : ""} ${
                    isSelected ? "selected" : ""
                  } ${isHint ? "hint" : ""}`}
                  style={{ width: `${tileWidth}px`, height: `${tileHeight}px` }}
                  onClick={() => handleTileClick(r, c, tile)}
                >
                  {!tile.isEmpty && (
                    <img
                      src={
                        !gameStarted
                          ? "/images/tiles/back.gif"
                          : `/images/tiles/${tile.type}.gif`
                      }
                      alt={tile.type}
                    />
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* App.jsx の一番下、isClear の部分を書き換え */}
      {isClear && (
        <div
          className="clear-overlay"
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            backgroundColor: "rgba(0,0,0,0.8)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 2000,
          }}
        >
          <h2
            style={{
              color: "#ffeb3b",
              fontSize: "60px",
              marginBottom: "20px",
              textShadow: "2px 2px 10px #f44336",
            }}
          >
            祝・クリア！
          </h2>
          <p style={{ fontSize: "32px", color: "white" }}>
            タイム: {formatTime(seconds)} / 得点: {score.toLocaleString()}
          </p>
          <p style={{ color: "#ff7043", fontSize: "24px", fontWeight: "bold" }}>
            {streak >= 7
              ? "1週間以上継続しててすごい！"
              : streak >= 3
              ? "三日も連続しててすごい！"
              : "明日も頑張って！"}
            （現在 {streak} 日連続クリア中）
          </p>
          <button
            onClick={() => window.location.reload()}
            className="retry-btn"
            style={{
              padding: "20px 60px",
              fontSize: "30px",
              marginTop: "40px",
            }}
          >
            もう一度遊ぶ
          </button>
        </div>
      )}
      {/* 既存の isClear の終わりの直後（最後から2番目の </div> の上）に追加 */}
      {isRankingOpen && (
        <div
          className="clear-overlay"
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            backgroundColor: "rgba(0,0,0,0.9)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 3000,
          }}
        >
          <div
            style={{
              backgroundColor: "#333",
              padding: "30px",
              borderRadius: "20px",
              border: "3px solid #ffeb3b",
              width: "80%",
              maxWidth: "450px",
            }}
          >
            <h2
              style={{
                color: "#ffeb3b",
                textAlign: "center",
                fontSize: "32px",
                marginBottom: "20px",
              }}
            >
              🏆 歴代ランキング
            </h2>
            <table style={{ width: "100%", color: "white", fontSize: "20px" }}>
              <thead>
                <tr
                  style={{ color: "#00e676", borderBottom: "2px solid #555" }}
                >
                  <th>順位</th>
                  <th>スコア</th>
                  <th>タイム</th>
                  <th>日付</th> {/* ← これを追加 */}
                </tr>
              </thead>
              <tbody style={{ textAlign: "center" }}>
                {ranking.map((r, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid #444" }}>
                    <td style={{ padding: "10px" }}>{i + 1}位</td>
                    <td style={{ fontWeight: "bold" }}>{r.score}</td>
                    <td>{formatTime(r.time)}</td>
                    <td style={{ fontSize: "16px", color: "#bbb" }}>
                      {r.date || "---"}
                    </td>{" "}
                  </tr>
                ))}
              </tbody>
            </table>
            <button
              onClick={() => setIsRankingOpen(false)}
              style={{
                width: "100%",
                marginTop: "20px",
                padding: "10px",
                fontSize: "20px",
              }}
            >
              閉じる
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
