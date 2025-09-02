import { GameObject } from "expo-game-support";

export interface FlappyBirdProps {
  onScoreChange?: (score: number) => void;
  onGameOver?: () => void;
}

export interface GameState {
  gameRunning: boolean;
  gameOver: boolean;
  score: number;
  gameStarted: boolean;
  bird: GameObject | null;
  pipes: GameObject[];
}

export interface GameRefs {
  gameEngine: any;
  bird: GameObject | null;
  pipes: GameObject[];
  gameRunning: boolean;
  gameOver: boolean;
  lastPipeSpawn: number;
  gameObjects: Map<string, GameObject>;
}
