import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Button,
  Alert,
  StyleSheet,
  ActivityIndicator,
  Image,
  TouchableWithoutFeedback,
  Keyboard,
} from "react-native";
import { useRouter } from "expo-router";
import { MotiView } from "moti";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "../config/api";

console.log("🚀 Ekran logowania załadowany");


export default function LoginScreen() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!username || !password) {
      Alert.alert("Błąd", "Wpisz login i hasło.");
      return;
    }

    setLoading(true);
    try {
      const url = `${API_URL}/api/login`;
      console.log("🌐 Próba połączenia z:", url);
      console.log("📤 Wysyłam dane logowania:", { username, password });

      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      console.log("📥 Odpowiedź serwera – status:", response.status);

      let data;
      try {
        data = await response.json();
        console.log("📦 Odpowiedź JSON:", data);
      } catch (jsonError) {
        console.warn("⚠️ Nie udało się zdekodować JSON:", jsonError);
      }

      if (response.ok && data) {
        console.log("✅ Logowanie udane – dane kuriera:", data);

        await AsyncStorage.setItem("courier_id", data.courier_id.toString());
        await AsyncStorage.setItem("courier_name", data.name);

        Alert.alert("✅ Zalogowano", `Witaj ${data.name}`);
        router.replace("/packages");
      } else {
        console.warn("❌ Błąd logowania:", data);
        Alert.alert(
          "Błąd logowania",
          data?.message || `Niepoprawny login lub hasło (${response.status})`
        );
      }
    } catch (err) {
      console.error("🚨 Błąd fetch lub sieci:", err);
      Alert.alert(
        "Błąd połączenia",
        "Nie można połączyć się z serwerem. Upewnij się, że działa i jest w tej samej sieci Wi-Fi."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <View style={styles.container}>
        <MotiView
          from={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "timing", duration: 700 }}
        >
          <Image
            source={{
              uri: "https://cdn-icons-png.flaticon.com/512/833/833314.png",
            }}
            style={styles.logo}
          />
        </MotiView>

        <MotiView
          from={{ opacity: 0, translateY: 20 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ delay: 400, duration: 600 }}
        >
          <Text style={styles.title}>📦 Logowanie Kuriera</Text>
        </MotiView>

        <MotiView
          from={{ opacity: 0, translateY: 30 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ delay: 800, duration: 600 }}
        >
          <TextInput
            placeholder="Login"
            placeholderTextColor="#888"
            value={username}
            onChangeText={setUsername}
            style={styles.input}
            autoCapitalize="none"
          />

          <TextInput
            placeholder="Hasło"
            placeholderTextColor="#888"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            style={styles.input}
          />

          {loading ? (
            <ActivityIndicator size="large" color="#ff9500" />
          ) : (
            <View style={styles.buttonWrapper}>
              <Button title="Zaloguj się" onPress={handleLogin} color="#ff9500" />
            </View>
          )}
        </MotiView>
      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 25,
    backgroundColor: "#121212",
  },
  logo: {
    width: 110,
    height: 110,
    alignSelf: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 30,
    color: "#fff",
  },
  input: {
    borderWidth: 1,
    borderColor: "#444",
    borderRadius: 10,
    padding: 12,
    marginBottom: 15,
    color: "#fff",
    backgroundColor: "#1e1e1e",
  },
  buttonWrapper: {
    borderRadius: 10,
    overflow: "hidden",
    marginTop: 10,
  },
});
