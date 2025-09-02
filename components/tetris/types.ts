import { Vector2D } from "expo-game-support";

export type PieceKey = "I" | "O" | "T" | "S" | "Z" | "J" | "L";

export interface TetrisPiece {
  shape: number[][];
  position: Vector2D;
  type: PieceKey;
  color: string;
}

export interface TetrisGameProps {
  onScoreChange?: (score: number) => void;
  onGameOver?: () => void;
  showHUD?: boolean;
  showControls?: boolean;
}
