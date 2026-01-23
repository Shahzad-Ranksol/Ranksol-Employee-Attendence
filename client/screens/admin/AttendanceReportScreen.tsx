import React, { useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  View,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";

import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import {
  storage,
  AttendanceRecord,
  Employee,
  LeaveRequest,
  WFHRequest,
  getWorkDuration,
} from "@/lib/storage";

type ReportTab = "overview" | "attendance" | "leaves" | "employees";

interface MonthlyStats {
  totalDays: number;
  presentDays: number;
  wfhDays: number;
  avgHoursWorked: number;
}

interface LeaveStats {
  pending: number;
  approved: number;
  rejected: number;
  byType: { [key: string]: number };
}

interface EmployeeStats {
  id: string;
  name: string;
  totalDays: number;
  avgHours: number;
  wfhPercent: number;
}

export default function AttendanceReportScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const screenWidth = Dimensions.get("window").width;

  const [activeTab, setActiveTab] = useState<ReportTab>("overview");
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(new Date());

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [allAttendance, setAllAttendance] = useState<AttendanceRecord[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [wfhRequests, setWfhRequests] = useState<WFHRequest[]>([]);

  const [monthlyStats, setMonthlyStats] = useState<MonthlyStats>({
    totalDays: 0,
    presentDays: 0,
    wfhDays: 0,
    avgHoursWorked: 0,
  });
  const [leaveStats, setLeaveStats] = useState<LeaveStats>({
    pending: 0,
    approved: 0,
    rejected: 0,
    byType: {},
  });
  const [employeeStats, setEmployeeStats] = useState<EmployeeStats[]>([]);

  const loadData = useCallback(async () => {
    try {
      const [employeesData, attendanceData, leavesData, wfhData] = await Promise.all([
        storage.getEmployees(),
        storage.getAttendance(),
        storage.getLeaveRequests(),
        storage.getWFHRequests(),
      ]);

      const nonAdminEmployees = employeesData.filter((e) => !e.isAdmin);
      setEmployees(nonAdminEmployees);
      setAllAttendance(attendanceData);
      setLeaveRequests(leavesData);
      setWfhRequests(wfhData);

      calculateStats(nonAdminEmployees, attendanceData, leavesData, selectedMonth);
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [selectedMonth]);

  const calculateStats = (
    emps: Employee[],
    attendance: AttendanceRecord[],
    leaves: LeaveRequest[],
    month: Date
  ) => {
    const monthStart = new Date(month.getFullYear(), month.getMonth(), 1);
    const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 0);

    const monthAttendance = attendance.filter((a) => {
      const date = new Date(a.date);
      return date >= monthStart && date <= monthEnd;
    });

    let totalHours = 0;
    let completedRecords = 0;
    monthAttendance.forEach((a) => {
      if (a.checkOutTime) {
        const start = new Date(a.checkInTime);
        const end = new Date(a.checkOutTime);
        const hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
        totalHours += hours;
        completedRecords++;
      }
    });

    const uniqueDays = new Set(monthAttendance.map((a) => a.date)).size;
    const wfhDays = monthAttendance.filter((a) => a.isWorkFromHome).length;

    setMonthlyStats({
      totalDays: uniqueDays,
      presentDays: monthAttendance.length,
      wfhDays,
      avgHoursWorked: completedRecords > 0 ? totalHours / completedRecords : 0,
    });

    const lStats: LeaveStats = {
      pending: leaves.filter((l) => l.status === "pending").length,
      approved: leaves.filter((l) => l.status === "approved").length,
      rejected: leaves.filter((l) => l.status === "rejected").length,
      byType: {},
    };
    leaves.forEach((l) => {
      lStats.byType[l.leaveType] = (lStats.byType[l.leaveType] || 0) + 1;
    });
    setLeaveStats(lStats);

    const empStats: EmployeeStats[] = emps.map((emp) => {
      const empAttendance = monthAttendance.filter((a) => a.employeeId === emp.id);
      let empHours = 0;
      let empCompleted = 0;
      empAttendance.forEach((a) => {
        if (a.checkOutTime) {
          const start = new Date(a.checkInTime);
          const end = new Date(a.checkOutTime);
          empHours += (end.getTime() - start.getTime()) / (1000 * 60 * 60);
          empCompleted++;
        }
      });
      const wfhCount = empAttendance.filter((a) => a.isWorkFromHome).length;
      return {
        id: emp.id,
        name: emp.name,
        totalDays: empAttendance.length,
        avgHours: empCompleted > 0 ? empHours / empCompleted : 0,
        wfhPercent: empAttendance.length > 0 ? (wfhCount / empAttendance.length) * 100 : 0,
      };
    });
    setEmployeeStats(empStats.sort((a, b) => b.totalDays - a.totalDays));
  };

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const changeMonth = (delta: number) => {
    const newMonth = new Date(selectedMonth);
    newMonth.setMonth(newMonth.getMonth() + delta);
    setSelectedMonth(newMonth);
    Haptics.selectionAsync();
  };

  const formatMonth = (date: Date) => {
    return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  };

  const tabs: { key: ReportTab; label: string; icon: keyof typeof Feather.glyphMap }[] = [
    { key: "overview", label: "Overview", icon: "pie-chart" },
    { key: "attendance", label: "Attendance", icon: "calendar" },
    { key: "leaves", label: "Leaves", icon: "file-text" },
    { key: "employees", label: "Employees", icon: "users" },
  ];

  const renderProgressBar = (value: number, max: number, color: string) => {
    const percent = max > 0 ? (value / max) * 100 : 0;
    return (
      <View style={[styles.progressBar, { backgroundColor: theme.backgroundSecondary }]}>
        <View style={[styles.progressFill, { width: `${Math.min(percent, 100)}%`, backgroundColor: color }]} />
      </View>
    );
  };

  const renderOverviewTab = () => (
    <View style={styles.tabContent}>
      <Animated.View entering={FadeInDown.delay(100).duration(400)}>
        <ThemedText type="h4" style={styles.sectionTitle}>Monthly Summary</ThemedText>
        <Card elevation={2} style={styles.summaryCard}>
          <View style={styles.summaryGrid}>
            <View style={styles.summaryItem}>
              <View style={[styles.summaryIcon, { backgroundColor: `${theme.adminAccent}15` }]}>
                <Feather name="calendar" size={24} color={theme.adminAccent} />
              </View>
              <ThemedText type="h3">{monthlyStats.totalDays}</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>Working Days</ThemedText>
            </View>
            <View style={styles.summaryItem}>
              <View style={[styles.summaryIcon, { backgroundColor: `${theme.success}15` }]}>
                <Feather name="check-circle" size={24} color={theme.success} />
              </View>
              <ThemedText type="h3">{monthlyStats.presentDays}</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>Records</ThemedText>
            </View>
            <View style={styles.summaryItem}>
              <View style={[styles.summaryIcon, { backgroundColor: `${theme.link}15` }]}>
                <Feather name="home" size={24} color={theme.link} />
              </View>
              <ThemedText type="h3">{monthlyStats.wfhDays}</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>WFH Days</ThemedText>
            </View>
            <View style={styles.summaryItem}>
              <View style={[styles.summaryIcon, { backgroundColor: `${theme.warning}15` }]}>
                <Feather name="clock" size={24} color={theme.warning} />
              </View>
              <ThemedText type="h3">{monthlyStats.avgHoursWorked.toFixed(1)}</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>Avg Hours</ThemedText>
            </View>
          </View>
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(200).duration(400)}>
        <ThemedText type="h4" style={styles.sectionTitle}>Leave Overview</ThemedText>
        <Card elevation={2} style={styles.leaveOverviewCard}>
          <View style={styles.leaveStatRow}>
            <View style={styles.leaveStatItem}>
              <Feather name="clock" size={20} color={theme.warning} />
              <ThemedText type="body" style={styles.leaveStatValue}>{leaveStats.pending}</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>Pending</ThemedText>
            </View>
            <View style={styles.leaveStatItem}>
              <Feather name="check" size={20} color={theme.success} />
              <ThemedText type="body" style={styles.leaveStatValue}>{leaveStats.approved}</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>Approved</ThemedText>
            </View>
            <View style={styles.leaveStatItem}>
              <Feather name="x" size={20} color={theme.error} />
              <ThemedText type="body" style={styles.leaveStatValue}>{leaveStats.rejected}</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>Rejected</ThemedText>
            </View>
          </View>
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(300).duration(400)}>
        <ThemedText type="h4" style={styles.sectionTitle}>Top Performers</ThemedText>
        <Card elevation={2}>
          {employeeStats.slice(0, 5).map((emp, index) => (
            <View
              key={emp.id}
              style={[
                styles.performerRow,
                index < Math.min(4, employeeStats.length - 1) && {
                  borderBottomWidth: 1,
                  borderBottomColor: theme.border,
                },
              ]}
            >
              <View style={[styles.rankBadge, { backgroundColor: index < 3 ? theme.adminAccent : theme.backgroundSecondary }]}>
                <ThemedText type="small" style={{ color: index < 3 ? "#FFFFFF" : theme.text, fontWeight: "600" }}>
                  {index + 1}
                </ThemedText>
              </View>
              <View style={styles.performerInfo}>
                <ThemedText type="body" style={{ fontWeight: "500" }}>{emp.name}</ThemedText>
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  {emp.totalDays} days - Avg {emp.avgHours.toFixed(1)}h
                </ThemedText>
              </View>
              {emp.wfhPercent > 0 ? (
                <View style={[styles.wfhTag, { backgroundColor: theme.backgroundSecondary }]}>
                  <Feather name="home" size={12} color={theme.textSecondary} />
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>
                    {emp.wfhPercent.toFixed(0)}%
                  </ThemedText>
                </View>
              ) : null}
            </View>
          ))}
          {employeeStats.length === 0 ? (
            <View style={styles.emptyState}>
              <Feather name="users" size={32} color={theme.textSecondary} />
              <ThemedText type="body" style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
                No attendance data yet
              </ThemedText>
            </View>
          ) : null}
        </Card>
      </Animated.View>
    </View>
  );

  const renderAttendanceTab = () => {
    const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const attendanceByDay: { [key: string]: number } = {};
    
    allAttendance.forEach((a) => {
      const day = new Date(a.date).getDay();
      const dayName = weekdays[(day + 6) % 7];
      attendanceByDay[dayName] = (attendanceByDay[dayName] || 0) + 1;
    });

    const maxCount = Math.max(...Object.values(attendanceByDay), 1);

    return (
      <View style={styles.tabContent}>
        <Animated.View entering={FadeInDown.delay(100).duration(400)}>
          <ThemedText type="h4" style={styles.sectionTitle}>Attendance by Day</ThemedText>
          <Card elevation={2}>
            <View style={styles.barChartContainer}>
              {weekdays.map((day) => (
                <View key={day} style={styles.barColumn}>
                  <ThemedText type="small" style={{ color: theme.textSecondary, marginBottom: Spacing.xs }}>
                    {attendanceByDay[day] || 0}
                  </ThemedText>
                  <View style={styles.barWrapper}>
                    <View
                      style={[
                        styles.bar,
                        {
                          height: `${((attendanceByDay[day] || 0) / maxCount) * 100}%`,
                          backgroundColor: theme.adminAccent,
                        },
                      ]}
                    />
                  </View>
                  <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: Spacing.xs }}>
                    {day}
                  </ThemedText>
                </View>
              ))}
            </View>
          </Card>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(400)}>
          <ThemedText type="h4" style={styles.sectionTitle}>Work Location Split</ThemedText>
          <Card elevation={2}>
            <View style={styles.splitContainer}>
              <View style={styles.splitItem}>
                <ThemedText type="h2" style={{ color: theme.success }}>
                  {allAttendance.filter((a) => !a.isWorkFromHome).length}
                </ThemedText>
                <ThemedText type="body">Office</ThemedText>
                {renderProgressBar(
                  allAttendance.filter((a) => !a.isWorkFromHome).length,
                  allAttendance.length,
                  theme.success
                )}
              </View>
              <View style={styles.splitDivider} />
              <View style={styles.splitItem}>
                <ThemedText type="h2" style={{ color: theme.link }}>
                  {allAttendance.filter((a) => a.isWorkFromHome).length}
                </ThemedText>
                <ThemedText type="body">Work From Home</ThemedText>
                {renderProgressBar(
                  allAttendance.filter((a) => a.isWorkFromHome).length,
                  allAttendance.length,
                  theme.link
                )}
              </View>
            </View>
          </Card>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300).duration(400)}>
          <ThemedText type="h4" style={styles.sectionTitle}>Completion Rate</ThemedText>
          <Card elevation={2}>
            <View style={styles.completionContainer}>
              <View style={styles.completionCircle}>
                <ThemedText type="h2">
                  {allAttendance.length > 0
                    ? Math.round((allAttendance.filter((a) => a.checkOutTime).length / allAttendance.length) * 100)
                    : 0}%
                </ThemedText>
                <ThemedText type="small" style={{ color: theme.textSecondary }}>Completed</ThemedText>
              </View>
              <View style={styles.completionStats}>
                <View style={styles.completionStatRow}>
                  <Feather name="check-circle" size={16} color={theme.success} />
                  <ThemedText type="body">Checked Out: {allAttendance.filter((a) => a.checkOutTime).length}</ThemedText>
                </View>
                <View style={styles.completionStatRow}>
                  <Feather name="clock" size={16} color={theme.warning} />
                  <ThemedText type="body">Still Active: {allAttendance.filter((a) => !a.checkOutTime).length}</ThemedText>
                </View>
              </View>
            </View>
          </Card>
        </Animated.View>
      </View>
    );
  };

  const renderLeavesTab = () => {
    const leaveTypes = ["sick", "vacation", "personal", "other"];
    const maxLeaveType = Math.max(...leaveTypes.map((t) => leaveStats.byType[t] || 0), 1);

    return (
      <View style={styles.tabContent}>
        <Animated.View entering={FadeInDown.delay(100).duration(400)}>
          <ThemedText type="h4" style={styles.sectionTitle}>Leave Status Summary</ThemedText>
          <Card elevation={2}>
            <View style={styles.leaveStatusGrid}>
              <View style={[styles.leaveStatusCard, { backgroundColor: `${theme.warning}15` }]}>
                <Feather name="clock" size={28} color={theme.warning} />
                <ThemedText type="h2" style={{ marginTop: Spacing.sm }}>{leaveStats.pending}</ThemedText>
                <ThemedText type="body">Pending</ThemedText>
              </View>
              <View style={[styles.leaveStatusCard, { backgroundColor: `${theme.success}15` }]}>
                <Feather name="check-circle" size={28} color={theme.success} />
                <ThemedText type="h2" style={{ marginTop: Spacing.sm }}>{leaveStats.approved}</ThemedText>
                <ThemedText type="body">Approved</ThemedText>
              </View>
              <View style={[styles.leaveStatusCard, { backgroundColor: `${theme.error}15` }]}>
                <Feather name="x-circle" size={28} color={theme.error} />
                <ThemedText type="h2" style={{ marginTop: Spacing.sm }}>{leaveStats.rejected}</ThemedText>
                <ThemedText type="body">Rejected</ThemedText>
              </View>
            </View>
          </Card>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(400)}>
          <ThemedText type="h4" style={styles.sectionTitle}>Leave by Type</ThemedText>
          <Card elevation={2}>
            {leaveTypes.map((type, index) => (
              <View
                key={type}
                style={[
                  styles.leaveTypeRow,
                  index < leaveTypes.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: theme.border,
                  },
                ]}
              >
                <View style={styles.leaveTypeInfo}>
                  <Feather
                    name={type === "sick" ? "thermometer" : type === "vacation" ? "sun" : type === "personal" ? "user" : "file"}
                    size={20}
                    color={theme.adminAccent}
                  />
                  <ThemedText type="body" style={{ textTransform: "capitalize", marginLeft: Spacing.md }}>
                    {type}
                  </ThemedText>
                </View>
                <View style={styles.leaveTypeBar}>
                  {renderProgressBar(leaveStats.byType[type] || 0, maxLeaveType, theme.adminAccent)}
                </View>
                <ThemedText type="body" style={{ fontWeight: "600", minWidth: 30, textAlign: "right" }}>
                  {leaveStats.byType[type] || 0}
                </ThemedText>
              </View>
            ))}
          </Card>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300).duration(400)}>
          <ThemedText type="h4" style={styles.sectionTitle}>WFH Requests</ThemedText>
          <Card elevation={2}>
            <View style={styles.wfhStatsRow}>
              <View style={styles.wfhStatItem}>
                <ThemedText type="h3">{wfhRequests.filter((w) => w.status === "pending").length}</ThemedText>
                <ThemedText type="small" style={{ color: theme.warning }}>Pending</ThemedText>
              </View>
              <View style={styles.wfhStatItem}>
                <ThemedText type="h3">{wfhRequests.filter((w) => w.status === "approved").length}</ThemedText>
                <ThemedText type="small" style={{ color: theme.success }}>Approved</ThemedText>
              </View>
              <View style={styles.wfhStatItem}>
                <ThemedText type="h3">{wfhRequests.filter((w) => w.status === "rejected").length}</ThemedText>
                <ThemedText type="small" style={{ color: theme.error }}>Rejected</ThemedText>
              </View>
            </View>
          </Card>
        </Animated.View>
      </View>
    );
  };

  const renderEmployeesTab = () => (
    <View style={styles.tabContent}>
      <Animated.View entering={FadeInDown.delay(100).duration(400)}>
        <ThemedText type="h4" style={styles.sectionTitle}>Employee Performance</ThemedText>
        {employeeStats.map((emp, index) => (
          <Card key={emp.id} elevation={1} style={styles.employeeCard}>
            <View style={styles.employeeHeader}>
              <View style={[styles.employeeAvatar, { backgroundColor: theme.adminAccent }]}>
                <ThemedText type="body" style={{ color: "#FFFFFF", fontWeight: "600" }}>
                  {emp.name.charAt(0)}
                </ThemedText>
              </View>
              <View style={styles.employeeInfo}>
                <ThemedText type="body" style={{ fontWeight: "600" }}>{emp.name}</ThemedText>
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  {emp.totalDays} attendance records this month
                </ThemedText>
              </View>
            </View>
            <View style={styles.employeeMetrics}>
              <View style={styles.metricItem}>
                <Feather name="clock" size={16} color={theme.link} />
                <ThemedText type="small">Avg: {emp.avgHours.toFixed(1)}h</ThemedText>
              </View>
              <View style={styles.metricItem}>
                <Feather name="home" size={16} color={theme.success} />
                <ThemedText type="small">WFH: {emp.wfhPercent.toFixed(0)}%</ThemedText>
              </View>
              <View style={styles.metricItem}>
                <Feather name="calendar" size={16} color={theme.warning} />
                <ThemedText type="small">Days: {emp.totalDays}</ThemedText>
              </View>
            </View>
            {renderProgressBar(emp.totalDays, Math.max(...employeeStats.map((e) => e.totalDays), 1), theme.adminAccent)}
          </Card>
        ))}
        {employeeStats.length === 0 ? (
          <Card elevation={1}>
            <View style={styles.emptyState}>
              <Feather name="users" size={48} color={theme.textSecondary} />
              <ThemedText type="body" style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
                No employee data available
              </ThemedText>
            </View>
          </Card>
        ) : null}
      </Animated.View>
    </View>
  );

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator size="large" color={theme.adminAccent} />
      </View>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <KeyboardAwareScrollViewCompat
        style={styles.scrollView}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.md,
          paddingBottom: tabBarHeight + Spacing.xl,
          paddingHorizontal: Spacing.lg,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.adminAccent} />
        }
      >
        <View style={styles.monthSelector}>
          <Pressable
            onPress={() => changeMonth(-1)}
            style={({ pressed }) => [
              styles.monthButton,
              { backgroundColor: theme.backgroundSecondary, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Feather name="chevron-left" size={24} color={theme.text} />
          </Pressable>
          <ThemedText type="h4">{formatMonth(selectedMonth)}</ThemedText>
          <Pressable
            onPress={() => changeMonth(1)}
            style={({ pressed }) => [
              styles.monthButton,
              { backgroundColor: theme.backgroundSecondary, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Feather name="chevron-right" size={24} color={theme.text} />
          </Pressable>
        </View>

        <View style={styles.tabBar}>
          {tabs.map((tab) => (
            <Pressable
              key={tab.key}
              onPress={() => {
                setActiveTab(tab.key);
                Haptics.selectionAsync();
              }}
              style={[
                styles.tab,
                activeTab === tab.key && { backgroundColor: theme.adminAccent },
              ]}
            >
              <Feather
                name={tab.icon}
                size={16}
                color={activeTab === tab.key ? "#FFFFFF" : theme.textSecondary}
              />
              <ThemedText
                type="small"
                style={{
                  color: activeTab === tab.key ? "#FFFFFF" : theme.textSecondary,
                  fontWeight: activeTab === tab.key ? "600" : "400",
                }}
              >
                {tab.label}
              </ThemedText>
            </Pressable>
          ))}
        </View>

        {activeTab === "overview" && renderOverviewTab()}
        {activeTab === "attendance" && renderAttendanceTab()}
        {activeTab === "leaves" && renderLeavesTab()}
        {activeTab === "employees" && renderEmployeesTab()}
      </KeyboardAwareScrollViewCompat>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  monthSelector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.lg,
  },
  monthButton: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
  },
  tabBar: {
    flexDirection: "row",
    gap: Spacing.xs,
    marginBottom: Spacing.lg,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  tabContent: {
    gap: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  summaryCard: {},
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.lg,
  },
  summaryItem: {
    flex: 1,
    minWidth: "40%",
    alignItems: "center",
  },
  summaryIcon: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  leaveOverviewCard: {},
  leaveStatRow: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  leaveStatItem: {
    alignItems: "center",
    gap: Spacing.xs,
  },
  leaveStatValue: {
    fontWeight: "700",
    fontSize: 20,
  },
  performerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  rankBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  performerInfo: {
    flex: 1,
  },
  wfhTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  emptyState: {
    alignItems: "center",
    padding: Spacing.xl,
  },
  barChartContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    height: 150,
  },
  barColumn: {
    flex: 1,
    alignItems: "center",
  },
  barWrapper: {
    flex: 1,
    width: "60%",
    justifyContent: "flex-end",
  },
  bar: {
    width: "100%",
    borderRadius: BorderRadius.sm,
    minHeight: 4,
  },
  splitContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  splitItem: {
    flex: 1,
    alignItems: "center",
    gap: Spacing.sm,
  },
  splitDivider: {
    width: 1,
    height: 80,
    backgroundColor: "#E5E5E5",
    marginHorizontal: Spacing.lg,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    width: "100%",
    marginTop: Spacing.sm,
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  completionContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xl,
  },
  completionCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: "#E5E5E5",
    justifyContent: "center",
    alignItems: "center",
  },
  completionStats: {
    flex: 1,
    gap: Spacing.md,
  },
  completionStatRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  leaveStatusGrid: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  leaveStatusCard: {
    flex: 1,
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  leaveTypeRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  leaveTypeInfo: {
    flexDirection: "row",
    alignItems: "center",
    minWidth: 100,
  },
  leaveTypeBar: {
    flex: 1,
  },
  wfhStatsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  wfhStatItem: {
    alignItems: "center",
    gap: Spacing.xs,
  },
  employeeCard: {
    marginBottom: Spacing.md,
  },
  employeeHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  employeeAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  employeeInfo: {
    flex: 1,
  },
  employeeMetrics: {
    flexDirection: "row",
    gap: Spacing.lg,
    marginBottom: Spacing.md,
  },
  metricItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
});
