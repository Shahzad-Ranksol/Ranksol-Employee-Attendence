import React, { useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  View,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";

import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { storage, Employee, AttendanceRecord, LeaveRequest } from "@/lib/storage";

interface StatCardProps {
  icon: keyof typeof Feather.glyphMap;
  title: string;
  value: string | number;
  subtitle: string;
  color: string;
  delay: number;
}

function StatCard({ icon, title, value, subtitle, color, delay }: StatCardProps) {
  const { theme } = useTheme();

  return (
    <Animated.View entering={FadeInDown.delay(delay).duration(500)} style={styles.statCardWrapper}>
      <Card elevation={2} style={styles.statCard}>
        <View style={[styles.statIcon, { backgroundColor: `${color}15` }]}>
          <Feather name={icon} size={24} color={color} />
        </View>
        <ThemedText type="h2" style={styles.statValue}>
          {value}
        </ThemedText>
        <ThemedText type="body" style={styles.statTitle}>
          {title}
        </ThemedText>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          {subtitle}
        </ThemedText>
      </Card>
    </Animated.View>
  );
}

export default function AdminDashboardScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { user } = useAuth();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [todayAttendance, setTodayAttendance] = useState<AttendanceRecord[]>([]);
  const [pendingLeaves, setPendingLeaves] = useState<LeaveRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [employeesData, attendanceData, leavesData] = await Promise.all([
        storage.getEmployees(),
        storage.getAttendanceByDate(new Date().toISOString().split("T")[0]),
        storage.getLeaveRequests(),
      ]);

      setEmployees(employeesData.filter((e) => !e.isAdmin));
      setTodayAttendance(attendanceData);
      setPendingLeaves(leavesData.filter((l) => l.status === "pending"));
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const checkedInToday = todayAttendance.filter((a) => !a.checkOutTime).length;
  const completedToday = todayAttendance.filter((a) => a.checkOutTime).length;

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
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.adminAccent} />
      }
    >
      <Animated.View entering={FadeInDown.delay(100).duration(500)}>
        <ThemedText type="h3" style={styles.greeting}>
          Welcome, {user?.name?.split(" ")[0]}
        </ThemedText>
        <ThemedText type="body" style={[styles.subtitle, { color: theme.textSecondary }]}>
          Admin Dashboard
        </ThemedText>
      </Animated.View>

      <View style={styles.statsGrid}>
        <StatCard
          icon="users"
          title="Total Employees"
          value={employees.length}
          subtitle="Active staff"
          color={theme.adminAccent}
          delay={150}
        />
        <StatCard
          icon="log-in"
          title="Checked In"
          value={checkedInToday}
          subtitle="Currently working"
          color={theme.success}
          delay={200}
        />
        <StatCard
          icon="check-circle"
          title="Completed"
          value={completedToday}
          subtitle="Finished today"
          color={theme.link}
          delay={250}
        />
        <StatCard
          icon="clock"
          title="Pending Leaves"
          value={pendingLeaves.length}
          subtitle="Awaiting approval"
          color={theme.warning}
          delay={300}
        />
      </View>

      <Animated.View entering={FadeInDown.delay(350).duration(500)}>
        <Card elevation={2} style={styles.recentCard}>
          <View style={styles.cardHeader}>
            <ThemedText type="h4">Today's Activity</ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </ThemedText>
          </View>

          {todayAttendance.length > 0 ? (
            todayAttendance.slice(0, 5).map((record, index) => {
              const employee = employees.find((e) => e.id === record.employeeId);
              return (
                <View
                  key={record.id}
                  style={[
                    styles.activityRow,
                    index < Math.min(4, todayAttendance.length - 1) && {
                      borderBottomWidth: 1,
                      borderBottomColor: theme.border,
                    },
                  ]}
                >
                  <View style={[styles.activityAvatar, { backgroundColor: theme.backgroundSecondary }]}>
                    <ThemedText type="body" style={{ fontWeight: "600" }}>
                      {employee?.name?.charAt(0) || "?"}
                    </ThemedText>
                  </View>
                  <View style={styles.activityInfo}>
                    <ThemedText type="body" style={{ fontWeight: "500" }}>
                      {employee?.name || "Unknown"}
                    </ThemedText>
                    <ThemedText type="small" style={{ color: theme.textSecondary }}>
                      {record.checkOutTime ? "Completed" : "Currently working"}
                    </ThemedText>
                  </View>
                  <View style={[styles.statusDot, { backgroundColor: record.checkOutTime ? theme.success : theme.warning }]} />
                </View>
              );
            })
          ) : (
            <View style={styles.noActivity}>
              <Feather name="inbox" size={32} color={theme.textSecondary} />
              <ThemedText type="body" style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
                No attendance recorded today
              </ThemedText>
            </View>
          )}
        </Card>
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
  subtitle: {
    marginBottom: Spacing.xl,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  statCardWrapper: {
    width: "48%",
    flexGrow: 1,
  },
  statCard: {
    alignItems: "center",
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  statValue: {
    marginBottom: Spacing.xs,
  },
  statTitle: {
    fontWeight: "600",
    marginBottom: Spacing.xs,
    textAlign: "center",
  },
  recentCard: {},
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  activityRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  activityAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  activityInfo: {
    flex: 1,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  noActivity: {
    alignItems: "center",
    padding: Spacing.xl,
  },
});
