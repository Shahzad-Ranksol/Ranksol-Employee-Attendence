import React, { useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  View,
  ActivityIndicator,
  FlatList,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import {
  storage,
  AttendanceRecord,
  formatDate,
  formatTime,
  getWorkDuration,
} from "@/lib/storage";

export default function AttendanceHistoryScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { user } = useAuth();

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadRecords = useCallback(async () => {
    if (!user) return;
    
    try {
      const data = await storage.getAttendanceByEmployee(user.id);
      setRecords(data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    } catch (error) {
      console.error("Failed to load records:", error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadRecords();
  }, [loadRecords]);

  const renderRecord = ({ item, index }: { item: AttendanceRecord; index: number }) => {
    const isComplete = !!item.checkOutTime;

    return (
      <Animated.View entering={FadeInDown.delay(index * 50).duration(400)}>
        <Card elevation={1} style={styles.recordCard}>
          <View style={styles.recordHeader}>
            <View style={styles.dateContainer}>
              <Feather name="calendar" size={18} color={theme.link} />
              <ThemedText type="body" style={styles.dateText}>
                {formatDate(item.date)}
              </ThemedText>
            </View>
            {item.isWorkFromHome ? (
              <View style={[styles.wfhBadge, { backgroundColor: theme.backgroundSecondary }]}>
                <Feather name="home" size={14} color={theme.textSecondary} />
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  WFH
                </ThemedText>
              </View>
            ) : null}
          </View>

          <View style={styles.timesContainer}>
            <View style={styles.timeBlock}>
              <View style={[styles.timeIcon, { backgroundColor: `${theme.success}15` }]}>
                <Feather name="log-in" size={16} color={theme.success} />
              </View>
              <View>
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  Check In
                </ThemedText>
                <ThemedText type="body" style={styles.timeText}>
                  {formatTime(item.checkInTime)}
                </ThemedText>
              </View>
            </View>

            <View style={styles.timeBlock}>
              <View
                style={[
                  styles.timeIcon,
                  { backgroundColor: isComplete ? `${theme.error}15` : theme.backgroundSecondary },
                ]}
              >
                <Feather
                  name="log-out"
                  size={16}
                  color={isComplete ? theme.error : theme.textSecondary}
                />
              </View>
              <View>
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  Check Out
                </ThemedText>
                <ThemedText type="body" style={styles.timeText}>
                  {item.checkOutTime ? formatTime(item.checkOutTime) : "--:--"}
                </ThemedText>
              </View>
            </View>

            <View style={styles.timeBlock}>
              <View style={[styles.timeIcon, { backgroundColor: `${theme.link}15` }]}>
                <Feather name="clock" size={16} color={theme.link} />
              </View>
              <View>
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  Duration
                </ThemedText>
                <ThemedText type="body" style={styles.timeText}>
                  {getWorkDuration(item.checkInTime, item.checkOutTime)}
                </ThemedText>
              </View>
            </View>
          </View>
        </Card>
      </Animated.View>
    );
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator size="large" color={theme.link} />
      </View>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={records}
        keyExtractor={(item) => item.id}
        renderItem={renderRecord}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: tabBarHeight + Spacing.xl,
          paddingHorizontal: Spacing.lg,
          flexGrow: 1,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.link} />
        }
        ListEmptyComponent={
          <EmptyState
            icon="clock"
            title="No Attendance Records"
            message="Your attendance history will appear here once you start checking in."
          />
        }
        ItemSeparatorComponent={() => <View style={{ height: Spacing.md }} />}
      />
    </ThemedView>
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
  recordCard: {},
  recordHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  dateContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  dateText: {
    fontWeight: "600",
  },
  wfhBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  timesContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  timeBlock: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  timeIcon: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  timeText: {
    fontWeight: "600",
  },
});
