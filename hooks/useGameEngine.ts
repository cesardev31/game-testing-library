import { useRef, useCallback } from "react";
import {
  GameEngine,
  Vector2D,
  BoundaryChecker,
  ObjectCleaner,
  ObjectSpawner,
} from "expo-game-support";
import { GAME_CONFIG } from "../constants/gameConfig";
import { GameRefs } from "../types/gameTypes";

export const useGameEngine = () => {
  const gameEngineRef = useRef<GameEngine | null>(null);
  const boundaryChecker = useRef<BoundaryChecker | null>(null);
  const objectCleaner = useRef<ObjectCleaner | null>(null);
  const objectSpawner = useRef<ObjectSpawner | null>(null);

  const gameRefs = useRef<GameRefs>({
    gameEngine: null,
    bird: null,
    pipes: [],
    gameRunning: false,
    gameOver: false,
    lastPipeSpawn: 0,
    gameObjects: new Map(),
  });

  const initializeEngine = useCallback((onGameOver: () => void) => {
    // Prevent multiple initializations
    if (gameEngineRef.current) {
      if (GAME_CONFIG.DEBUG_VERBOSE) console.log("🐦 [FLAPPY] Engine already initialized, skipping...");
      return gameEngineRef.current;
    }

    if (GAME_CONFIG.DEBUG_VERBOSE) console.log("🐦 [FLAPPY] Initializing Flappy Bird...");

    const gameEngine = new GameEngine({
      width: GAME_CONFIG.GAME_WIDTH,
      height: GAME_CONFIG.GAME_HEIGHT,
      gravity: new Vector2D(0, GAME_CONFIG.GRAVITY),
      gameLoop: {
        targetFPS: 60,
        maxDeltaTime: 0.05,
        enableFixedTimeStep: false,
      },
    });

    gameEngineRef.current = gameEngine;
    gameRefs.current.gameEngine = gameEngine;

    // Initialize utilities
    // BoundaryChecker expects top-left or center? We use center-based positions,
    // so configure bounds using half-size offsets to match center coordinates.
    boundaryChecker.current = new BoundaryChecker({
      minY: GAME_CONFIG.BIRD_SIZE / 2,
      maxY: GAME_CONFIG.GAME_HEIGHT - GAME_CONFIG.BIRD_SIZE / 2,
      onBoundaryHit: (object, boundary) => {
        if (object.id === "bird") {
          if (GAME_CONFIG.DEBUG_COLLISIONS || GAME_CONFIG.DEBUG_VERBOSE) {
            console.log("💀 [BOUNDARY] Bird hit", boundary, "boundary");
          }
          onGameOver();
        }
      },
    });

    objectCleaner.current = new ObjectCleaner(gameEngine);
    objectCleaner.current.addRule(
      ObjectCleaner.offScreenLeft(GAME_CONFIG.GAME_WIDTH, 100)
    );

    objectSpawner.current = new ObjectSpawner(gameEngine);

    if (GAME_CONFIG.DEBUG_VERBOSE) console.log("🔧 [FLAPPY] Game engine created with gravity:", gameEngine);
    return gameEngine;
  }, []);

  const setupUpdateLoop = useCallback(
    (updateCallback: (deltaTime: number) => void) => {
      if (!gameEngineRef.current) return;

      gameEngineRef.current.onUpdate((deltaTime) => {
        if (!gameRefs.current.gameRunning || gameRefs.current.gameOver) {
          return;
        }

        if (deltaTime <= 0) {
          if (GAME_CONFIG.DEBUG_VERBOSE) console.log("[LOOP] Skipping update - invalid deltaTime:", deltaTime);
          return;
        }

        if (GAME_CONFIG.DEBUG_VERBOSE) {
          console.log(
            "[LOOP] onUpdate dt=",
            deltaTime.toFixed(4),
            "running=",
            gameRefs.current.gameRunning,
            "gameOver=",
            gameRefs.current.gameOver
          );
        }

        // Use library utilities
        if (boundaryChecker.current && gameRefs.current.bird) {
          boundaryChecker.current.checkBoundaries(gameRefs.current.bird);
        }

        if (objectCleaner.current) {
          objectCleaner.current.update();
        }

        if (objectSpawner.current) {
          objectSpawner.current.update();
        }

        updateCallback(deltaTime);
      });
    },
    []
  );

  const startEngine = useCallback(() => {
    if (gameEngineRef.current) {
      gameEngineRef.current.initialize();
      gameEngineRef.current.start();
      if (GAME_CONFIG.DEBUG_VERBOSE) console.log("✅ [FLAPPY] Game engine started");
    }
  }, []);

  const stopEngine = useCallback(() => {
    if (gameEngineRef.current) {
      gameEngineRef.current.stop();
      if (GAME_CONFIG.DEBUG_VERBOSE) console.log("⏹️ [FLAPPY] Engine stopped");
    }
  }, []);

  const restartEngine = useCallback(() => {
    if (gameEngineRef.current) {
      gameEngineRef.current.start();
      if (GAME_CONFIG.DEBUG_VERBOSE) console.log("▶️ [FLAPPY] Engine restarted");
    }
  }, []);

  const updateGameRefs = useCallback((updates: Partial<GameRefs>) => {
    gameRefs.current = { ...gameRefs.current, ...updates };
  }, []);

  return {
    gameEngineRef,
    gameRefs,
    objectSpawner,
    initializeEngine,
    setupUpdateLoop,
    startEngine,
    stopEngine,
    restartEngine,
    updateGameRefs,
  };
};
