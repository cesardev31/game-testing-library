import { useState, useCallback } from "react";
import { GameObject, Vector2D } from "expo-game-support";
import { GAME_CONFIG } from "../constants/gameConfig";
import { GameState } from "../types/gameTypes";

export const useGameLogic = () => {
  const [gameState, setGameState] = useState<GameState>({
    gameRunning: false,
    gameOver: false,
    score: 0,
    gameStarted: false,
    bird: null,
    pipes: [],
  });

  const [birdPosition, setBirdPosition] = useState(
    new Vector2D(GAME_CONFIG.GAME_WIDTH * 0.2, GAME_CONFIG.GAME_HEIGHT * 0.5)
  );

  const [pipePositions, setPipePositions] = useState<Map<string, Vector2D>>(
    new Map()
  );

  const computeDifficulty = useCallback(
    (score: number) => {
      const speed = Math.min(
        GAME_CONFIG.PIPE_SPEED + GAME_CONFIG.SPEED_INCREMENT_PER_SCORE * score,
        GAME_CONFIG.MAX_SPEED
      );
      const gap = Math.max(
        GAME_CONFIG.PIPE_GAP - GAME_CONFIG.GAP_DECREMENT_PER_SCORE * score,
        GAME_CONFIG.MIN_GAP
      );
      return { speed, gap };
    },
    []
  );

  const createBird = useCallback((gameEngine: any) => {
    console.log("🐦 [FLAPPY] Creating bird...");

    const birdObject = new GameObject({
      id: "bird",
      position: new Vector2D(
        GAME_CONFIG.GAME_WIDTH * 0.2,
        GAME_CONFIG.GAME_HEIGHT * 0.5
      ),
      size: new Vector2D(GAME_CONFIG.BIRD_SIZE, GAME_CONFIG.BIRD_SIZE),
      physics: {
        mass: 1,
        velocity: new Vector2D(0, 0),
        acceleration: new Vector2D(0, 0),
        friction: 0.98,
        restitution: 0,
        isStatic: false,
      },
    });

    if (gameEngine) {
      console.log("🔍 [DEBUG] About to call gameEngine.addGameObject with bird:", birdObject.id);
      console.log("🔍 [DEBUG] Bird has physics:", !!birdObject.physics);
      console.log("🔍 [DEBUG] Bird physics details:", birdObject.physics);
      
      gameEngine.addGameObject(birdObject);
      
      console.log("🔍 [DEBUG] Called gameEngine.addGameObject - checking if it worked");
      console.log(
        "✅ [FLAPPY] Bird added to engine. pos=",
        birdObject.position,
        "size=",
        birdObject.size
      );
      console.log("🔧 [FLAPPY] Bird physics:", birdObject.physics);
    }

    setGameState((prev) => ({ ...prev, bird: birdObject }));
    return birdObject;
  }, []);

  const createPipePair = useCallback(
    (
      x: number,
      index: number,
      gameEngine: any,
      gameObjects: Map<string, GameObject>
    ) => {
      // Difficulty based on current score
      const { speed, gap } = computeDifficulty(gameState.score);

      // Ensure gap is properly positioned within screen bounds
      const minGapY = 100;
      const maxGapY = GAME_CONFIG.GAME_HEIGHT - gap - 100;
      const gapY = Math.random() * (maxGapY - minGapY) + minGapY;

      const topPipeHeight = gapY;
      const bottomPipeY = gapY + gap;
      const bottomPipeHeight = GAME_CONFIG.GAME_HEIGHT - bottomPipeY;

      if (GAME_CONFIG.DEBUG_VERBOSE) {
        console.log(
          `🔧 [PIPE] Creating pipes at x:${x}, gap:${gap}, speed:${speed}, gapY:${gapY}, topH:${topPipeHeight}, bottomY:${bottomPipeY}, bottomH:${bottomPipeHeight}`
        );
      }

      const topPipe = new GameObject({
        id: `pipe-top-${index}-${Date.now()}`,
        position: new Vector2D(x, topPipeHeight / 2),
        size: new Vector2D(GAME_CONFIG.PIPE_WIDTH, topPipeHeight),
        physics: {
          mass: 0, // Mass 0 = no gravity effect
          velocity: new Vector2D(-speed, 0),
          acceleration: new Vector2D(0, 0),
          friction: 0,
          restitution: 0,
          isStatic: false,
        },
      });

      const bottomPipe = new GameObject({
        id: `pipe-bottom-${index}-${Date.now()}`,
        position: new Vector2D(x, bottomPipeY + bottomPipeHeight / 2),
        size: new Vector2D(GAME_CONFIG.PIPE_WIDTH, bottomPipeHeight),
        physics: {
          mass: 0, // Mass 0 = no gravity effect
          velocity: new Vector2D(-GAME_CONFIG.PIPE_SPEED, 0),
          acceleration: new Vector2D(0, 0),
          friction: 0,
          restitution: 0,
          isStatic: false,
        },
      });

      if (gameEngine) {
        gameEngine.addGameObject(topPipe);
        gameEngine.addGameObject(bottomPipe);
      }

      gameObjects.set(topPipe.id, topPipe);
      gameObjects.set(bottomPipe.id, bottomPipe);

      if (GAME_CONFIG.DEBUG_VERBOSE) {
        console.log(
          `🏗️ [FLAPPY] Created pipe pair at x: ${x}, gapRange: ${gapY}-${gapY + gap}`
        );
      }
      return [topPipe, bottomPipe];
    },
    [computeDifficulty, gameState.score]
  );

  const checkCollision = useCallback(
    (bird: GameObject, pipe: GameObject): boolean => {
      // Center-based AABB bounds (same as GameObject.getBounds)
      const birdLeft = bird.position.x - bird.size.x / 2;
      const birdRight = bird.position.x + bird.size.x / 2;
      const birdTop = bird.position.y - bird.size.y / 2;
      const birdBottom = bird.position.y + bird.size.y / 2;

      const pipeLeft = pipe.position.x - pipe.size.x / 2;
      const pipeRight = pipe.position.x + pipe.size.x / 2;
      const pipeTop = pipe.position.y - pipe.size.y / 2;
      const pipeBottom = pipe.position.y + pipe.size.y / 2;

      return !(
        birdRight <= pipeLeft ||
        birdLeft >= pipeRight ||
        birdBottom <= pipeTop ||
        birdTop >= pipeBottom
      );
    },
    []
  );

  const jump = useCallback(
    (bird: GameObject | null) => {
      if (!bird || !gameState.gameRunning || !bird.physics) return;

      if (GAME_CONFIG.DEBUG_VERBOSE) {
        console.log("🦅 [FLAPPY] Bird jump! Before:", bird.position, {
          vel: bird.physics.velocity,
        });
      }
      bird.physics.velocity.y = GAME_CONFIG.BIRD_JUMP_VELOCITY;
      if (GAME_CONFIG.DEBUG_VERBOSE) {
        console.log("🦅 [FLAPPY] After jump:", { vel: bird.physics.velocity });
      }
    },
    [gameState.gameRunning]
  );

  const updateVisualPositions = useCallback(
    (bird: GameObject | null, pipes: GameObject[]) => {
      if (bird) {
        setBirdPosition(new Vector2D(bird.position.x, bird.position.y));
        if (GAME_CONFIG.DEBUG_VERBOSE) {
          console.log(
            "🐦 [FLAPPY] Bird pos:",
            bird.position,
            "vel:",
            bird.physics?.velocity
          );
        }
      }

      const newPipePositions = new Map<string, Vector2D>();
      pipes.forEach((pipe) => {
        newPipePositions.set(
          pipe.id,
          new Vector2D(pipe.position.x, pipe.position.y)
        );
      });
      setPipePositions(newPipePositions);
    },
    []
  );

  return {
    gameState,
    setGameState,
    birdPosition,
    pipePositions,
    createBird,
    createPipePair,
    checkCollision,
    jump,
    updateVisualPositions,
  };
};
