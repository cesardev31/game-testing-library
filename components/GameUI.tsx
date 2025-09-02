import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, Animated, Easing } from "react-native";
import { GameObject, Vector2D } from "expo-game-support";
import { GAME_CONFIG } from "../constants/gameConfig";

interface GameUIProps {
  gameStarted: boolean;
  gameOver: boolean;
  score: number;
  birdPosition: Vector2D;
  pipePositions: Map<string, Vector2D>;
  pipes: GameObject[];
  onStartGame: () => void;
  onJump: () => void;
  onResetGame: () => void;
  fps?: number;
  showCollisionDebug?: boolean;
  showFps?: boolean;
  onToggleFps?: (value: boolean) => void;
  onToggleCollisionDebug?: (value: boolean) => void;
}

export const GameUI: React.FC<GameUIProps> = ({
  gameStarted,
  gameOver,
  score,
  birdPosition,
  pipePositions,
  pipes,
  onStartGame,
  onJump,
  onResetGame,
  fps,
  showCollisionDebug,
  showFps,
  onToggleFps,
  onToggleCollisionDebug,
}) => {
  const [panelOpen, setPanelOpen] = React.useState(false);
  const scoreScale = React.useRef(new Animated.Value(1)).current;
  const wingRotate = React.useRef(new Animated.Value(0)).current;
  const bg1X = React.useRef(new Animated.Value(0)).current;
  const bg2X = React.useRef(new Animated.Value(0)).current;
  const cloudsX = React.useRef(new Animated.Value(0)).current;
  const prevYRef = React.useRef<number>(birdPosition.y);
  const [tiltDeg, setTiltDeg] = React.useState(0);

  // Score pop animation when score changes
  React.useEffect(() => {
    Animated.sequence([
      Animated.spring(scoreScale, { toValue: 1.25, useNativeDriver: true, speed: 20, bounciness: 12 }),
      Animated.spring(scoreScale, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 12 }),
    ]).start();
  }, [score]);

  // Wing flap loop
  React.useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(wingRotate, { toValue: 1, duration: 220, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(wingRotate, { toValue: 0, duration: 220, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  // Parallax background loops (only when game running)
  React.useEffect(() => {
    if (!gameStarted || gameOver) return;
    const width = GAME_CONFIG.GAME_WIDTH;
    const makeLoop = (val: Animated.Value, speedPxPerSec: number) => {
      const duration = (width / speedPxPerSec) * 1000; // time to move one screen
      const run = () => {
        val.setValue(0);
        Animated.timing(val, { toValue: -width, duration, easing: Easing.linear, useNativeDriver: true }).start(({ finished }) => {
          if (finished) run();
        });
      };
      run();
      return () => val.stopAnimation();
    };
    const stopBg1 = makeLoop(bg1X, 30);
    const stopBg2 = makeLoop(bg2X, 60);
    const stopClouds = makeLoop(cloudsX, 20);
    return () => {
      stopBg1?.();
      stopBg2?.();
      stopClouds?.();
    };
  }, [gameStarted, gameOver]);

  // Tilt based on vertical delta
  React.useEffect(() => {
    const dy = birdPosition.y - prevYRef.current;
    prevYRef.current = birdPosition.y;
    // Map dy to angle; clamp to [-35, 35] deg
    const angle = Math.max(-35, Math.min(35, -dy * 0.6));
    setTiltDeg(angle);
  }, [birdPosition.y]);
  const renderBird = () => {
    const wingInterp = wingRotate.interpolate({ inputRange: [0, 1], outputRange: ['-18deg', '18deg'] });
    return (
      <Animated.View
        style={[
          styles.bird,
          {
            left: birdPosition.x - GAME_CONFIG.BIRD_SIZE / 2,
            top: birdPosition.y - GAME_CONFIG.BIRD_SIZE / 2,
            backgroundColor: '#FFD700',
            borderRadius: 20,
            borderWidth: 3,
            borderColor: '#FFA500',
            shadowColor: '#000',
            shadowOffset: { width: 2, height: 2 },
            shadowOpacity: 0.4,
            shadowRadius: 6,
            elevation: 8,
            transform: [{ rotate: `${tiltDeg}deg` }],
          },
        ]}
      >
        <View style={{
          position: 'absolute',
          width: 6,
          height: 6,
          backgroundColor: '#000',
          borderRadius: 3,
          top: 8,
          right: 8,
        }} />
        <Animated.View style={{
          position: 'absolute',
          width: 0,
          height: 0,
          backgroundColor: 'transparent',
          borderStyle: 'solid',
          borderLeftWidth: 8,
          borderRightWidth: 0,
          borderBottomWidth: 6,
          borderLeftColor: '#FF6B35',
          borderRightColor: 'transparent',
          borderBottomColor: 'transparent',
          top: 15,
          right: -2,
          transform: [{ rotate: wingInterp }],
        }} />
      </Animated.View>
    );
  };

  const renderPipes = () => {
    return pipes.map((pipe) => (
      <View
        key={pipe.id}
        style={[
          styles.pipe,
          {
            left: pipe.position.x - pipe.size.x / 2,
            top: pipe.position.y - pipe.size.y / 2,
            width: pipe.size.x,
            height: pipe.size.y,
            backgroundColor: pipe.id.includes('top') ? '#4CAF50' : '#388E3C',
            borderRadius: 8,
            borderWidth: 2,
            borderColor: '#2E7D32',
            shadowColor: '#000',
            shadowOffset: { width: 2, height: 2 },
            shadowOpacity: 0.3,
            shadowRadius: 4,
            elevation: 5,
          },
        ]}
      />
    ));
  };

  const renderCollisionDebug = () => {
    const DEBUG_ENABLED = showCollisionDebug ?? GAME_CONFIG.DEBUG_COLLISIONS;
    if (!DEBUG_ENABLED) return null;

    const debugElements = [];

    // Bird hitbox - using same calculation as GameObject.getBounds()
    const birdSize = GAME_CONFIG.BIRD_SIZE;
    const birdBounds = {
      left: birdPosition.x - birdSize / 2,
      right: birdPosition.x + birdSize / 2,
      top: birdPosition.y - birdSize / 2,
      bottom: birdPosition.y + birdSize / 2,
    };

    debugElements.push(
      <View
        key="bird-hitbox"
        style={{
          position: 'absolute',
          left: birdBounds.left,
          top: birdBounds.top,
          width: birdBounds.right - birdBounds.left,
          height: birdBounds.bottom - birdBounds.top,
          borderWidth: 2,
          borderColor: '#FF0000',
          backgroundColor: 'rgba(255, 0, 0, 0.1)',
          pointerEvents: 'none',
        }}
      />
    );

    // Pipe hitboxes
    pipes.forEach((pipe) => {
      const pipeBounds = {
        left: pipe.position.x - pipe.size.x / 2,
        right: pipe.position.x + pipe.size.x / 2,
        top: pipe.position.y - pipe.size.y / 2,
        bottom: pipe.position.y + pipe.size.y / 2,
      };

      debugElements.push(
        <View
          key={`${pipe.id}-hitbox`}
          style={{
            position: 'absolute',
            left: pipeBounds.left,
            top: pipeBounds.top,
            width: pipeBounds.right - pipeBounds.left,
            height: pipeBounds.bottom - pipeBounds.top,
            borderWidth: 2,
            borderColor: '#00FF00',
            backgroundColor: 'rgba(0, 255, 0, 0.1)',
            pointerEvents: 'none',
          }}
        />
      );
    });

    return debugElements;
  };

  if (!gameStarted) {
    return (
      <View style={styles.menuContainer}>
        <Text style={styles.title}>Flappy Bird</Text>
        <Text style={styles.subtitle}>Tap to fly, avoid the pipes!</Text>
        <TouchableOpacity style={styles.startButton} onPress={onStartGame}>
          <Text style={styles.startButtonText}>Start Game</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <TouchableOpacity
      style={styles.gameContainer}
      onPress={onJump}
      disabled={gameOver}
      activeOpacity={1}
    >
      <View style={styles.gameArea}>
        {/* Parallax background layers */}
        <Animated.View style={[styles.bgLayer, { transform: [{ translateX: bg1X }] }]}>
          <View style={styles.bgSky} />
          <View style={styles.bgHills} />
        </Animated.View>
        <Animated.View style={[styles.bgLayer, { transform: [{ translateX: bg2X }], opacity: 0.65 }]}>
          <View style={[styles.bgHills, { backgroundColor: '#5BA86C' }]} />
        </Animated.View>
        <Animated.View style={[styles.bgLayer, { transform: [{ translateX: cloudsX }], opacity: 0.8 }]}>
          <View style={styles.cloud} />
          <View style={[styles.cloud, { top: 90, left: 180 }]} />
        </Animated.View>

        <View style={styles.scoreContainer}>
          <Animated.Text style={[styles.scoreText, { transform: [{ scale: scoreScale }] }]}>{score}</Animated.Text>
        </View>

        {(showFps ?? GAME_CONFIG.SHOW_FPS) && typeof fps === 'number' && (
          <View style={styles.fpsBox}>
            <Text style={styles.fpsText}>{Math.round(fps)} FPS</Text>
          </View>
        )}

        {renderBird()}
        {renderPipes()}
        {renderCollisionDebug()}

        {/* Debug gear button */}
        <TouchableOpacity
          style={styles.gearButton}
          onPress={() => setPanelOpen((v) => !v)}
          activeOpacity={0.8}
        >
          <Text style={styles.gearText}>⚙️</Text>
        </TouchableOpacity>

        {/* Debug panel */}
        {panelOpen && (
          <View style={styles.debugPanel}>
            <Text style={styles.debugTitle}>Debug</Text>
            <TouchableOpacity
              style={styles.toggleRow}
              onPress={() => onToggleFps?.(!(showFps ?? GAME_CONFIG.SHOW_FPS))}
            >
              <Text style={styles.toggleLabel}>Show FPS</Text>
              <Text style={styles.toggleValue}>{(showFps ?? GAME_CONFIG.SHOW_FPS) ? 'ON' : 'OFF'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.toggleRow}
              onPress={() => onToggleCollisionDebug?.(!(showCollisionDebug ?? GAME_CONFIG.DEBUG_COLLISIONS))}
            >
              <Text style={styles.toggleLabel}>Collisions</Text>
              <Text style={styles.toggleValue}>{(showCollisionDebug ?? GAME_CONFIG.DEBUG_COLLISIONS) ? 'ON' : 'OFF'}</Text>
            </TouchableOpacity>
          </View>
        )}

        {gameOver && (
          <View style={styles.gameOverOverlay}>
            <Text style={styles.gameOverText}>Game Over!</Text>
            <Text style={styles.finalScoreText}>Final Score: {score}</Text>
            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[styles.restartButton, styles.mainMenuButton]}
                onPress={onStartGame}
              >
                <Text style={styles.restartButtonText}>Main Menu</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.restartButton}
                onPress={onResetGame}
              >
                <Text style={styles.restartButtonText}>Play Again</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  menuContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#87CEEB",
  },
  title: {
    fontSize: 48,
    fontWeight: "bold",
    color: "#FFD700",
    marginBottom: 20,
    textShadowColor: "#000",
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  subtitle: {
    fontSize: 18,
    color: "#FFF",
    marginBottom: 40,
    textAlign: "center",
    paddingHorizontal: 20,
  },
  startButton: {
    backgroundColor: "#32CD32",
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  startButtonText: {
    color: "#FFF",
    fontSize: 20,
    fontWeight: "bold",
  },
  gameContainer: {
    flex: 1,
  },
  gameArea: {
    flex: 1,
    position: "relative",
    backgroundColor: "#87CEEB",
    overflow: "hidden",
  },
  bgLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  bgSky: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#87CEEB',
  },
  bgHills: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 140,
    backgroundColor: '#6FCF97',
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
  },
  cloud: {
    position: 'absolute',
    top: 40,
    left: 40,
    width: 120,
    height: 50,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 25,
  },
  scoreContainer: {
    position: "absolute",
    top: 50,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 100,
  },
  scoreText: {
    fontSize: 48,
    fontWeight: "bold",
    color: "#FFF",
    textShadowColor: "#000",
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  bird: {
    position: "absolute",
    width: GAME_CONFIG.BIRD_SIZE,
    height: GAME_CONFIG.BIRD_SIZE,
    backgroundColor: "#FFD700",
    borderRadius: GAME_CONFIG.BIRD_SIZE / 2,
    borderWidth: 2,
    borderColor: "#FFA500",
  },
  pipe: {
    position: "absolute",
    backgroundColor: "#32CD32",
    borderWidth: 2,
    borderColor: "#228B22",
  },
  gameOverOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    justifyContent: "center",
    alignItems: "center",
  },
  gameOverText: {
    fontSize: 48,
    fontWeight: "bold",
    color: "#FF6B6B",
    marginBottom: 20,
    textShadowColor: "#000",
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  finalScoreText: {
    fontSize: 24,
    color: "#FFF",
    marginBottom: 30,
  },
  restartButton: {
    backgroundColor: "#4ECDC4",
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  restartButtonText: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "bold",
  },
  fpsBox: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    zIndex: 200,
  },
  fpsText: {
    color: '#0f0',
    fontSize: 12,
    fontWeight: '600',
  },
  gearButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0,0,0,0.5)',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 210,
  },
  gearText: {
    color: '#fff',
    fontSize: 18,
  },
  debugPanel: {
    position: 'absolute',
    top: 56,
    right: 12,
    backgroundColor: 'rgba(0,0,0,0.75)',
    borderRadius: 8,
    padding: 10,
    minWidth: 140,
    zIndex: 205,
  },
  debugTitle: {
    color: '#fff',
    fontWeight: '700',
    marginBottom: 6,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  toggleLabel: {
    color: '#fff',
    fontSize: 14,
  },
  toggleValue: {
    color: '#0f0',
    fontWeight: '700',
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "100%",
    marginTop: 20,
  },
  mainMenuButton: {
    backgroundColor: "#666",
    marginRight: 10,
  },
});
