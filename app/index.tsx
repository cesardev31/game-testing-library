import React, { useState, useMemo, useEffect } from "react";
import { Text, View, StyleSheet, TouchableOpacity, StatusBar, SafeAreaView } from "react-native";
import TetrisGame from "../components/TetrisGame";
import FlappyBird from "../components/FlappyBird";
import { storage, HIGH_SCORE_KEYS } from "../utils/storage";

type GameType = "menu" | "tetris" | "flappy";

export default function Index() {
  const [currentGame, setCurrentGame] = useState<GameType>("menu");
  const [tetrisHighScore, setTetrisHighScore] = useState(0);
  const [flappyHighScore, setFlappyHighScore] = useState(0);
  const [currentScore, setCurrentScore] = useState(0);

  // Load persisted highscores on mount
  useEffect(() => {
    (async () => {
      const t = await storage.getString(HIGH_SCORE_KEYS.tetris);
      const f = await storage.getString(HIGH_SCORE_KEYS.flappy);
      if (t) setTetrisHighScore(parseInt(t, 10) || 0);
      if (f) setFlappyHighScore(parseInt(f, 10) || 0);
    })();
  }, []);

  // Persist highscores when they change
  useEffect(() => {
    storage.setString(HIGH_SCORE_KEYS.tetris, String(tetrisHighScore));
  }, [tetrisHighScore]);
  useEffect(() => {
    storage.setString(HIGH_SCORE_KEYS.flappy, String(flappyHighScore));
  }, [flappyHighScore]);

  const gameTitle = useMemo(() => {
    if (currentGame === "tetris") return "Tetris";
    if (currentGame === "flappy") return "Flappy Bird";
    return "";
  }, [currentGame]);

  const currentHighScore = useMemo(() => {
    return currentGame === "tetris" ? tetrisHighScore : flappyHighScore;
  }, [currentGame, tetrisHighScore, flappyHighScore]);

  const handleScoreChange = (score: number) => {
    setCurrentScore(score);
    if (currentGame === "tetris" && score > tetrisHighScore) {
      setTetrisHighScore(score);
    } else if (currentGame === "flappy" && score > flappyHighScore) {
      setFlappyHighScore(score);
    }
  };

  const handleGameOver = () => {
    // Game over UI is handled inside each game, this hook just updates scores via handleScoreChange
  };

  const startTetris = () => {
    setCurrentGame("tetris");
    setCurrentScore(0);
  };

  const startFlappyBird = () => {
    setCurrentGame("flappy");
    setCurrentScore(0);
  };

  const backToMenu = () => {
    setCurrentGame("menu");
    setCurrentScore(0);
  };

  if (currentGame === "menu") {
    return (
      <SafeAreaView style={styles.menuContainer}>
        <StatusBar barStyle="light-content" />
        <Text style={styles.title}>GAME CENTER</Text>
        <View style={styles.titleAccent} />
        <Text style={styles.subtitle}>Play testbeds built with expo-game-support</Text>

        <View style={styles.gamesContainer}>
          <TouchableOpacity
            style={[styles.gameButton, styles.tetrisButton]}
            onPress={startTetris}
            activeOpacity={0.85}
          >
            <Text style={styles.gameButtonTitle}>🎮 TETRIS</Text>
            <Text style={styles.gameButtonSubtitle}>Puzzle Game</Text>
            <Text style={styles.highScoreText}>
              High Score: {tetrisHighScore}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.gameButton, styles.flappyButton]}
            onPress={startFlappyBird}
            activeOpacity={0.85}
          >
            <Text style={styles.gameButtonTitle}>🐦 FLAPPY BIRD</Text>
            <Text style={styles.gameButtonSubtitle}>Physics Game</Text>
            <Text style={styles.highScoreText}>
              High Score: {flappyHighScore}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.libraryInfo}>
          <Text style={styles.libraryTitle}>Library Features Tested:</Text>
          <Text style={styles.libraryFeature}>• GameEngine & Game Loop</Text>
          <Text style={styles.libraryFeature}>• Physics System (Gravity, Impulses)</Text>
          <Text style={styles.libraryFeature}>• GameObject Management</Text>
          <Text style={styles.libraryFeature}>• Touch Input & Gestures</Text>
          <Text style={styles.libraryFeature}>• Collision Detection</Text>
          <Text style={styles.libraryFeature}>• Vector2D Mathematics</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (currentGame === "tetris") {
    return (
      <SafeAreaView style={styles.gameScreen}>
        <StatusBar barStyle="light-content" />
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backButton} onPress={backToMenu}>
            <Text style={styles.backButtonText}>← Menu</Text>
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>Tetris</Text>
          <View style={styles.scoreBox}>
            <Text style={styles.scoreLabel}>Score</Text>
            <Text style={styles.scoreValue}>{currentScore}</Text>
            <Text style={styles.highScoreSmall}>Best {tetrisHighScore}</Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.gameWrapper}>
          <TetrisGame
            onScoreChange={handleScoreChange}
            onGameOver={handleGameOver}
            showHUD={false}
            showControls={true}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (currentGame === "flappy") {
    return (
      <SafeAreaView style={styles.gameScreen}>
        <StatusBar barStyle="light-content" />
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backButton} onPress={backToMenu}>
            <Text style={styles.backButtonText}>← Menu</Text>
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>Flappy Bird</Text>
          <View style={styles.scoreBox}>
            <Text style={styles.scoreLabel}>Score</Text>
            <Text style={styles.scoreValue}>{currentScore}</Text>
            <Text style={styles.highScoreSmall}>Best {flappyHighScore}</Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.gameWrapper}>
          <FlappyBird onScoreChange={handleScoreChange} onGameOver={handleGameOver} />
        </View>
      </SafeAreaView>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  menuContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#000",
    padding: 20,
  },
  title: {
    fontSize: 42,
    fontWeight: "900",
    color: "#fff",
    marginBottom: 6,
    textAlign: "center",
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 14,
    color: "#9aa0a6",
    marginBottom: 32,
    textAlign: "center",
  },
  titleAccent: {
    width: 120,
    height: 4,
    borderRadius: 4,
    backgroundColor: "#4ECDC4",
    alignSelf: "center",
    marginBottom: 12,
  },
  gamesContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "100%",
    marginBottom: 40,
  },
  gameButton: {
    padding: 20,
    borderRadius: 15,
    alignItems: "center",
    width: "45%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  tetrisButton: {
    backgroundColor: "#4CAF50",
  },
  flappyButton: {
    backgroundColor: "#FF6B35",
  },
  gameButtonTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 5,
  },
  gameButtonSubtitle: {
    fontSize: 14,
    color: "#fff",
    opacity: 0.8,
    marginBottom: 10,
  },
  highScoreText: {
    fontSize: 12,
    color: "#fff",
    opacity: 0.9,
  },
  libraryInfo: {
    alignItems: "center",
    marginTop: 20,
  },
  libraryTitle: {
    fontSize: 16,
    color: "#fff",
    fontWeight: "bold",
    marginBottom: 10,
  },
  libraryFeature: {
    fontSize: 12,
    color: "#ccc",
    marginBottom: 4,
  },
  // New styles for in-game screens
  gameScreen: {
    flex: 1,
    backgroundColor: "#000",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  backButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: "#222",
    borderRadius: 10,
  },
  backButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  topBarTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  scoreBox: {
    backgroundColor: "#111",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "flex-end",
    minWidth: 90,
  },
  scoreLabel: {
    color: "#bbb",
    fontSize: 10,
  },
  scoreValue: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
    lineHeight: 22,
  },
  highScoreSmall: {
    color: "#4ECDC4",
    fontSize: 10,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: "#222",
    marginHorizontal: 12,
    marginBottom: 8,
  },
  gameWrapper: {
    flex: 1,
  },
});
