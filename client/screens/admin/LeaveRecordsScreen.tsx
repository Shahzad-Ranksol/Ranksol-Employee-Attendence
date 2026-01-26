import React, { useState, useEffect, useCallback } from "react";
import { StyleSheet, View, Pressable, FlatList, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { storage, LeaveRequest, Employee, formatDate } from "@/lib/storage";

interface LeaveWithEmployee extends LeaveRequest {
  employee?: Employee;
}

export default function LeaveRecordsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();

  const [records, setRecords] = useState<LeaveWithEmployee[]>([]);
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [refreshing, setRefreshing] = useState(false);

  const loadRecords = useCallback(async () => {
    const [allRequests, employees] = await Promise.all([
      storage.getLeaveRequests(),
      storage.getEmployees(),
    ]);

    const recordsWithEmployee = allRequests.map((req) => ({
      ...req,
      employee: employees.find((e) => e.id === req.employeeId),
    }));

    const filtered =
      filter === "all"
        ? recordsWithEmployee
        : recordsWithEmployee.filter((r) => r.status === filter);

    setRecords(
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    );
  }, [filter]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRecords();
    setRefreshing(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return theme.success;
      case "rejected":
        return theme.error;
      default:
        return theme.warning;
    }
  };

  const getLeaveTypeIcon = (type: string) => {
    switch (type) {
      case "sick":
        return "thermometer";
      case "vacation":
        return "sun";
      case "personal":
        return "user";
      default:
        return "file-text";
    }
  };

  const getLeaveTypeColor = (type: string) => {
    switch (type) {
      case "sick":
        return theme.error;
      case "vacation":
        return theme.success;
      case "personal":
        return theme.primaryAccent;
      default:
        return theme.textSecondary;
    }
  };

  const filterOptions: Array<{ key: typeof filter; label: string }> = [
    { key: "all", label: "All" },
    { key: "pending", label: "Pending" },
    { key: "approved", label: "Approved" },
    { key: "rejected", label: "Rejected" },
  ];

  const calculateDays = (start: string, end: string) => {
    const startDate = new Date(start);
    const endDate = new Date(end);
    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return diffDays;
  };

  const renderRecord = ({ item, index }: { item: LeaveWithEmployee; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 50).duration(400)}>
      <Card style={styles.recordCard}>
        <View style={styles.recordHeader}>
          <View style={styles.employeeInfo}>
            <View style={[styles.avatar, { backgroundColor: theme.primaryAccent }]}>
              <ThemedText type="body" style={{ color: "#fff", fontWeight: "600" }}>
                {item.employee?.name?.charAt(0).toUpperCase() || "?"}
              </ThemedText>
            </View>
            <View>
              <ThemedText type="body" style={{ fontWeight: "600" }}>
                {item.employee?.name || "Unknown"}
              </ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                {item.employee?.position}
              </ThemedText>
            </View>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(item.status)}20` }]}>
            <ThemedText type="small" style={{ color: getStatusColor(item.status), fontWeight: "600" }}>
              {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
            </ThemedText>
          </View>
        </View>

        <View style={styles.leaveInfo}>
          <View style={[styles.leaveTypeBadge, { backgroundColor: `${getLeaveTypeColor(item.leaveType)}15` }]}>
            <Feather
              name={getLeaveTypeIcon(item.leaveType) as any}
              size={14}
              color={getLeaveTypeColor(item.leaveType)}
            />
            <ThemedText type="small" style={{ color: getLeaveTypeColor(item.leaveType), fontWeight: "500" }}>
              {item.leaveType.charAt(0).toUpperCase() + item.leaveType.slice(1)} Leave
            </ThemedText>
          </View>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {calculateDays(item.startDate, item.endDate)} day(s)
          </ThemedText>
        </View>

        <View style={styles.dateRow}>
          <Feather name="calendar" size={14} color={theme.textSecondary} />
          <ThemedText type="body" style={{ marginLeft: Spacing.xs }}>
            {formatDate(item.startDate)} - {formatDate(item.endDate)}
          </ThemedText>
        </View>

        <View style={[styles.reasonBox, { backgroundColor: theme.backgroundSecondary }]}>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {item.reason}
          </ThemedText>
        </View>

        {item.adminNotes ? (
          <View style={[styles.notesBox, { borderLeftColor: theme.primaryAccent }]}>
            <ThemedText type="small" style={{ color: theme.textSecondary, fontStyle: "italic" }}>
              Admin: {item.adminNotes}
            </ThemedText>
          </View>
        ) : null}

        <View style={styles.footer}>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            Requested on {formatDate(item.createdAt)}
          </ThemedText>
        </View>
      </Card>
    </Animated.View>
  );

  const stats = {
    total: records.length,
    pending: records.filter((r) => r.status === "pending").length,
    approved: records.filter((r) => r.status === "approved").length,
    rejected: records.filter((r) => r.status === "rejected").length,
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <View style={[styles.headerSection, { paddingTop: headerHeight + Spacing.md }]}>
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: theme.backgroundSecondary }]}>
            <ThemedText type="h2" style={{ color: theme.primaryAccent }}>{stats.total}</ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>Total</ThemedText>
          </View>
          <View style={[styles.statCard, { backgroundColor: theme.backgroundSecondary }]}>
            <ThemedText type="h2" style={{ color: theme.warning }}>{stats.pending}</ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>Pending</ThemedText>
          </View>
          <View style={[styles.statCard, { backgroundColor: theme.backgroundSecondary }]}>
            <ThemedText type="h2" style={{ color: theme.success }}>{stats.approved}</ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>Approved</ThemedText>
          </View>
          <View style={[styles.statCard, { backgroundColor: theme.backgroundSecondary }]}>
            <ThemedText type="h2" style={{ color: theme.error }}>{stats.rejected}</ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>Rejected</ThemedText>
          </View>
        </View>

        <View style={[styles.filterRow, { backgroundColor: theme.backgroundSecondary }]}>
          {filterOptions.map((option) => (
            <Pressable
              key={option.key}
              style={[
                styles.filterButton,
                filter === option.key && { backgroundColor: theme.primaryAccent },
              ]}
              onPress={() => setFilter(option.key)}
            >
              <ThemedText
                type="small"
                style={{
                  color: filter === option.key ? "#fff" : theme.textSecondary,
                  fontWeight: "600",
                }}
              >
                {option.label}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      </View>

      <FlatList
        data={records}
        keyExtractor={(item) => item.id}
        renderItem={renderRecord}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{
          paddingTop: Spacing.md,
          paddingBottom: tabBarHeight + Spacing.xl,
          paddingHorizontal: Spacing.lg,
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Feather name="file-text" size={48} color={theme.textSecondary} />
            <ThemedText type="body" style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
              No {filter === "all" ? "" : filter} leave records
            </ThemedText>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerSection: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  statsRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  statCard: {
    flex: 1,
    alignItems: "center",
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  filterRow: {
    flexDirection: "row",
    borderRadius: BorderRadius.md,
    padding: Spacing.xs,
  },
  filterButton: {
    flex: 1,
    paddingVertical: Spacing.sm,
    alignItems: "center",
    borderRadius: BorderRadius.sm,
  },
  recordCard: {
    marginBottom: Spacing.md,
    padding: Spacing.md,
  },
  recordHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  employeeInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  leaveInfo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.sm,
  },
  leaveTypeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  reasonBox: {
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  notesBox: {
    marginTop: Spacing.sm,
    paddingLeft: Spacing.sm,
    borderLeftWidth: 3,
  },
  footer: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl * 2,
  },
});
