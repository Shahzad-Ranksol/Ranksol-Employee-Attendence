import React, { useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  View,
  Pressable,
  ActivityIndicator,
  Platform,
  Linking,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Location from "expo-location";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";

import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import {
  storage,
  AttendanceRecord,
  calculateDistance,
  formatTime,
  getWorkDuration,
} from "@/lib/storage";

export default function EmployeeDashboardScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { user } = useAuth();

  const [todayAttendance, setTodayAttendance] = useState<AttendanceRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [locationStatus, setLocationStatus] = useState<"checking" | "at-office" | "not-at-office" | "error" | "no-permission">("checking");
  const [distanceFromOffice, setDistanceFromOffice] = useState<number | null>(null);

  const buttonScale = useSharedValue(1);

  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const loadData = useCallback(async () => {
    if (!user) return;
    
    try {
      const attendance = await storage.getTodayAttendance(user.id);
      setTodayAttendance(attendance);
      await checkLocation();
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  const checkLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLocationStatus("no-permission");
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const officeSettings = await storage.getOfficeSettings();
      
      if (officeSettings.latitude === 0 && officeSettings.longitude === 0) {
        setLocationStatus("at-office");
        setDistanceFromOffice(0);
        return;
      }

      const distance = calculateDistance(
        location.coords.latitude,
        location.coords.longitude,
        officeSettings.latitude,
        officeSettings.longitude
      );

      setDistanceFromOffice(Math.round(distance));
      setLocationStatus(distance <= officeSettings.radius ? "at-office" : "not-at-office");
    } catch (error) {
      console.error("Location error:", error);
      setLocationStatus("error");
    }
  };

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCheckIn = async () => {
    if (!user || locationStatus !== "at-office") return;

    setIsCheckingIn(true);
    buttonScale.value = withSpring(0.95);

    try {
      const deviceCheck = await storage.canEmployeeUseDevice(user.id);
      if (!deviceCheck.allowed) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const record = await storage.checkIn(user.id, false, {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      setTodayAttendance(record);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error("Check-in failed:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsCheckingIn(false);
      buttonScale.value = withSpring(1);
    }
  };

  const handleCheckOut = async () => {
    if (!todayAttendance || !user) return;

    if (todayAttendance.employeeId !== user.id) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setIsCheckingIn(true);
    buttonScale.value = withSpring(0.95);

    try {
      const deviceCheck = await storage.canEmployeeUseDevice(user.id);
      if (!deviceCheck.allowed) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }

      const record = await storage.checkOut(todayAttendance.id);
      setTodayAttendance(record);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error("Check-out failed:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsCheckingIn(false);
      buttonScale.value = withSpring(1);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const openSettings = async () => {
    if (Platform.OS !== "web") {
      try {
        await Linking.openSettings();
      } catch (error) {
        console.error("Could not open settings:", error);
      }
    }
  };

  const isCheckedIn = todayAttendance && !todayAttendance.checkOutTime;
  const isCheckedOut = todayAttendance && todayAttendance.checkOutTime;
  const canCheckIn = locationStatus === "at-office" && !todayAttendance;
  const canCheckOut = isCheckedIn && locationStatus === "at-office";

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator size="large" color={theme.link} />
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
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.link} />
      }
    >
      <Animated.View entering={FadeInDown.delay(100).duration(500)}>
        <ThemedText type="h3" style={styles.greeting}>
          Hello, {user?.name?.split(" ")[0]}
        </ThemedText>
        <ThemedText type="body" style={[styles.date, { color: theme.textSecondary }]}>
          {new Date().toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
        </ThemedText>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(200).duration(500)}>
        <Card elevation={2} style={styles.statusCard}>
          <View style={styles.statusHeader}>
            <ThemedText type="h4">Today's Status</ThemedText>
            {isCheckedIn ? (
              <StatusBadge status="checked-in" />
            ) : isCheckedOut ? (
              <StatusBadge status="checked-out" />
            ) : null}
          </View>

          {todayAttendance ? (
            <View style={styles.timeInfo}>
              <View style={styles.timeBlock}>
                <Feather name="log-in" size={20} color={theme.success} />
                <View>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>
                    Check In
                  </ThemedText>
                  <ThemedText type="body" style={styles.timeText}>
                    {formatTime(todayAttendance.checkInTime)}
                  </ThemedText>
                </View>
              </View>

              <View style={styles.timeBlock}>
                <Feather
                  name="log-out"
                  size={20}
                  color={todayAttendance.checkOutTime ? theme.error : theme.textSecondary}
                />
                <View>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>
                    Check Out
                  </ThemedText>
                  <ThemedText type="body" style={styles.timeText}>
                    {todayAttendance.checkOutTime
                      ? formatTime(todayAttendance.checkOutTime)
                      : "--:--"}
                  </ThemedText>
                </View>
              </View>

              <View style={styles.timeBlock}>
                <Feather name="clock" size={20} color={theme.link} />
                <View>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>
                    Duration
                  </ThemedText>
                  <ThemedText type="body" style={styles.timeText}>
                    {getWorkDuration(todayAttendance.checkInTime, todayAttendance.checkOutTime)}
                  </ThemedText>
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.noAttendance}>
              <Feather name="calendar" size={32} color={theme.textSecondary} />
              <ThemedText type="body" style={[styles.noAttendanceText, { color: theme.textSecondary }]}>
                You haven't checked in yet today
              </ThemedText>
            </View>
          )}
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(300).duration(500)}>
        <Card elevation={2} style={styles.locationCard}>
          <View style={styles.locationHeader}>
            <Feather
              name="map-pin"
              size={24}
              color={
                locationStatus === "at-office"
                  ? theme.success
                  : locationStatus === "not-at-office"
                  ? theme.warning
                  : theme.textSecondary
              }
            />
            <View style={styles.locationInfo}>
              <ThemedText type="body" style={styles.locationTitle}>
                {locationStatus === "checking"
                  ? "Checking location..."
                  : locationStatus === "at-office"
                  ? "You're at the office"
                  : locationStatus === "not-at-office"
                  ? "Not at office location"
                  : locationStatus === "no-permission"
                  ? "Location permission required"
                  : "Location unavailable"}
              </ThemedText>
              {distanceFromOffice !== null && locationStatus !== "checking" ? (
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  {distanceFromOffice < 1000
                    ? `${distanceFromOffice}m from office`
                    : `${(distanceFromOffice / 1000).toFixed(1)}km from office`}
                </ThemedText>
              ) : null}
            </View>
          </View>

          {locationStatus === "no-permission" && Platform.OS !== "web" ? (
            <Pressable
              onPress={openSettings}
              style={[styles.permissionButton, { backgroundColor: theme.backgroundSecondary }]}
            >
              <Feather name="settings" size={16} color={theme.link} />
              <ThemedText type="small" style={{ color: theme.link }}>
                Open Settings
              </ThemedText>
            </Pressable>
          ) : null}

          {locationStatus === "checking" ? (
            <ActivityIndicator size="small" color={theme.link} style={styles.locationLoader} />
          ) : null}
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(400).duration(500)} style={animatedButtonStyle}>
        {!todayAttendance ? (
          <Pressable
            onPress={handleCheckIn}
            disabled={!canCheckIn || isCheckingIn}
            style={({ pressed }) => [
              styles.actionButton,
              {
                backgroundColor: canCheckIn ? theme.checkInGreen : theme.backgroundSecondary,
                opacity: pressed ? 0.9 : 1,
                transform: [{ scale: pressed ? 0.98 : 1 }],
              },
            ]}
            testID="button-check-in"
          >
            {isCheckingIn ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <Feather name="log-in" size={24} color={canCheckIn ? "#FFFFFF" : theme.textSecondary} />
                <ThemedText
                  type="h4"
                  style={[styles.actionButtonText, { color: canCheckIn ? "#FFFFFF" : theme.textSecondary }]}
                >
                  Check In
                </ThemedText>
              </>
            )}
          </Pressable>
        ) : isCheckedIn ? (
          <Pressable
            onPress={handleCheckOut}
            disabled={!canCheckOut || isCheckingIn}
            style={({ pressed }) => [
              styles.actionButton,
              {
                backgroundColor: canCheckOut ? theme.checkOutRed : theme.backgroundSecondary,
                opacity: pressed ? 0.9 : 1,
                transform: [{ scale: pressed ? 0.98 : 1 }],
              },
            ]}
            testID="button-check-out"
          >
            {isCheckingIn ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <Feather name="log-out" size={24} color={canCheckOut ? "#FFFFFF" : theme.textSecondary} />
                <ThemedText
                  type="h4"
                  style={[styles.actionButtonText, { color: canCheckOut ? "#FFFFFF" : theme.textSecondary }]}
                >
                  Check Out
                </ThemedText>
              </>
            )}
          </Pressable>
        ) : (
          <View style={[styles.completedCard, { backgroundColor: theme.backgroundSecondary }]}>
            <Feather name="check-circle" size={32} color={theme.success} />
            <ThemedText type="body" style={[styles.completedText, { color: theme.textSecondary }]}>
              Attendance completed for today
            </ThemedText>
          </View>
        )}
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
  greeting: {
    marginBottom: Spacing.xs,
  },
  date: {
    marginBottom: Spacing.xl,
  },
  statusCard: {
    marginBottom: Spacing.lg,
  },
  statusHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  timeInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  timeBlock: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  timeText: {
    fontWeight: "600",
  },
  noAttendance: {
    alignItems: "center",
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  noAttendanceText: {
    textAlign: "center",
  },
  locationCard: {
    marginBottom: Spacing.xl,
  },
  locationHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  locationInfo: {
    flex: 1,
  },
  locationTitle: {
    fontWeight: "600",
    marginBottom: Spacing.xs,
  },
  locationLoader: {
    marginTop: Spacing.md,
  },
  permissionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    marginTop: Spacing.md,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
    padding: Spacing.xl,
    borderRadius: BorderRadius.xl,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  actionButtonText: {
    fontWeight: "700",
  },
  completedCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
    padding: Spacing.xl,
    borderRadius: BorderRadius.xl,
  },
  completedText: {
    textAlign: "center",
  },
});
