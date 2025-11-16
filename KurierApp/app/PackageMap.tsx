import React, { useEffect, useState } from "react";
import { View, StyleSheet, ActivityIndicator, Alert, Platform } from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";
import * as Location from "expo-location";
import * as Speech from "expo-speech";
import * as Linking from "expo-linking";

export default function PackageMap({ route }: any) {
  const { pkg } = route.params;
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Brak dostępu do lokalizacji");
        return;
      }

      const loc = await Location.getCurrentPositionAsync({});
      setLocation({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });

      setTimeout(() => {
        Speech.speak(`Cel to ${pkg.address}`, { language: "pl-PL" });
      }, 500);
    })();
  }, []);

  const openExternalMap = async () => {
    const { latitude, longitude } = pkg;
    const appleUrl = `http://maps.apple.com/?daddr=${latitude},${longitude}&dirflg=d`;
    const googleUrl = `comgooglemaps://?daddr=${latitude},${longitude}&directionsmode=driving`;
    const fallback = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;

    try {
      const supported = await Linking.canOpenURL("comgooglemaps://");
      if (supported) Linking.openURL(googleUrl);
      else if (Platform.OS === "ios") Linking.openURL(appleUrl);
      else Linking.openURL(fallback);
    } catch (err) {
      console.error("❌ Błąd otwierania map:", err);
      Alert.alert("Błąd", "Nie udało się otworzyć map.");
    }
  };

  if (!location) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#ff9500" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
        onPress={openExternalMap}
      >
        <Marker coordinate={location} title="Twoja pozycja" pinColor="blue" />
        <Marker
          coordinate={{ latitude: pkg.latitude, longitude: pkg.longitude }}
          title={pkg.address}
          description={pkg.description}
          pinColor={pkg.status === "delivered" ? "green" : "orange"}
        />
        <Polyline
          coordinates={[location, { latitude: pkg.latitude, longitude: pkg.longitude }]}
          strokeColor="#ff9500"
          strokeWidth={3}
        />
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  loader: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#121212",
  },
});
