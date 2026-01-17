import React, { useState, useEffect, useCallback } from "react";
import { StyleSheet, View, Pressable, TextInput, Alert, FlatList, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { storage, WFHRequest, Employee, formatDate } from "@/lib/storage";

interface WFHRequestWithEmployee extends WFHRequest {
  employee?: Employee;
}

export default function WFHApprovalScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();

  const [requests, setRequests] = useState<WFHRequestWithEmployee[]>([]);
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("pending");
  const [refreshing, setRefreshing] = useState(false);

  const loadRequests = useCallback(async () => {
    const [allRequests, employees] = await Promise.all([
      storage.getWFHRequests(),
      storage.getEmployees(),
    ]);

    const requestsWithEmployee = allRequests.map((req) => ({
      ...req,
      employee: employees.find((e) => e.id === req.employeeId),
    }));

    const filtered =
      filter === "all"
        ? requestsWithEmployee
        : requestsWithEmployee.filter((r) => r.status === filter);

    setRequests(
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    );
  }, [filter]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRequests();
    setRefreshing(false);
  };

  const handleAction = async (id: string, status: "approved" | "rejected", notes?: string) => {
    await storage.updateWFHRequest(id, { status, adminNotes: notes });
    Haptics.notificationAsync(
      status === "approved"
        ? Haptics.NotificationFeedbackType.Success
        : Haptics.NotificationFeedbackType.Warning
    );
    loadRequests();
  };

  const showApprovalDialog = (request: WFHRequestWithEmployee) => {
    Alert.alert(
      "Approve WFH Request",
      `Approve ${request.employee?.name}'s request to work from home?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Approve",
          onPress: () => handleAction(request.id, "approved"),
        },
      ]
    );
  };

  const showRejectDialog = (request: WFHRequestWithEmployee) => {
    Alert.prompt
      ? Alert.prompt(
          "Reject WFH Request",
          "Add a note (optional):",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Reject",
              style: "destructive",
              onPress: (text) => handleAction(request.id, "rejected", text),
            },
          ],
          "plain-text"
        )
      : Alert.alert("Reject WFH Request", `Reject ${request.employee?.name}'s request?`, [
          { text: "Cancel", style: "cancel" },
          {
            text: "Reject",
            style: "destructive",
            onPress: () => handleAction(request.id, "rejected"),
          },
        ]);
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

  const filterOptions: Array<{ key: typeof filter; label: string }> = [
    { key: "pending", label: "Pending" },
    { key: "approved", label: "Approved" },
    { key: "rejected", label: "Rejected" },
    { key: "all", label: "All" },
  ];

  const renderRequest = ({ item, index }: { item: WFHRequestWithEmployee; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 50).duration(400)}>
      <Card style={styles.requestCard}>
        <View style={styles.requestHeader}>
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

        <View style={styles.dateRow}>
          <Feather name="calendar" size={16} color={theme.textSecondary} />
          <ThemedText type="body" style={{ marginLeft: Spacing.xs }}>
            {formatDate(item.startDate)} - {formatDate(item.endDate)}
          </ThemedText>
        </View>

        <View style={[styles.reasonBox, { backgroundColor: theme.backgroundSecondary }]}>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {item.reason}
          </ThemedText>
        </View>

        {item.status === "pending" ? (
          <View style={styles.actionButtons}>
            <Pressable
              style={[styles.rejectButton, { borderColor: theme.error }]}
              onPress={() => showRejectDialog(item)}
            >
              <Feather name="x" size={18} color={theme.error} />
              <ThemedText type="body" style={{ color: theme.error }}>
                Reject
              </ThemedText>
            </Pressable>
            <Pressable
              style={[styles.approveButton, { backgroundColor: theme.success }]}
              onPress={() => showApprovalDialog(item)}
            >
              <Feather name="check" size={18} color="#fff" />
              <ThemedText type="body" style={{ color: "#fff", fontWeight: "600" }}>
                Approve
              </ThemedText>
            </Pressable>
          </View>
        ) : null}
      </Card>
    </Animated.View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <View style={[styles.filterContainer, { paddingTop: headerHeight + Spacing.md }]}>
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
        data={requests}
        keyExtractor={(item) => item.id}
        renderItem={renderRequest}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{
          paddingTop: Spacing.md,
          paddingBottom: tabBarHeight + Spacing.xl,
          paddingHorizontal: Spacing.lg,
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Feather name="home" size={48} color={theme.textSecondary} />
            <ThemedText type="body" style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
              No {filter === "all" ? "" : filter} WFH requests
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
  filterContainer: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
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
  requestCard: {
    marginBottom: Spacing.md,
    padding: Spacing.md,
  },
  requestHeader: {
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
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  reasonBox: {
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.md,
  },
  actionButtons: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  rejectButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  approveButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl * 2,
  },
});
