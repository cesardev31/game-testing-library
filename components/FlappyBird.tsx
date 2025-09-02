import React, { useEffect, useCallback, useRef, useState } from "react";
import { FlappyBirdProps } from "../types/gameTypes";
import { useGameEngine } from "../hooks/useGameEngine";
import { useGameLogic } from "../hooks/useGameLogic";
import { GameUI } from "./GameUI";
import { GAME_CONFIG } from "../constants/gameConfig";

export default function FlappyBirdRefactored({
  onScoreChange,
  onGameOver,
}: FlappyBirdProps) {
  // FPS tracking
  const [fps, setFps] = useState<number>(0);
  const lastFpsSample = useRef<number>(Date.now());
  const frameCount = useRef<number>(0);

  // Track which pipes have been scored to avoid double increments
  const scoredPipes = useRef<Set<string>>(new Set());
  const prevScoreRef = useRef<number>(0);

  // Debug toggles (visual + config)
  const [showFps, setShowFps] = useState<boolean>(GAME_CONFIG.SHOW_FPS);
  const [showCollisionDebug, setShowCollisionDebug] = useState<boolean>(GAME_CONFIG.DEBUG_COLLISIONS);

  const handleToggleFps = useCallback((value: boolean) => {
    // Do not mutate GAME_CONFIG (readonly); keep a local override
    setShowFps(value);
  }, []);

  const handleToggleCollisionDebug = useCallback((value: boolean) => {
    // Do not mutate GAME_CONFIG (readonly); keep a local override
    setShowCollisionDebug(value);
  }, []);
  const {
    gameEngineRef,
    gameRefs,
    objectSpawner,
    initializeEngine,
    setupUpdateLoop,
    startEngine,
    stopEngine,
    restartEngine,
    updateGameRefs,
  } = useGameEngine();

  const {
    gameState,
    setGameState,
    birdPosition,
    pipePositions,
    createBird,
    createPipePair,
    checkCollision,
    jump,
    updateVisualPositions,
  } = useGameLogic();

  const handleGameOver = useCallback(() => {
    if (gameState.gameOver) return;

    if (GAME_CONFIG.DEBUG_VERBOSE) console.log("💀 [FLAPPY] Game Over");
    setGameState((prev) => ({
      ...prev,
      gameOver: true,
      gameRunning: false,
    }));

    updateGameRefs({
      gameOver: true,
      gameRunning: false,
    });

    stopEngine();
    onGameOver?.();
  }, [
    gameState.gameOver,
    setGameState,
    updateGameRefs,
    stopEngine,
    onGameOver,
  ]);

  const updateGame = useCallback(
    (deltaTime: number) => {
      const bird = gameRefs.current.bird;
      if (!bird || !gameEngineRef.current || gameRefs.current.gameOver) return;

      if (GAME_CONFIG.DEBUG_VERBOSE) {
        console.log(
          "[STEP] updateGame dt=",
          deltaTime.toFixed(4),
          "bird.pos=",
          bird.position,
          "bird.vel=",
          bird.physics?.velocity
        );
      }

      // FPS calculation with 250ms sampling window
      frameCount.current += 1;
      const now = Date.now();
      const elapsed = now - lastFpsSample.current;
      if (elapsed >= 250) {
        const instFps = (frameCount.current * 1000) / elapsed;
        setFps((prev) => prev * 0.5 + instFps * 0.5); // smooth
        frameCount.current = 0;
        lastFpsSample.current = now;
      }

      // Handle collision detection and manual scoring
      setGameState((prev) => {
        const prevPipes = prev.pipes;

        // Check collision with pipes
        if (!gameRefs.current.gameOver && prevPipes.length > 0) {
          for (const pipe of prevPipes) {
            if (checkCollision(bird, pipe)) {
              if (GAME_CONFIG.DEBUG_COLLISIONS || GAME_CONFIG.DEBUG_VERBOSE) {
                console.log("💥 [FLAPPY] Bird hit pipe, game over");
              }
              handleGameOver();
              return prev;
            }
          }

          // Manual scoring - count once per pipe pair using top pipe center
          for (const pipe of prevPipes) {
            if (pipe.id.includes("top")) {
              const pid = pipe.id;
              const pipeRight = pipe.position.x + pipe.size.x / 2;
              // Score when bird passes the right edge of the top pipe for the first time
              if (!scoredPipes.current.has(pid) && pipeRight < bird.position.x) {
                scoredPipes.current.add(pid);
                const newScore = prev.score + 1;
                if (GAME_CONFIG.DEBUG_VERBOSE) console.log("🎯 [SCORE] +1 ->", newScore);
                return { ...prev, score: newScore };
              }
            }
          }
        }

        gameRefs.current.pipes = prevPipes;
        return prev;
      });

      // Infinite spawning with dynamic interval based on score
      const nowMs = Date.now();
      const interval = Math.max(
        GAME_CONFIG.MIN_SPAWN_INTERVAL,
        GAME_CONFIG.PIPE_SPAWN_INTERVAL - gameState.score * GAME_CONFIG.SPAWN_DECREMENT_PER_SCORE
      );

      if (nowMs - gameRefs.current.lastPipeSpawn >= interval) {
        const newPipeX = GAME_CONFIG.GAME_WIDTH + 120;
        const pair = createPipePair(
          newPipeX,
          Math.floor(nowMs / 1000),
          gameEngineRef.current,
          gameRefs.current.gameObjects
        );
        const nextPipes = [...gameRefs.current.pipes, ...pair];
        gameRefs.current.pipes = nextPipes;
        setGameState((prev) => ({ ...prev, pipes: nextPipes }));
        gameRefs.current.lastPipeSpawn = nowMs;
      }

      // Prune off-screen pipes from engine and state to avoid accumulation
      const pruned: typeof gameRefs.current.pipes = [];
      for (const pipe of gameRefs.current.pipes) {
        const right = pipe.position.x + pipe.size.x / 2;
        if (right > -100) {
          pruned.push(pipe);
        } else {
          // Remove from engine
          try {
            gameEngineRef.current?.removeGameObject(pipe.id);
          } catch {}
          // Clean scored cache if top pipe
          if (pipe.id.includes("top")) scoredPipes.current.delete(pipe.id);
        }
      }
      if (pruned.length !== gameRefs.current.pipes.length) {
        gameRefs.current.pipes = pruned;
        setGameState((prev) => ({ ...prev, pipes: pruned }));
      }

      updateVisualPositions(bird, gameState.pipes);
    },
    [
      gameEngineRef,
      gameRefs,
      gameState.pipes,
      setGameState,
      checkCollision,
      handleGameOver,
      onScoreChange,
      updateVisualPositions,
    ]
  );

  const createInitialPipes = useCallback(() => {
    if (GAME_CONFIG.DEBUG_VERBOSE) console.log("🏗️ [FLAPPY] Creating initial pipes...");
    const newPipes: any[] = [];

    for (let i = 0; i < 3; i++) {
      const pipeX = GAME_CONFIG.GAME_WIDTH + i * 300;
      const pipePair = createPipePair(
        pipeX,
        i,
        gameEngineRef.current,
        gameRefs.current.gameObjects
      );
      newPipes.push(...pipePair);
    }

    setGameState((prev) => ({ ...prev, pipes: newPipes }));
    gameRefs.current.pipes = newPipes;
    if (GAME_CONFIG.DEBUG_VERBOSE) console.log("🏗️ [FLAPPY] Initial pipes created count=", newPipes.length);
    gameRefs.current.lastPipeSpawn = Date.now();
  }, [createPipePair, gameEngineRef, gameRefs, setGameState]);

  const startGame = useCallback(() => {
    if (GAME_CONFIG.DEBUG_VERBOSE) console.log("🎯 [FLAPPY] Starting game...");

    setGameState((prev) => ({
      ...prev,
      gameOver: false,
      gameRunning: true,
      gameStarted: true,
      score: 0,
    }));

    updateGameRefs({
      gameOver: false,
      gameRunning: true,
    });

    // Disable ObjectSpawner rules; we spawn manually in update loop for infinite gameplay
    if (objectSpawner.current) {
      objectSpawner.current.clearRules();
    }

    if (GAME_CONFIG.DEBUG_VERBOSE) {
      console.log("🚀 [FLAPPY] Starting game - about to create bird");
      console.log("🚀 [FLAPPY] gameEngineRef.current:", !!gameEngineRef.current);
    }

    const bird = createBird(gameEngineRef.current);
    if (GAME_CONFIG.DEBUG_VERBOSE) {
      console.log(
        "🚀 [FLAPPY] Bird created:",
        bird?.id,
        "hasPhysics:",
        !!bird?.physics
      );
    }

    gameRefs.current.bird = bird;
    updateGameRefs({ bird });

    // Update React state with bird reference
    setGameState((prev) => ({ ...prev, bird }));

    if (GAME_CONFIG.DEBUG_VERBOSE) console.log("🚀 [FLAPPY] Bird setup complete");

    createInitialPipes();
  }, [
    setGameState,
    updateGameRefs,
    objectSpawner,
    createBird,
    gameEngineRef,
    gameRefs,
    createPipePair,
    createInitialPipes,
  ]);

  const resetGame = useCallback(() => {
    if (GAME_CONFIG.DEBUG_VERBOSE) console.log("🔄 [FLAPPY] Resetting game...");

    setGameState((prev) => ({
      ...prev,
      gameRunning: false,
      gameOver: false,
      score: 0,
    }));

    // Clear all game objects
    if (gameEngineRef.current) {
      gameRefs.current.gameObjects.forEach((obj, id) => {
        gameEngineRef.current?.removeGameObject(id);
      });
      if (GAME_CONFIG.DEBUG_VERBOSE) console.log("🧹 [FLAPPY] Removed all game objects from engine");

      restartEngine();
    }

    gameRefs.current.gameObjects.clear();
    gameRefs.current.bird = null;
    gameRefs.current.pipes = [];
    gameRefs.current.lastPipeSpawn = Date.now();

    setGameState((prev) => ({
      ...prev,
      bird: null,
      pipes: [],
    }));

    if (GAME_CONFIG.DEBUG_VERBOSE) console.log("✅ [FLAPPY] Reset complete -> Starting new game");
    startGame();
  }, [setGameState, gameEngineRef, gameRefs, restartEngine, startGame]);

  const handleJump = useCallback(() => {
    jump(gameRefs.current.bird);
  }, [jump, gameRefs]);

  useEffect(() => {
    if (GAME_CONFIG.DEBUG_VERBOSE) console.log("🎮 [FLAPPY] Initializing FlappyBird component");
    initializeEngine(handleGameOver);
    setupUpdateLoop(updateGame);
    startEngine();

    // Start the game automatically
    if (GAME_CONFIG.DEBUG_VERBOSE) console.log("🎮 [FLAPPY] Auto-starting game");
    startGame();

    return () => {
      if (gameEngineRef.current) {
        gameEngineRef.current.stop();
      }
    };
  }, []); // Empty dependency array to prevent re-initialization

  // Notify parent when score changes (outside of render/updater functions)
  useEffect(() => {
    if (prevScoreRef.current !== gameState.score) {
      onScoreChange?.(gameState.score);
      prevScoreRef.current = gameState.score;
    }
  }, [gameState.score, onScoreChange]);

  return (
    <GameUI
      gameStarted={gameState.gameStarted}
      gameOver={gameState.gameOver}
      score={gameState.score}
      birdPosition={birdPosition}
      pipePositions={pipePositions}
      pipes={gameState.pipes}
      onStartGame={startGame}
      onJump={handleJump}
      onResetGame={resetGame}
      fps={fps}
      showCollisionDebug={showCollisionDebug}
      showFps={showFps}
      onToggleFps={handleToggleFps}
      onToggleCollisionDebug={handleToggleCollisionDebug}
    />
  );
}
