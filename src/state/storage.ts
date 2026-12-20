import AsyncStorage from '@react-native-async-storage/async-storage';

// Préfixe interne hérité de l'ancien nom (WaxtuJuuli) : le garder évite de perdre
// les données déjà enregistrées sur les téléphones.
const PREFIX = 'waxtujuuli:';

export async function loadJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function saveJSON(key: string, value: unknown): Promise<void> {
  await AsyncStorage.setItem(PREFIX + key, JSON.stringify(value));
}
