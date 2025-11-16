import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Linking,
  Image,
  Platform,
  Dimensions,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import * as ImagePicker from "expo-image-picker";
import NetInfo from "@react-native-community/netinfo";
import { MotiView } from "moti";
import * as Speech from "expo-speech";
import MapView, { Marker } from "react-native-maps";
import { API_URL } from "../config/api";
import { useRouter } from "expo-router";

interface Package {
  id: number;
  address: string;
  description: string;
  latitude: number;
  longitude: number;
  is_glass: boolean;
  is_fragile?: boolean;
  status: "pending" | "delivered" | "failed";
  reason?: string | null;
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function PackagesScreen() {
  const router = useRouter();
  const [packages, setPackages] = useState<Package[]>([]);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [photoUri, setPhotoUri] = useState<{ [id: number]: string }>({});
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const notifiedGlass = useRef<Set<number>>(new Set());

  useEffect(() => {
    (async () => {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Powiadomienia wyłączone", "Włącz powiadomienia w ustawieniach.");
        Speech.speak("Powiadomienia są wyłączone. Włącz je w ustawieniach.", { language: "pl-PL" });
      } else {
        Speech.speak("Witaj w aplikacji kuriera.", { language: "pl-PL" });
      }
    })();
  }, []);

  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      setIsOnline(!!state.isConnected);
    });
    return () => unsub();
  }, []);

  const fetchPackages = async () => {
    const courierId = await AsyncStorage.getItem("courier_id");
    if (!courierId) return;

    try {
      const res = await fetch(`${API_URL}/api/packages?courier_id=${courierId}`);
      const data = await res.json();

      const saved = await AsyncStorage.getItem("packages");
      if (saved) {
        const local = JSON.parse(saved);
        for (const pkg of local) {
          const serverPkg = data.find((d: Package) => d.id === pkg.id);
          if (serverPkg && pkg.status !== serverPkg.status) {
            await fetch(`${API_URL}/api/packages/${pkg.id}/status`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ status: pkg.status, reason: pkg.reason }),
            });
          }
        }
      }

      setPackages(data);

      data.forEach((pkg: Package) => {
        if ((pkg.is_glass || pkg.is_fragile) && pkg.status === "pending" && !notifiedGlass.current.has(pkg.id)) {
          notifiedGlass.current.add(pkg.id);
          Notifications.scheduleNotificationAsync({
            content: {
              title: "⚠️ Ostrożnie!",
              body: `Paczka ${pkg.address} jest delikatna.`,
            },
            trigger: null,
          });
          Speech.speak(`Uwaga, paczka przy ${pkg.address} jest delikatna.`, { language: "pl-PL" });
        }
      });

      await AsyncStorage.setItem("packages", JSON.stringify(data));
    } catch (err) {
      console.error("❌ Błąd pobierania paczek:", err);
      const saved = await AsyncStorage.getItem("packages");
      if (saved) setPackages(JSON.parse(saved));
    }
  };

  useEffect(() => {
    fetchPackages();
    const interval = setInterval(fetchPackages, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;

      await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Highest,
          distanceInterval: 10,
        },
        (loc) => {
          setLocation({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
        }
      );
    })();
  }, []);

  const distance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371000;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const updateStatus = async (id: number, status: "delivered" | "failed", reason: string | null = null) => {
    const updated = packages.map((p) => (p.id === id ? { ...p, status, reason } : p));
    setPackages(updated);
    await AsyncStorage.setItem("packages", JSON.stringify(updated));

    if (isOnline) {
      await fetch(`${API_URL}/api/packages/${id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, reason }),
      });
    }

    if (status === "delivered") {
      const address = updated.find((p) => p.id === id)?.address;
      Notifications.scheduleNotificationAsync({
        content: {
          title: "📦 Dostarczono!",
          body: `Paczka przy ${address} została dostarczona.`,
        },
        trigger: null,
      });
      Speech.speak(`Paczka przy ${address} została dostarczona.`, { language: "pl-PL" });
    }
  };

  const handleFailed = async (id: number) => {
    Alert.prompt(
      "Powód niedostarczenia",
      "Podaj krótki opis:",
      [
        { text: "Anuluj", style: "cancel" },
        { text: "Zapisz", onPress: async (r) => r && (await updateStatus(id, "failed", r)) },
      ],
      "plain-text"
    );
  };

  const openInMaps = async (pkg: Package) => {
    const { latitude, longitude } = pkg;
    const appleUrl = `http://maps.apple.com/?daddr=${latitude},${longitude}&dirflg=d`;
    const googleUrl = `comgooglemaps://?daddr=${latitude},${longitude}&directionsmode=driving`;
    const webFallback = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;

    try {
      const supported = await Linking.canOpenURL("comgooglemaps://");
      if (supported) Linking.openURL(googleUrl);
      else Linking.openURL(Platform.OS === "ios" ? appleUrl : webFallback);
    } catch {
      Linking.openURL(webFallback);
    }
  };

  const takePhoto = async (pkg: Package) => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") return;

    const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });

    if (!result.canceled) {
      const uri = result.assets[0].uri;
      setPhotoUri((prev) => ({ ...prev, [pkg.id]: uri }));

      await Notifications.scheduleNotificationAsync({
        content: {
          title: "📸 Zdjęcie zapisane",
          body: `Paczka przy ${pkg.address} — zdjęcie zapisane.`,
        },
        trigger: null,
      });

      Speech.speak(`Zdjęcie paczki przy ${pkg.address} zostało zapisane.`, { language: "pl-PL" });
    }
  };

  const renderPackage = ({ item }: { item: Package }) => {
    let canTakePhoto = false;

    if (location && item.status === "pending") {
      const dist = distance(location.latitude, location.longitude, item.latitude, item.longitude);
      canTakePhoto = dist <= 30;
    }

    return (
      <TouchableOpacity onPress={() => setExpandedId(expandedId === item.id ? null : item.id)} activeOpacity={0.8}>
        <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} style={styles.card}>
          <Text style={styles.address}>{item.address}</Text>
          <Text style={styles.desc}>{item.description}</Text>
          <Text style={styles.status}>
            Status: {" "}
            <Text
              style={{
                color:
                  item.status === "delivered"
                    ? "#4CAF50"
                    : item.status === "failed"
                    ? "#E53935"
                    : "#ffb74d",
              }}
            >
              {item.status}
            </Text>
          </Text>

          {expandedId === item.id && (
            <View style={{ marginTop: 10 }}>
              <TouchableOpacity style={[styles.btn, { backgroundColor: "#2196F3" }]} onPress={() => openInMaps(item)}>
                <Text style={styles.btnText}>🗺️ Otwórz w mapach</Text>
              </TouchableOpacity>

              {(
                <TouchableOpacity style={[styles.btn, { backgroundColor: "#9C27B0" }]} onPress={() => takePhoto(item)}>
                  <Text style={styles.btnText}>📸 Zrób zdjęcie</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity style={[styles.btn, { backgroundColor: "#4CAF50" }]} onPress={() => updateStatus(item.id, "delivered")}>
                <Text style={styles.btnText}>✅ Dostarczono</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.btn, { backgroundColor: "#E53935" }]} onPress={() => handleFailed(item.id)}>
                <Text style={styles.btnText}>❌ Nie dostarczono</Text>
              </TouchableOpacity>

              {photoUri[item.id] && (
                <Image
                  source={{ uri: photoUri[item.id] }}
                  style={{ width: "100%", height: 200, borderRadius: 10, marginTop: 10 }}
                  resizeMode="cover"
                />
              )}
            </View>
          )}
        </MotiView>
      </TouchableOpacity>
    );
  };

  const renderMap = () => (
    <MapView
      style={styles.map}
      region={{
        latitude: location?.latitude || 50.06,
        longitude: location?.longitude || 19.94,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      }}
    >
      {location && <Marker coordinate={location} title="Twoja pozycja" pinColor="blue" />}

      {packages
        .filter((p) => p.status === "pending")
        .map((pkg) => (
          <Marker
            key={pkg.id}
            coordinate={{ latitude: pkg.latitude, longitude: pkg.longitude }}
            title={pkg.address}
            description={pkg.description}
            pinColor="gold"
            onPress={() => openInMaps(pkg)}
          />
        ))}
    </MapView>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={[styles.headerBtn, { backgroundColor: "#E53935" }]}
          onPress={async () => {
            await AsyncStorage.removeItem("courier_id");
            await AsyncStorage.removeItem("packages");
            router.replace("/");
          }}
        >
          <Text style={styles.headerBtnText}>🚪 Wyloguj</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.headerBtn, { backgroundColor: "#2196F3" }]} onPress={fetchPackages}>
          <Text style={styles.headerBtnText}>🔄 Odśwież</Text>
        </TouchableOpacity>
      </View>

      {viewMode === "list" ? (
        <>
          <Text style={styles.title}>📦 Lista paczek</Text>
          <FlatList
            data={packages}
            keyExtractor={(item) => item.id.toString()}
            renderItem={renderPackage}
            contentContainerStyle={{ paddingBottom: 50 }}
          />
        </>
      ) : (
        renderMap()
      )}

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.tabBtn, viewMode === "list" && styles.activeTab]}
          onPress={() => setViewMode("list")}
        >
          <Text style={styles.tabText}>📋 Lista</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, viewMode === "map" && styles.activeTab]}
          onPress={() => setViewMode("map")}
        >
          <Text style={styles.tabText}>🗺️ Mapa</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 15,
    paddingTop: Platform.OS === "ios" ? 50 : 15,
    backgroundColor: "#1e1e1e",
  },
  headerBtn: {
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 8,
  },
  headerBtnText: {
    color: "#fff",
    fontWeight: "700",
  },
  title: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "700",
    marginVertical: 10,
    textAlign: "center",
  },
  card: {
    backgroundColor: "#1e1e1e",
    borderRadius: 12,
    padding: 15,
    margin: 10,
  },
  address: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  desc: {
    color: "#ccc",
    fontSize: 14,
  },
  status: {
    color: "#ffb74d",
    fontSize: 13,
    marginTop: 6,
  },
  btn: {
    padding: 10,
    borderRadius: 8,
    marginTop: 8,
  },
  btnText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "600",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#1e1e1e",
    paddingVertical: 10,
  },
  tabBtn: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: "#2196F3",
  },
  tabText: {
    color: "#fff",
    fontWeight: "600",
  },
  map: {
    flex: 1,
    width: Dimensions.get("window").width,
    height: Dimensions.get("window").height,
  },
});
