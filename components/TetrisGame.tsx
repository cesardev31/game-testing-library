import React, { useEffect, useRef, useState } from "react";
import { View, StyleSheet, Text, PanResponder, TouchableOpacity } from "react-native";
import { GameEngine, Vector2D } from "expo-game-support";
import { BOARD_WIDTH, BOARD_HEIGHT, CELL_SIZE, TETRIS_PIECES, PIECE_COLORS } from "./tetris/constants";
import type { TetrisPiece, TetrisGameProps } from "./tetris/types";
import type { PieceKey } from "./tetris/types";

// Types moved to components/tetris/types

export default function TetrisGame({
  onScoreChange,
  onGameOver,
  showHUD = true,
  showControls = true,
}: TetrisGameProps) {
  const gameEngineRef = useRef<GameEngine | null>(null);
  const [board, setBoard] = useState<(string | null)[][]>(() =>
    Array(BOARD_HEIGHT)
      .fill(null)
      .map(() => Array(BOARD_WIDTH).fill(null))
  );
  const [currentPiece, setCurrentPiece] = useState<TetrisPiece | null>(null);
  const [score, setScore] = useState(0);
  const [gameRunning, setGameRunning] = useState(false);
  const [lines, setLines] = useState(0);
  // In React Native, setInterval returns a number (not NodeJS.Timeout). Use ReturnType for cross-env safety.
  const dropIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastTouchRef = useRef<{ x: number; y: number; time: number } | null>(
    null
  );

  useEffect(() => {
    initializeGame();
    return () => {
      if (gameEngineRef.current) {
        gameEngineRef.current.stop();
      }
      if (dropIntervalRef.current) {
        clearInterval(dropIntervalRef.current);
      }
    };
  }, []);

  const initializeGame = () => {
    console.log("🎮 [TETRIS] Initializing game engine...");
    // Initialize game engine
    const gameEngine = new GameEngine({
      width: BOARD_WIDTH * CELL_SIZE,
      height: BOARD_HEIGHT * CELL_SIZE,
      gravity: new Vector2D(0, 0), // No gravity for Tetris
      gameLoop: {
        targetFPS: 60,
        maxDeltaTime: 0.016,
        enableFixedTimeStep: true,
      },
    });

    gameEngineRef.current = gameEngine;
    console.log("🔧 [TETRIS] Game engine created:", gameEngine);

    gameEngine.initialize();
    console.log("✅ [TETRIS] Game engine initialized");

    gameEngine.start();
    console.log("🚀 [TETRIS] Game engine started");

    startGame();
  };

  const startGame = () => {
    console.log("🎯 [TETRIS] Starting game...");
    setGameRunning(true);
    spawnNewPiece();

    // Start drop interval - faster initial speed
    const dropInterval = Math.max(100, 500 - lines * 30);
    console.log("⏱️ [TETRIS] Setting drop interval to:", dropInterval + "ms");

    dropIntervalRef.current = setInterval(() => {
      dropPieceWithRef();
    }, dropInterval);

    console.log("✅ [TETRIS] Game started successfully");
  };

  const dropPieceWithRef = () => {
    setCurrentPiece((prevPiece) => {
      console.log(
        "⬇️ [TETRIS] Drop interval triggered, currentPiece exists:",
        !!prevPiece
      );
      if (!prevPiece) {
        console.log("❌ [TETRIS] No current piece to drop");
        return prevPiece;
      }

      console.log(
        "📍 [TETRIS] Current piece position before drop:",
        prevPiece.position
      );
      const newPiece = {
        ...prevPiece,
        position: new Vector2D(prevPiece.position.x, prevPiece.position.y + 1),
      };
      console.log("📍 [TETRIS] New position after drop:", newPiece.position);

      return newPiece;
    });

    // Check collision in separate effect
    setTimeout(() => {
      setCurrentPiece((prevPiece) => {
        if (!prevPiece) return prevPiece;

        setBoard((currentBoard) => {
          if (isColliding(prevPiece, currentBoard)) {
            console.log("🔒 [TETRIS] Collision detected, locking piece");

            // Use the previous position (before the drop that caused collision)
            const lockPiece = {
              ...prevPiece,
              position: new Vector2D(
                prevPiece.position.x,
                prevPiece.position.y - 1
              ),
            };
            console.log(
              "📍 [TETRIS] Locking piece at corrected position:",
              lockPiece.position
            );

            // Lock piece on board
            const newBoard = currentBoard.map((row) => [...row]);
            for (let y = 0; y < lockPiece.shape.length; y++) {
              for (let x = 0; x < lockPiece.shape[y].length; x++) {
                if (lockPiece.shape[y][x]) {
                  const boardX = lockPiece.position.x + x;
                  const boardY = lockPiece.position.y + y;

                  // Check bounds before placing
                  if (
                    boardY >= 0 &&
                    boardY < BOARD_HEIGHT &&
                    boardX >= 0 &&
                    boardX < BOARD_WIDTH
                  ) {
                    newBoard[boardY][boardX] = lockPiece.color;
                    console.log(
                      `🎨 [TETRIS] Placed block at [${boardX}, ${boardY}]`
                    );
                  } else {
                    console.log(
                      `⚠️ [TETRIS] Attempted to place block out of bounds: [${boardX}, ${boardY}]`
                    );
                  }
                }
              }
            }

            // Clear current piece and spawn new one
            setTimeout(() => {
              setCurrentPiece(null);
              console.log("🗑️ [TETRIS] Current piece cleared");

              // Check for completed lines
              const completedLines = checkCompletedLines(newBoard);
              if (completedLines.length > 0) {
                console.log("🎉 [TETRIS] Lines completed:", completedLines);
                clearLines(newBoard, completedLines);
              } else {
                console.log(
                  "➡️ [TETRIS] No lines completed, spawning new piece"
                );
                spawnNewPiece();
              }
            }, 10);

            return newBoard;
          }
          return currentBoard;
        });

        return prevPiece;
      });
    }, 10);
  };

  const spawnNewPiece = () => {
    console.log("🆕 [TETRIS] Spawning new piece...");
    const pieceTypes = Object.keys(TETRIS_PIECES) as PieceKey[];
    const randomType = pieceTypes[Math.floor(Math.random() * pieceTypes.length)];
    const shape = TETRIS_PIECES[randomType];

    const newPiece: TetrisPiece = {
      shape,
      position: new Vector2D(
        Math.floor(BOARD_WIDTH / 2) - Math.floor(shape[0].length / 2),
        0
      ),
      type: randomType,
      color: PIECE_COLORS[randomType],
    };

    console.log("🎲 [TETRIS] New piece created:", {
      type: randomType,
      position: newPiece.position,
      shape: shape,
    });

    // Check if game over
    if (isColliding(newPiece, board)) {
      console.log("💀 [TETRIS] Game Over - collision detected on spawn");
      setGameRunning(false);
      onGameOver?.();
      if (dropIntervalRef.current) {
        clearInterval(dropIntervalRef.current);
      }
      return;
    }

    setCurrentPiece(newPiece);
    console.log("✅ [TETRIS] New piece set as current piece");
  };

  const isColliding = (
    piece: TetrisPiece,
    gameBoard: (string | null)[][]
  ): boolean => {
    for (let y = 0; y < piece.shape.length; y++) {
      for (let x = 0; x < piece.shape[y].length; x++) {
        if (piece.shape[y][x]) {
          const boardX = piece.position.x + x;
          const boardY = piece.position.y + y;

          // Check boundaries
          if (boardX < 0 || boardX >= BOARD_WIDTH || boardY >= BOARD_HEIGHT) {
            return true;
          }

          // Check collision with existing pieces
          if (boardY >= 0 && gameBoard[boardY][boardX]) {
            return true;
          }
        }
      }
    }
    return false;
  };

  const dropPiece = () => {
    console.log(
      "⬇️ [TETRIS] dropPiece called, currentPiece exists:",
      !!currentPiece
    );
    if (!currentPiece) {
      console.log("❌ [TETRIS] No current piece to drop");
      return;
    }

    console.log("📍 [TETRIS] Current piece position:", currentPiece.position);
    const newPiece = {
      ...currentPiece,
      position: new Vector2D(
        currentPiece.position.x,
        currentPiece.position.y + 1
      ),
    };
    console.log("📍 [TETRIS] New position after drop:", newPiece.position);

    if (isColliding(newPiece, board)) {
      console.log("🔒 [TETRIS] Collision detected, locking piece");
      // Lock piece in place
      lockPiece();
    } else {
      console.log("✅ [TETRIS] Piece dropped successfully");
      setCurrentPiece(newPiece);
    }
  };

  const lockPiece = () => {
    console.log("🔒 [TETRIS] Locking piece in place");
    if (!currentPiece) {
      console.log("❌ [TETRIS] No current piece to lock");
      return;
    }

    const newBoard = board.map((row) => [...row]);

    // Place piece on board
    for (let y = 0; y < currentPiece.shape.length; y++) {
      for (let x = 0; x < currentPiece.shape[y].length; x++) {
        if (currentPiece.shape[y][x]) {
          const boardX = currentPiece.position.x + x;
          const boardY = currentPiece.position.y + y;
          if (boardY >= 0) {
            newBoard[boardY][boardX] = currentPiece.color;
            console.log(`🎨 [TETRIS] Placed block at [${boardX}, ${boardY}]`);
          }
        }
      }
    }

    setBoard(newBoard);
    setCurrentPiece(null);
    console.log("🗑️ [TETRIS] Current piece cleared");

    // Check for completed lines
    const completedLines = checkCompletedLines(newBoard);
    if (completedLines.length > 0) {
      console.log("🎉 [TETRIS] Lines completed:", completedLines);
      clearLines(newBoard, completedLines);
    } else {
      console.log("➡️ [TETRIS] No lines completed, spawning new piece");
      spawnNewPiece();
    }
  };

  const checkCompletedLines = (gameBoard: (string | null)[][]): number[] => {
    const completedLines: number[] = [];
    for (let y = 0; y < BOARD_HEIGHT; y++) {
      if (gameBoard[y].every((cell) => cell !== null)) {
        completedLines.push(y);
      }
    }
    return completedLines;
  };

  const clearLines = (
    gameBoard: (string | null)[][],
    completedLines: number[]
  ) => {
    const newBoard = gameBoard.filter(
      (_, index) => !completedLines.includes(index)
    );

    // Add empty lines at the top
    for (let i = 0; i < completedLines.length; i++) {
      newBoard.unshift(Array(BOARD_WIDTH).fill(null));
    }

    setBoard(newBoard);

    // Update score and lines
    const newLines = lines + completedLines.length;
    const newScore =
      score + completedLines.length * 100 * (completedLines.length > 1 ? 2 : 1);

    setLines(newLines);
    setScore(newScore);
    onScoreChange?.(newScore);

    spawnNewPiece();
  };

  const movePiece = (dx: number) => {
    if (!currentPiece) return;

    const newPiece = {
      ...currentPiece,
      position: new Vector2D(
        currentPiece.position.x + dx,
        currentPiece.position.y
      ),
    };

    if (!isColliding(newPiece, board)) {
      setCurrentPiece(newPiece);
    }
  };

  const rotatePiece = () => {
    if (!currentPiece) return;

    // Rotate shape 90 degrees clockwise
    const rotatedShape = currentPiece.shape[0].map((_, index) =>
      currentPiece.shape.map((row) => row[index]).reverse()
    );

    const newPiece = {
      ...currentPiece,
      shape: rotatedShape,
    };

    if (!isColliding(newPiece, board)) {
      setCurrentPiece(newPiece);
    }
  };

  // Configure PanResponder for touch events
  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (evt) => {
      console.log("👆 [TETRIS] Touch started");
      if (gameEngineRef.current) {
        console.log("🎮 [LIBRARY] Calling handleTouchStart");
        gameEngineRef.current.handleTouchStart(evt.nativeEvent);
      } else {
        console.log("❌ [LIBRARY] Game engine not available");
      }

      const touch = {
        x: evt.nativeEvent.pageX,
        y: evt.nativeEvent.pageY,
        time: Date.now(),
      };
      lastTouchRef.current = touch;
      console.log("📍 [TETRIS] Touch position recorded:", touch);
    },
    onPanResponderMove: (evt) => {
      if (gameEngineRef.current) {
        console.log("👆 [LIBRARY] Calling handleTouchMove");
        gameEngineRef.current.handleTouchMove(evt.nativeEvent);
      }
    },
    onPanResponderRelease: (evt) => {
      console.log("👆 [TETRIS] Touch released");
      if (gameEngineRef.current) {
        console.log("🎮 [LIBRARY] Calling handleTouchEnd");
        gameEngineRef.current.handleTouchEnd(evt.nativeEvent);
      }

      handleTouchEnd(evt.nativeEvent);
      lastTouchRef.current = null;
    },
  });

  const handleTouchEnd = (nativeEvent: any) => {
    if (!lastTouchRef.current || !currentPiece) return;

    const startTouch = lastTouchRef.current;
    const endTouch = {
      x: nativeEvent.pageX,
      y: nativeEvent.pageY,
      time: Date.now(),
    };

    const deltaX = endTouch.x - startTouch.x;
    const deltaY = endTouch.y - startTouch.y;
    const deltaTime = endTouch.time - startTouch.time;
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

    // Detect tap (short time, small movement)
    if (deltaTime < 200 && distance < 20) {
      rotatePiece();
      return;
    }

    // Detect swipe (minimum distance)
    if (distance > 30) {
      const absX = Math.abs(deltaX);
      const absY = Math.abs(deltaY);

      if (absX > absY) {
        // Horizontal swipe
        if (deltaX > 0) {
          movePiece(1); // Right
        } else {
          movePiece(-1); // Left
        }
      } else {
        // Vertical swipe
        if (deltaY > 0) {
          dropPiece(); // Down
        }
      }
    }
  };

  const renderBoard = () => {
    const displayBoard = board.map((row) => [...row]);

    // Add current piece to display board
    if (currentPiece) {
      for (let y = 0; y < currentPiece.shape.length; y++) {
        for (let x = 0; x < currentPiece.shape[y].length; x++) {
          if (currentPiece.shape[y][x]) {
            const boardX = currentPiece.position.x + x;
            const boardY = currentPiece.position.y + y;
            if (
              boardY >= 0 &&
              boardY < BOARD_HEIGHT &&
              boardX >= 0 &&
              boardX < BOARD_WIDTH
            ) {
              displayBoard[boardY][boardX] = currentPiece.color;
            }
          }
        }
      }
    }

    return displayBoard.map((row, y) => (
      <View key={y} style={styles.row}>
        {row.map((cell, x) => (
          <View
            key={x}
            style={[
              styles.cell,
              {
                backgroundColor: cell || "#333",
                borderColor: cell ? "#fff" : "#555",
              },
            ]}
          />
        ))}
      </View>
    ));
  };

  return (
    <View style={styles.container}>
      {showHUD && (
        <View style={styles.gameInfo}>
          <Text style={styles.infoText}>Score: {score}</Text>
          <Text style={styles.infoText}>Lines: {lines}</Text>
        </View>
      )}

      <View style={styles.gameArea} {...panResponder.panHandlers}>
        <View style={styles.gameBoard}>{renderBoard()}</View>
      </View>

      {showControls && (
        <View style={styles.controlsContainer}>
          <View style={styles.controlRow}>
            <TouchableOpacity
              style={styles.controlButton}
              onPress={() => movePiece(-1)}
            >
              <Text style={styles.buttonText}>←</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.controlButton}
              onPress={() => dropPiece()}
            >
              <Text style={styles.buttonText}>↓</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.controlButton}
              onPress={() => movePiece(1)}
            >
              <Text style={styles.buttonText}>→</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.controlRow}>
            <TouchableOpacity
              style={[styles.controlButton, styles.rotateButton]}
              onPress={() => rotatePiece()}
            >
              <Text style={styles.buttonText}>⟲</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.instructions}>
            <Text style={styles.controlText}>Use buttons or touch gestures</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#000",
    padding: 20,
  },
  gameInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: BOARD_WIDTH * CELL_SIZE,
    marginBottom: 20,
  },
  infoText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  gameArea: {
    marginBottom: 20,
  },
  gameBoard: {
    borderWidth: 2,
    borderColor: "#fff",
    backgroundColor: "#111",
  },
  row: {
    flexDirection: "row",
  },
  cell: {
    width: CELL_SIZE,
    height: CELL_SIZE,
    borderWidth: 1,
  },
  controlsContainer: {
    alignItems: "center",
    width: "100%",
  },
  controlRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 15,
  },
  controlButton: {
    backgroundColor: "#333",
    borderWidth: 2,
    borderColor: "#666",
    borderRadius: 8,
    width: 60,
    height: 60,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 10,
  },
  rotateButton: {
    backgroundColor: "#444",
    borderColor: "#777",
    width: 80,
  },
  buttonText: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "bold",
  },
  instructions: {
    marginTop: 10,
    paddingHorizontal: 20,
  },
  controlText: {
    color: "#ccc",
    textAlign: "center",
    fontSize: 14,
  },
});
