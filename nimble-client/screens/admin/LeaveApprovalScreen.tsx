import React, { useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  View,
  Pressable,
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Alert,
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
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { storage, LeaveRequest, Employee, formatDate } from "@/lib/storage";

const LEAVE_TYPES: Record<string, { label: string; icon: keyof typeof Feather.glyphMap }> = {
  sick: { label: "Sick Leave", icon: "thermometer" },
  vacation: { label: "Vacation", icon: "sun" },
  personal: { label: "Personal", icon: "user" },
  other: { label: "Other", icon: "more-horizontal" },
};

export default function LeaveApprovalScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();

  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<"pending" | "all">("pending");

  const loadData = useCallback(async () => {
    try {
      const [requestsData, employeesData] = await Promise.all([
        storage.getLeaveRequests(),
        storage.getEmployees(),
      ]);

      setRequests(
        requestsData.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      );
      setEmployees(employeesData);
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

  const handleApprove = async (request: LeaveRequest) => {
    Alert.alert(
      "Approve Leave",
      "Are you sure you want to approve this leave request?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Approve",
          onPress: async () => {
            try {
              await storage.updateLeaveRequest(request.id, { status: "approved" });
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              loadData();
            } catch (error) {
              console.error("Failed to approve:", error);
              Alert.alert("Error", "Failed to approve leave request");
            }
          },
        },
      ]
    );
  };

  const handleReject = async (request: LeaveRequest) => {
    Alert.alert(
      "Reject Leave",
      "Are you sure you want to reject this leave request?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reject",
          style: "destructive",
          onPress: async () => {
            try {
              await storage.updateLeaveRequest(request.id, { status: "rejected" });
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              loadData();
            } catch (error) {
              console.error("Failed to reject:", error);
              Alert.alert("Error", "Failed to reject leave request");
            }
          },
        },
      ]
    );
  };

  const filteredRequests = filter === "pending" 
    ? requests.filter((r) => r.status === "pending")
    : requests;

  const renderRequest = ({ item, index }: { item: LeaveRequest; index: number }) => {
    const employee = employees.find((e) => e.id === item.employeeId);
    const typeInfo = LEAVE_TYPES[item.leaveType] || LEAVE_TYPES.other;

    return (
      <Animated.View entering={FadeInDown.delay(index * 50).duration(400)}>
        <Card elevation={1} style={styles.requestCard}>
          <View style={styles.requestHeader}>
            <View style={[styles.avatar, { backgroundColor: theme.adminAccent }]}>
              <ThemedText type="body" style={styles.avatarText}>
                {employee?.name?.charAt(0) || "?"}
              </ThemedText>
            </View>
            <View style={styles.requestInfo}>
              <ThemedText type="body" style={styles.employeeName}>
                {employee?.name || "Unknown Employee"}
              </ThemedText>
              <View style={styles.typeRow}>
                <Feather name={typeInfo.icon} size={14} color={theme.textSecondary} />
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  {typeInfo.label}
                </ThemedText>
              </View>
            </View>
            <StatusBadge status={item.status} size="small" />
          </View>

          <View style={[styles.dateRange, { backgroundColor: theme.backgroundSecondary }]}>
            <View style={styles.dateBlock}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                From
              </ThemedText>
              <ThemedText type="body" style={styles.dateText}>
                {item.startDate}
              </ThemedText>
            </View>
            <Feather name="arrow-right" size={16} color={theme.textSecondary} />
            <View style={styles.dateBlock}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                To
              </ThemedText>
              <ThemedText type="body" style={styles.dateText}>
                {item.endDate}
              </ThemedText>
            </View>
          </View>

          <ThemedText type="small" style={[styles.reason, { color: theme.textSecondary }]}>
            {item.reason}
          </ThemedText>

          <ThemedText type="small" style={[styles.requestedOn, { color: theme.textSecondary }]}>
            Requested on {formatDate(item.createdAt)}
          </ThemedText>

          {item.status === "pending" ? (
            <View style={styles.actionButtons}>
              <Pressable
                onPress={() => handleReject(item)}
                style={({ pressed }) => [
                  styles.actionButton,
                  { backgroundColor: `${theme.error}15`, opacity: pressed ? 0.8 : 1 },
                ]}
              >
                <Feather name="x" size={18} color={theme.error} />
                <ThemedText type="small" style={{ color: theme.error, fontWeight: "600" }}>
                  Reject
                </ThemedText>
              </Pressable>
              <Pressable
                onPress={() => handleApprove(item)}
                style={({ pressed }) => [
                  styles.actionButton,
                  { backgroundColor: `${theme.success}15`, opacity: pressed ? 0.8 : 1 },
                ]}
              >
                <Feather name="check" size={18} color={theme.success} />
                <ThemedText type="small" style={{ color: theme.success, fontWeight: "600" }}>
                  Approve
                </ThemedText>
              </Pressable>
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
      <View style={[styles.filterContainer, { paddingTop: headerHeight + Spacing.lg }]}>
        <Pressable
          onPress={() => {
            setFilter("pending");
            Haptics.selectionAsync();
          }}
          style={[
            styles.filterButton,
            {
              backgroundColor: filter === "pending" ? theme.adminAccent : theme.backgroundSecondary,
            },
          ]}
        >
          <ThemedText
            type="small"
            style={{ color: filter === "pending" ? "#FFFFFF" : theme.text, fontWeight: "600" }}
          >
            Pending ({requests.filter((r) => r.status === "pending").length})
          </ThemedText>
        </Pressable>
        <Pressable
          onPress={() => {
            setFilter("all");
            Haptics.selectionAsync();
          }}
          style={[
            styles.filterButton,
            {
              backgroundColor: filter === "all" ? theme.adminAccent : theme.backgroundSecondary,
            },
          ]}
        >
          <ThemedText
            type="small"
            style={{ color: filter === "all" ? "#FFFFFF" : theme.text, fontWeight: "600" }}
          >
            All ({requests.length})
          </ThemedText>
        </Pressable>
      </View>

      <FlatList
        data={filteredRequests}
        keyExtractor={(item) => item.id}
        renderItem={renderRequest}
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
            icon="inbox"
            title={filter === "pending" ? "No Pending Requests" : "No Leave Requests"}
            message={
              filter === "pending"
                ? "There are no leave requests waiting for approval."
                : "No leave requests have been submitted yet."
            }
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
  filterContainer: {
    flexDirection: "row",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  filterButton: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.full,
  },
  requestCard: {
    gap: Spacing.md,
  },
  requestHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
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
  requestInfo: {
    flex: 1,
  },
  employeeName: {
    fontWeight: "600",
    marginBottom: Spacing.xs,
  },
  typeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  dateRange: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  dateBlock: {
    alignItems: "center",
  },
  dateText: {
    fontWeight: "600",
    marginTop: Spacing.xs,
  },
  reason: {
    lineHeight: 20,
  },
  requestedOn: {
    fontStyle: "italic",
  },
  actionButtons: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
  },
});
