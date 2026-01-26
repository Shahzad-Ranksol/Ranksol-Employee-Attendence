import React, { useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  View,
  Pressable,
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Modal,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Card } from "@/components/Card";
import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/EmptyState";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { storage, LeaveRequest, formatDate } from "@/lib/storage";

const LEAVE_TYPES: { value: LeaveRequest["leaveType"]; label: string; icon: keyof typeof Feather.glyphMap }[] = [
  { value: "sick", label: "Sick Leave", icon: "thermometer" },
  { value: "vacation", label: "Vacation", icon: "sun" },
  { value: "personal", label: "Personal", icon: "user" },
  { value: "other", label: "Other", icon: "more-horizontal" },
];

export default function LeaveRequestScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { user } = useAuth();

  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [leaveType, setLeaveType] = useState<LeaveRequest["leaveType"]>("sick");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");

  const loadRequests = useCallback(async () => {
    if (!user) return;
    
    try {
      const data = await storage.getLeaveRequestsByEmployee(user.id);
      setRequests(data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    } catch (error) {
      console.error("Failed to load requests:", error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadRequests();
  }, [loadRequests]);

  const resetForm = () => {
    setLeaveType("sick");
    setStartDate("");
    setEndDate("");
    setReason("");
  };

  const handleSubmit = async () => {
    if (!user) return;

    if (!startDate.trim() || !endDate.trim()) {
      Alert.alert("Error", "Please enter both start and end dates");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    if (!reason.trim()) {
      Alert.alert("Error", "Please provide a reason for your leave request");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setIsSubmitting(true);

    try {
      await storage.createLeaveRequest({
        employeeId: user.id,
        requestDate: new Date().toISOString(),
        startDate,
        endDate,
        leaveType,
        reason: reason.trim(),
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setIsModalVisible(false);
      resetForm();
      loadRequests();
    } catch (error) {
      console.error("Failed to submit request:", error);
      Alert.alert("Error", "Failed to submit leave request");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderRequest = ({ item, index }: { item: LeaveRequest; index: number }) => {
    const typeInfo = LEAVE_TYPES.find((t) => t.value === item.leaveType) || LEAVE_TYPES[3];

    return (
      <Animated.View entering={FadeInDown.delay(index * 50).duration(400)}>
        <Card elevation={1} style={styles.requestCard}>
          <View style={styles.requestHeader}>
            <View style={[styles.typeIcon, { backgroundColor: theme.backgroundSecondary }]}>
              <Feather name={typeInfo.icon} size={20} color={theme.link} />
            </View>
            <View style={styles.requestInfo}>
              <ThemedText type="body" style={styles.requestType}>
                {typeInfo.label}
              </ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                Requested {formatDate(item.createdAt)}
              </ThemedText>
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

          {item.adminNotes ? (
            <View style={[styles.adminNotes, { backgroundColor: theme.backgroundSecondary }]}>
              <Feather name="message-square" size={14} color={theme.textSecondary} />
              <ThemedText type="small" style={{ color: theme.textSecondary, flex: 1 }}>
                {item.adminNotes}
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
        <ActivityIndicator size="large" color={theme.link} />
      </View>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={requests}
        keyExtractor={(item) => item.id}
        renderItem={renderRequest}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: tabBarHeight + Spacing.xl + 80,
          paddingHorizontal: Spacing.lg,
          flexGrow: 1,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.link} />
        }
        ListEmptyComponent={
          <EmptyState
            icon="calendar"
            title="No Leave Requests"
            message="You haven't submitted any leave requests yet. Tap the button below to request time off."
          />
        }
        ItemSeparatorComponent={() => <View style={{ height: Spacing.md }} />}
      />

      <Pressable
        onPress={() => setIsModalVisible(true)}
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: theme.link,
            bottom: tabBarHeight + Spacing.xl,
            opacity: pressed ? 0.9 : 1,
            transform: [{ scale: pressed ? 0.95 : 1 }],
          },
        ]}
        testID="button-new-request"
      >
        <Feather name="plus" size={24} color="#FFFFFF" />
      </Pressable>

      <Modal
        visible={isModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setIsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Animated.View
            entering={FadeIn.duration(200)}
            style={[styles.modalContent, { backgroundColor: theme.backgroundRoot }]}
          >
            <View style={styles.modalHeader}>
              <ThemedText type="h4">Request Leave</ThemedText>
              <Pressable
                onPress={() => {
                  setIsModalVisible(false);
                  resetForm();
                }}
                style={({ pressed }) => [styles.closeButton, { opacity: pressed ? 0.6 : 1 }]}
              >
                <Feather name="x" size={24} color={theme.text} />
              </Pressable>
            </View>

            <View style={styles.modalBody}>
              <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>
                Leave Type
              </ThemedText>
              <View style={styles.typeButtons}>
                {LEAVE_TYPES.map((type) => (
                  <Pressable
                    key={type.value}
                    onPress={() => {
                      setLeaveType(type.value);
                      Haptics.selectionAsync();
                    }}
                    style={[
                      styles.typeButton,
                      {
                        backgroundColor:
                          leaveType === type.value ? theme.link : theme.backgroundSecondary,
                        borderColor: leaveType === type.value ? theme.link : theme.border,
                      },
                    ]}
                  >
                    <Feather
                      name={type.icon}
                      size={18}
                      color={leaveType === type.value ? "#FFFFFF" : theme.textSecondary}
                    />
                    <ThemedText
                      type="small"
                      style={{
                        color: leaveType === type.value ? "#FFFFFF" : theme.text,
                        fontWeight: "500",
                      }}
                    >
                      {type.label}
                    </ThemedText>
                  </Pressable>
                ))}
              </View>

              <View style={styles.dateInputs}>
                <View style={styles.dateInputWrapper}>
                  <Input
                    label="Start Date"
                    placeholder="YYYY-MM-DD"
                    value={startDate}
                    onChangeText={setStartDate}
                    testID="input-start-date"
                  />
                </View>
                <View style={styles.dateInputWrapper}>
                  <Input
                    label="End Date"
                    placeholder="YYYY-MM-DD"
                    value={endDate}
                    onChangeText={setEndDate}
                    testID="input-end-date"
                  />
                </View>
              </View>

              <Input
                label="Reason"
                placeholder="Explain why you need this time off"
                value={reason}
                onChangeText={setReason}
                multiline
                numberOfLines={3}
                style={styles.reasonInput}
                testID="input-reason"
              />

              <Button
                onPress={handleSubmit}
                disabled={isSubmitting}
                style={styles.submitButton}
                testID="button-submit-request"
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  "Submit Request"
                )}
              </Button>
            </View>
          </Animated.View>
        </View>
      </Modal>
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
  requestCard: {
    gap: Spacing.md,
  },
  requestHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  typeIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
  },
  requestInfo: {
    flex: 1,
  },
  requestType: {
    fontWeight: "600",
    marginBottom: Spacing.xs,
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
  adminNotes: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  fab: {
    position: "absolute",
    right: Spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    maxHeight: "85%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(128, 128, 128, 0.2)",
  },
  closeButton: {
    padding: Spacing.xs,
  },
  modalBody: {
    padding: Spacing.lg,
  },
  sectionLabel: {
    marginBottom: Spacing.sm,
    fontWeight: "500",
  },
  typeButtons: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  typeButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  dateInputs: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  dateInputWrapper: {
    flex: 1,
  },
  reasonInput: {
    height: 100,
    textAlignVertical: "top",
    paddingTop: Spacing.md,
  },
  submitButton: {
    marginTop: Spacing.md,
  },
});
