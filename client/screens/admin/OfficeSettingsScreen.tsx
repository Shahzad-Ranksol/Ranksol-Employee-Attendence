import React, { useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  View,
  Pressable,
  ActivityIndicator,
  Alert,
  Platform,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Location from "expo-location";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";

import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { storage, OfficeSettings } from "@/lib/storage";

export default function OfficeSettingsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();

  const [settings, setSettings] = useState<OfficeSettings>({
    latitude: 0,
    longitude: 0,
    radius: 100,
    name: "Main Office",
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);

  const loadSettings = useCallback(async () => {
    try {
      const data = await storage.getOfficeSettings();
      setSettings(data);
    } catch (error) {
      console.error("Failed to load settings:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleGetCurrentLocation = async () => {
    setIsGettingLocation(true);

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permission Required",
          "Location permission is needed to set the office coordinates.",
          Platform.OS !== "web"
            ? [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Open Settings",
                  onPress: () => {
                    Linking.openSettings().catch(() => {});
                  },
                },
              ]
            : [{ text: "OK" }]
        );
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      setSettings((prev) => ({
        ...prev,
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      }));

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Success", "Office coordinates have been updated to your current location.");
    } catch (error) {
      console.error("Failed to get location:", error);
      Alert.alert("Error", "Failed to get current location. Please try again.");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsGettingLocation(false);
    }
  };

  const handleSave = async () => {
    if (!settings.name.trim()) {
      Alert.alert("Error", "Please enter an office name");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    if (settings.radius < 10) {
      Alert.alert("Error", "Radius must be at least 10 meters");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setIsSaving(true);

    try {
      await storage.saveOfficeSettings(settings);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Success", "Office settings have been saved.");
    } catch (error) {
      console.error("Failed to save settings:", error);
      Alert.alert("Error", "Failed to save settings. Please try again.");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator size="large" color={theme.adminAccent} />
      </View>
    );
  }

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: tabBarHeight + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
    >
      <Animated.View entering={FadeInDown.delay(100).duration(500)}>
        <Card elevation={2} style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconContainer, { backgroundColor: `${theme.adminAccent}15` }]}>
              <Feather name="map-pin" size={24} color={theme.adminAccent} />
            </View>
            <View style={styles.cardHeaderText}>
              <ThemedText type="h4">Office Location</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                Set the coordinates for attendance verification
              </ThemedText>
            </View>
          </View>

          <Input
            label="Office Name"
            placeholder="Enter office name"
            value={settings.name}
            onChangeText={(text) => setSettings((prev) => ({ ...prev, name: text }))}
            testID="input-office-name"
          />

          <View style={styles.coordinatesRow}>
            <View style={styles.coordinateInput}>
              <Input
                label="Latitude"
                placeholder="0.000000"
                value={settings.latitude.toString()}
                onChangeText={(text) =>
                  setSettings((prev) => ({ ...prev, latitude: parseFloat(text) || 0 }))
                }
                keyboardType="numeric"
                testID="input-latitude"
              />
            </View>
            <View style={styles.coordinateInput}>
              <Input
                label="Longitude"
                placeholder="0.000000"
                value={settings.longitude.toString()}
                onChangeText={(text) =>
                  setSettings((prev) => ({ ...prev, longitude: parseFloat(text) || 0 }))
                }
                keyboardType="numeric"
                testID="input-longitude"
              />
            </View>
          </View>

          <Pressable
            onPress={handleGetCurrentLocation}
            disabled={isGettingLocation}
            style={({ pressed }) => [
              styles.locationButton,
              {
                backgroundColor: theme.backgroundSecondary,
                opacity: pressed || isGettingLocation ? 0.7 : 1,
              },
            ]}
          >
            {isGettingLocation ? (
              <ActivityIndicator size="small" color={theme.adminAccent} />
            ) : (
              <Feather name="navigation" size={18} color={theme.adminAccent} />
            )}
            <ThemedText type="body" style={{ color: theme.adminAccent, fontWeight: "500" }}>
              Use Current Location
            </ThemedText>
          </Pressable>
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(200).duration(500)}>
        <Card elevation={2} style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconContainer, { backgroundColor: `${theme.warning}15` }]}>
              <Feather name="target" size={24} color={theme.warning} />
            </View>
            <View style={styles.cardHeaderText}>
              <ThemedText type="h4">Check-in Radius</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                Maximum distance for valid check-in (meters)
              </ThemedText>
            </View>
          </View>

          <Input
            label="Radius (meters)"
            placeholder="100"
            value={settings.radius.toString()}
            onChangeText={(text) =>
              setSettings((prev) => ({ ...prev, radius: parseInt(text) || 0 }))
            }
            keyboardType="number-pad"
            testID="input-radius"
          />

          <View style={[styles.radiusInfo, { backgroundColor: theme.backgroundSecondary }]}>
            <Feather name="info" size={16} color={theme.textSecondary} />
            <ThemedText type="small" style={{ color: theme.textSecondary, flex: 1 }}>
              Employees must be within {settings.radius} meters of the office to check in.
              {settings.latitude === 0 && settings.longitude === 0
                ? " (Location not set - all check-ins allowed)"
                : ""}
            </ThemedText>
          </View>
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(300).duration(500)}>
        <Button
          onPress={handleSave}
          disabled={isSaving}
          style={styles.saveButton}
          testID="button-save-settings"
        >
          {isSaving ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            "Save Settings"
          )}
        </Button>
      </Animated.View>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    marginBottom: Spacing.lg,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
  },
  cardHeaderText: {
    flex: 1,
  },
  coordinatesRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  coordinateInput: {
    flex: 1,
  },
  locationButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  radiusInfo: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  saveButton: {
    marginTop: Spacing.md,
  },
});
