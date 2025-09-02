// Lightweight storage helper with AsyncStorage if available, otherwise in-memory fallback
let memoryStore: Record<string, string> = {};

// Try to resolve AsyncStorage at runtime without hard dependency
let AsyncStorage: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  AsyncStorage = require('@react-native-async-storage/async-storage').default;
} catch (e) {
  // Fallback to memory; persistence won't survive app restarts
}

export const storage = {
  async getString(key: string): Promise<string | null> {
    try {
      if (AsyncStorage) {
        const v = await AsyncStorage.getItem(key);
        return v;
      }
      return memoryStore[key] ?? null;
    } catch (e) {
      return null;
    }
  },
  async setString(key: string, value: string): Promise<void> {
    try {
      if (AsyncStorage) {
        await AsyncStorage.setItem(key, value);
        return;
      }
      memoryStore[key] = value;
    } catch (e) {
      // swallow
    }
  },
};

export const HIGH_SCORE_KEYS = {
  tetris: 'highscore:tetris',
  flappy: 'highscore:flappy',
};
