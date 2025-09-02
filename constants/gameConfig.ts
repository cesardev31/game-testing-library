import { Dimensions } from "react-native";

const { width: screenWidth, height: screenHeight } = Dimensions.get("window");

export const GAME_CONFIG = {
  // Screen dimensions
  GAME_WIDTH: screenWidth,
  GAME_HEIGHT: screenHeight * 0.8,
  
  // Bird settings
  BIRD_SIZE: 40,
  BIRD_JUMP_VELOCITY: -250,
  
  // Pipe settings
  PIPE_WIDTH: 80,
  PIPE_GAP: 200,
  PIPE_SPEED: 200, // pixels per second
  PIPE_SPAWN_INTERVAL: 2000, // milliseconds

  // Difficulty scaling
  SPEED_INCREMENT_PER_SCORE: 15,
  GAP_DECREMENT_PER_SCORE: 6,
  MIN_GAP: 130,
  MAX_SPEED: 420,
  // Spawn scaling (lower interval as score increases)
  SPAWN_DECREMENT_PER_SCORE: 40, // ms less per point
  MIN_SPAWN_INTERVAL: 900,
  
  // Physics settings
  GRAVITY: 600,
  
  // Game settings
  DEBUG_FORCE_MOVE: false,
  DEBUG_VERBOSE: false,
  DEBUG_COLLISIONS: false,
  SHOW_FPS: true,
} as const;
