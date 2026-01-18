import React, { useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  View,
  Pressable,
  ActivityIndicator,
  FlatList,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import {
  storage,
  AttendanceRecord,
  Employee,
  formatTime,
  getWorkDuration,
} from "@/lib/storage";

export default function AttendanceReportScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);

  const loadData = useCallback(async () => {
    try {
      const [recordsData, employeesData] = await Promise.all([
        storage.getAttendanceByDate(selectedDate),
        storage.getEmployees(),
      ]);

      setRecords(recordsData);
      setEmployees(employeesData);
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const changeDate = (days: number) => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + days);
    setSelectedDate(current.toISOString().split("T")[0]);
    Haptics.selectionAsync();
  };

  const formatDisplayDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const renderRecord = ({ item, index }: { item: AttendanceRecord; index: number }) => {
    const employee = employees.find((e) => e.id === item.employeeId);
    const isComplete = !!item.checkOutTime;

    return (
      <Animated.View entering={FadeInDown.delay(index * 50).duration(400)}>
        <Card elevation={1} style={styles.recordCard}>
          <View style={styles.recordHeader}>
            <View style={[styles.avatar, { backgroundColor: theme.adminAccent }]}>
              <ThemedText type="body" style={styles.avatarText}>
                {employee?.name?.charAt(0) || "?"}
              </ThemedText>
            </View>
            <View style={styles.recordInfo}>
              <ThemedText type="body" style={styles.employeeName}>
                {employee?.name || "Unknown Employee"}
              </ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                {employee?.position || "No position"}
              </ThemedText>
            </View>
            <View
              style={[
                styles.statusIndicator,
                { backgroundColor: isComplete ? theme.success : theme.warning },
              ]}
            >
              <ThemedText type="small" style={styles.statusText}>
                {isComplete ? "Done" : "Active"}
              </ThemedText>
            </View>
          </View>

          <View style={styles.timesContainer}>
            <View style={styles.timeBlock}>
              <View style={[styles.timeIcon, { backgroundColor: `${theme.success}15` }]}>
                <Feather name="log-in" size={16} color={theme.success} />
              </View>
              <View>
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  In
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
                  Out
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

          {item.isWorkFromHome ? (
            <View style={[styles.wfhBadge, { backgroundColor: theme.backgroundSecondary }]}>
              <Feather name="home" size={14} color={theme.textSecondary} />
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                Work from Home
              </ThemedText>
            </View>
          ) : null}
        </Card>
      </Animated.View>
    );
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator size="large" color={theme.adminAccent} />
      </View>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.dateSelector, { paddingTop: headerHeight + Spacing.lg }]}>
        <Pressable
          onPress={() => changeDate(-1)}
          style={({ pressed }) => [
            styles.dateButton,
            { backgroundColor: theme.backgroundSecondary, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Feather name="chevron-left" size={24} color={theme.text} />
        </Pressable>

        <View style={styles.dateDisplay}>
          <ThemedText type="body" style={styles.dateText}>
            {formatDisplayDate(selectedDate)}
          </ThemedText>
          {selectedDate === new Date().toISOString().split("T")[0] ? (
            <View style={[styles.todayBadge, { backgroundColor: theme.adminAccent }]}>
              <ThemedText type="small" style={{ color: "#FFFFFF", fontWeight: "600" }}>
                Today
              </ThemedText>
            </View>
          ) : null}
        </View>

        <Pressable
          onPress={() => changeDate(1)}
          style={({ pressed }) => [
            styles.dateButton,
            { backgroundColor: theme.backgroundSecondary, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Feather name="chevron-right" size={24} color={theme.text} />
        </Pressable>
      </View>

      <View style={[styles.summary, { backgroundColor: theme.backgroundSecondary }]}>
        <View style={styles.summaryItem}>
          <ThemedText type="h4" style={{ color: theme.adminAccent }}>
            {records.length}
          </ThemedText>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            Total
          </ThemedText>
        </View>
        <View style={[styles.summaryDivider, { backgroundColor: theme.border }]} />
        <View style={styles.summaryItem}>
          <ThemedText type="h4" style={{ color: theme.success }}>
            {records.filter((r) => !r.isWorkFromHome).length}
          </ThemedText>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            Office
          </ThemedText>
        </View>
        <View style={[styles.summaryDivider, { backgroundColor: theme.border }]} />
        <View style={styles.summaryItem}>
          <ThemedText type="h4" style={{ color: theme.link }}>
            {records.filter((r) => r.isWorkFromHome).length}
          </ThemedText>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            WFH
          </ThemedText>
        </View>
        <View style={[styles.summaryDivider, { backgroundColor: theme.border }]} />
        <View style={styles.summaryItem}>
          <ThemedText type="h4" style={{ color: theme.warning }}>
            {records.filter((r) => !r.checkOutTime).length}
          </ThemedText>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            Active
          </ThemedText>
        </View>
      </View>

      <FlatList
        data={records}
        keyExtractor={(item) => item.id}
        renderItem={renderRecord}
        contentContainerStyle={{
          paddingTop: Spacing.md,
          paddingBottom: tabBarHeight + Spacing.xl,
          paddingHorizontal: Spacing.lg,
          flexGrow: 1,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.adminAccent} />
        }
        ListEmptyComponent={
          <EmptyState
            icon="calendar"
            title="No Records"
            message={`No attendance records found for ${formatDisplayDate(selectedDate)}.`}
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
  dateSelector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  dateButton: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
  },
  dateDisplay: {
    alignItems: "center",
    gap: Spacing.xs,
  },
  dateText: {
    fontWeight: "600",
  },
  todayBadge: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  summary: {
    flexDirection: "row",
    marginHorizontal: Spacing.lg,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  summaryItem: {
    flex: 1,
    alignItems: "center",
  },
  summaryDivider: {
    width: 1,
    height: "100%",
  },
  recordCard: {},
  recordHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  recordInfo: {
    flex: 1,
  },
  employeeName: {
    fontWeight: "600",
    marginBottom: Spacing.xs,
  },
  statusIndicator: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  statusText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 12,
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
  wfhBadge: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    marginTop: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
});
