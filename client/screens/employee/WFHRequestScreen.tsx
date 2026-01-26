import React, { useState, useEffect } from "react";
import { StyleSheet, View, Pressable, TextInput, Alert, Platform, FlatList } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";
import DateTimePicker from "@react-native-community/datetimepicker";

import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { storage, WFHRequest, formatDate } from "@/lib/storage";

export default function WFHRequestScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { user } = useAuth();

  const [requests, setRequests] = useState<WFHRequest[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(new Date());
  const [reason, setReason] = useState("");
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    if (!user) return;
    const data = await storage.getWFHRequestsByEmployee(user.id);
    setRequests(data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
  };

  const handleSubmit = async () => {
    if (!user || !reason.trim()) {
      Alert.alert("Error", "Please provide a reason for your WFH request");
      return;
    }

    setLoading(true);
    try {
      await storage.createWFHRequest({
        employeeId: user.id,
        requestDate: new Date().toISOString(),
        startDate: startDate.toISOString().split("T")[0],
        endDate: endDate.toISOString().split("T")[0],
        reason: reason.trim(),
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowForm(false);
      setReason("");
      setStartDate(new Date());
      setEndDate(new Date());
      loadRequests();
    } catch (error) {
      Alert.alert("Error", "Failed to submit WFH request");
    } finally {
      setLoading(false);
    }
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

  const renderRequest = ({ item, index }: { item: WFHRequest; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 50).duration(400)}>
      <Card style={styles.requestCard}>
        <View style={styles.requestHeader}>
          <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(item.status)}20` }]}>
            <View style={[styles.statusDot, { backgroundColor: getStatusColor(item.status) }]} />
            <ThemedText type="small" style={{ color: getStatusColor(item.status), fontWeight: "600" }}>
              {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
            </ThemedText>
          </View>
          <Feather name="home" size={18} color={theme.primaryAccent} />
        </View>
        <ThemedText type="body" style={styles.dateRange}>
          {formatDate(item.startDate)} - {formatDate(item.endDate)}
        </ThemedText>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          {item.reason}
        </ThemedText>
        {item.adminNotes ? (
          <View style={[styles.notesBox, { backgroundColor: theme.backgroundSecondary }]}>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              Admin: {item.adminNotes}
            </ThemedText>
          </View>
        ) : null}
      </Card>
    </Animated.View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <FlatList
        data={requests}
        keyExtractor={(item) => item.id}
        renderItem={renderRequest}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.lg,
          paddingBottom: tabBarHeight + Spacing.xl + 80,
          paddingHorizontal: Spacing.lg,
        }}
        ListHeaderComponent={
          showForm ? (
            <Animated.View entering={FadeInDown.duration(400)}>
              <Card style={styles.formCard}>
                <ThemedText type="h3" style={styles.formTitle}>
                  New WFH Request
                </ThemedText>

                <View style={styles.fieldGroup}>
                  <ThemedText type="small" style={{ color: theme.textSecondary, marginBottom: Spacing.xs }}>
                    Start Date
                  </ThemedText>
                  <Pressable
                    style={[styles.dateButton, { backgroundColor: theme.backgroundSecondary }]}
                    onPress={() => setShowStartPicker(true)}
                  >
                    <Feather name="calendar" size={18} color={theme.textSecondary} />
                    <ThemedText type="body">{startDate.toLocaleDateString()}</ThemedText>
                  </Pressable>
                  {showStartPicker ? (
                    <DateTimePicker
                      value={startDate}
                      mode="date"
                      display={Platform.OS === "ios" ? "spinner" : "default"}
                      onChange={(_, date) => {
                        setShowStartPicker(Platform.OS === "ios");
                        if (date) {
                          setStartDate(date);
                          if (date > endDate) setEndDate(date);
                        }
                      }}
                      minimumDate={new Date()}
                    />
                  ) : null}
                </View>

                <View style={styles.fieldGroup}>
                  <ThemedText type="small" style={{ color: theme.textSecondary, marginBottom: Spacing.xs }}>
                    End Date
                  </ThemedText>
                  <Pressable
                    style={[styles.dateButton, { backgroundColor: theme.backgroundSecondary }]}
                    onPress={() => setShowEndPicker(true)}
                  >
                    <Feather name="calendar" size={18} color={theme.textSecondary} />
                    <ThemedText type="body">{endDate.toLocaleDateString()}</ThemedText>
                  </Pressable>
                  {showEndPicker ? (
                    <DateTimePicker
                      value={endDate}
                      mode="date"
                      display={Platform.OS === "ios" ? "spinner" : "default"}
                      onChange={(_, date) => {
                        setShowEndPicker(Platform.OS === "ios");
                        if (date) setEndDate(date);
                      }}
                      minimumDate={startDate}
                    />
                  ) : null}
                </View>

                <View style={styles.fieldGroup}>
                  <ThemedText type="small" style={{ color: theme.textSecondary, marginBottom: Spacing.xs }}>
                    Reason
                  </ThemedText>
                  <TextInput
                    style={[
                      styles.textInput,
                      {
                        backgroundColor: theme.backgroundSecondary,
                        color: theme.textPrimary,
                        borderColor: theme.border,
                      },
                    ]}
                    value={reason}
                    onChangeText={setReason}
                    placeholder="Why do you need to work from home?"
                    placeholderTextColor={theme.textSecondary}
                    multiline
                    numberOfLines={3}
                  />
                </View>

                <View style={styles.formButtons}>
                  <Pressable
                    style={[styles.cancelButton, { borderColor: theme.border }]}
                    onPress={() => setShowForm(false)}
                  >
                    <ThemedText type="body" style={{ color: theme.textSecondary }}>
                      Cancel
                    </ThemedText>
                  </Pressable>
                  <Pressable
                    style={[styles.submitButton, { backgroundColor: theme.primaryAccent }]}
                    onPress={handleSubmit}
                    disabled={loading}
                  >
                    <ThemedText type="body" style={{ color: "#fff", fontWeight: "600" }}>
                      {loading ? "Submitting..." : "Submit Request"}
                    </ThemedText>
                  </Pressable>
                </View>
              </Card>
            </Animated.View>
          ) : null
        }
        ListEmptyComponent={
          !showForm ? (
            <View style={styles.emptyState}>
              <Feather name="home" size={48} color={theme.textSecondary} />
              <ThemedText type="body" style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
                No WFH requests yet
              </ThemedText>
            </View>
          ) : null
        }
      />

      {!showForm ? (
        <Pressable
          style={[styles.fab, { backgroundColor: theme.primaryAccent }]}
          onPress={() => setShowForm(true)}
        >
          <Feather name="plus" size={24} color="#fff" />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  formCard: {
    marginBottom: Spacing.lg,
    padding: Spacing.lg,
  },
  formTitle: {
    marginBottom: Spacing.lg,
  },
  fieldGroup: {
    marginBottom: Spacing.md,
  },
  dateButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  textInput: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    minHeight: 80,
    textAlignVertical: "top",
  },
  formButtons: {
    flexDirection: "row",
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  cancelButton: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: "center",
  },
  submitButton: {
    flex: 2,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: "center",
  },
  requestCard: {
    marginBottom: Spacing.md,
    padding: Spacing.md,
  },
  requestHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dateRange: {
    fontWeight: "600",
    marginBottom: Spacing.xs,
  },
  notesBox: {
    marginTop: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl * 2,
  },
  fab: {
    position: "absolute",
    right: Spacing.lg,
    bottom: 100,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
});
