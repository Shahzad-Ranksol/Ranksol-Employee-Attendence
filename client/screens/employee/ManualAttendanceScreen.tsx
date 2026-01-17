import React, { useState, useEffect } from "react";
import { StyleSheet, View, Pressable, Alert, Platform, FlatList } from "react-native";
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
import { storage, AttendanceRecord, formatDate, formatTime, getWorkDuration } from "@/lib/storage";

export default function ManualAttendanceScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { user } = useAuth();

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [checkInTime, setCheckInTime] = useState(new Date());
  const [checkOutTime, setCheckOutTime] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showCheckInPicker, setShowCheckInPicker] = useState(false);
  const [showCheckOutPicker, setShowCheckOutPicker] = useState(false);
  const [isWFH, setIsWFH] = useState(true);
  const [loading, setLoading] = useState(false);
  const [hasWFHApproval, setHasWFHApproval] = useState(false);

  useEffect(() => {
    loadRecords();
  }, []);

  useEffect(() => {
    checkWFHApproval();
  }, [selectedDate]);

  const loadRecords = async () => {
    if (!user) return;
    const data = await storage.getAttendanceByEmployee(user.id);
    setRecords(
      data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    );
  };

  const checkWFHApproval = async () => {
    if (!user) return;
    const dateStr = selectedDate.toISOString().split("T")[0];
    const approved = await storage.hasApprovedWFHForDate(user.id, dateStr);
    setHasWFHApproval(approved);
  };

  const handleSubmit = async () => {
    if (!user) return;

    const dateStr = selectedDate.toISOString().split("T")[0];
    const existingRecord = records.find((r) => r.date === dateStr);
    
    if (existingRecord) {
      Alert.alert("Error", "You already have an attendance record for this date");
      return;
    }

    if (isWFH && !hasWFHApproval) {
      Alert.alert("Error", "You need an approved WFH request for this date");
      return;
    }

    if (checkOutTime <= checkInTime) {
      Alert.alert("Error", "Check-out time must be after check-in time");
      return;
    }

    setLoading(true);
    try {
      const checkInDateTime = new Date(selectedDate);
      checkInDateTime.setHours(checkInTime.getHours(), checkInTime.getMinutes(), 0, 0);

      const checkOutDateTime = new Date(selectedDate);
      checkOutDateTime.setHours(checkOutTime.getHours(), checkOutTime.getMinutes(), 0, 0);

      await storage.addManualAttendance(
        user.id,
        dateStr,
        checkInDateTime.toISOString(),
        checkOutDateTime.toISOString(),
        isWFH
      );

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowForm(false);
      setSelectedDate(new Date());
      setCheckInTime(new Date());
      setCheckOutTime(new Date());
      loadRecords();
    } catch (error) {
      Alert.alert("Error", "Failed to add attendance record");
    } finally {
      setLoading(false);
    }
  };

  const renderRecord = ({ item, index }: { item: AttendanceRecord; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 50).duration(400)}>
      <Card style={styles.recordCard}>
        <View style={styles.recordHeader}>
          <View style={styles.dateBox}>
            <ThemedText type="h3" style={{ color: theme.primaryAccent }}>
              {new Date(item.date).getDate()}
            </ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              {new Date(item.date).toLocaleDateString("en-US", { month: "short" })}
            </ThemedText>
          </View>
          <View style={styles.recordDetails}>
            <View style={styles.timeRow}>
              <Feather name="log-in" size={14} color={theme.success} />
              <ThemedText type="body">{formatTime(item.checkInTime)}</ThemedText>
              {item.checkOutTime ? (
                <>
                  <Feather name="log-out" size={14} color={theme.error} style={{ marginLeft: Spacing.md }} />
                  <ThemedText type="body">{formatTime(item.checkOutTime)}</ThemedText>
                </>
              ) : null}
            </View>
            <View style={styles.metaRow}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                {getWorkDuration(item.checkInTime, item.checkOutTime)}
              </ThemedText>
              {item.isWorkFromHome ? (
                <View style={[styles.wfhBadge, { backgroundColor: `${theme.adminAccent}20` }]}>
                  <Feather name="home" size={12} color={theme.adminAccent} />
                  <ThemedText type="small" style={{ color: theme.adminAccent }}>
                    WFH
                  </ThemedText>
                </View>
              ) : null}
            </View>
          </View>
        </View>
      </Card>
    </Animated.View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <FlatList
        data={records}
        keyExtractor={(item) => item.id}
        renderItem={renderRecord}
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
                  Add Manual Attendance
                </ThemedText>

                <View style={styles.fieldGroup}>
                  <ThemedText type="small" style={{ color: theme.textSecondary, marginBottom: Spacing.xs }}>
                    Date
                  </ThemedText>
                  <Pressable
                    style={[styles.dateButton, { backgroundColor: theme.backgroundSecondary }]}
                    onPress={() => setShowDatePicker(true)}
                  >
                    <Feather name="calendar" size={18} color={theme.textSecondary} />
                    <ThemedText type="body">{selectedDate.toLocaleDateString()}</ThemedText>
                  </Pressable>
                  {showDatePicker ? (
                    <DateTimePicker
                      value={selectedDate}
                      mode="date"
                      display={Platform.OS === "ios" ? "spinner" : "default"}
                      onChange={(_, date) => {
                        setShowDatePicker(Platform.OS === "ios");
                        if (date) setSelectedDate(date);
                      }}
                      maximumDate={new Date()}
                    />
                  ) : null}
                </View>

                <View style={styles.timeFields}>
                  <View style={[styles.fieldGroup, { flex: 1 }]}>
                    <ThemedText type="small" style={{ color: theme.textSecondary, marginBottom: Spacing.xs }}>
                      Check In
                    </ThemedText>
                    <Pressable
                      style={[styles.dateButton, { backgroundColor: theme.backgroundSecondary }]}
                      onPress={() => setShowCheckInPicker(true)}
                    >
                      <Feather name="clock" size={18} color={theme.success} />
                      <ThemedText type="body">
                        {checkInTime.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                      </ThemedText>
                    </Pressable>
                    {showCheckInPicker ? (
                      <DateTimePicker
                        value={checkInTime}
                        mode="time"
                        display={Platform.OS === "ios" ? "spinner" : "default"}
                        onChange={(_, time) => {
                          setShowCheckInPicker(Platform.OS === "ios");
                          if (time) setCheckInTime(time);
                        }}
                      />
                    ) : null}
                  </View>

                  <View style={[styles.fieldGroup, { flex: 1 }]}>
                    <ThemedText type="small" style={{ color: theme.textSecondary, marginBottom: Spacing.xs }}>
                      Check Out
                    </ThemedText>
                    <Pressable
                      style={[styles.dateButton, { backgroundColor: theme.backgroundSecondary }]}
                      onPress={() => setShowCheckOutPicker(true)}
                    >
                      <Feather name="clock" size={18} color={theme.error} />
                      <ThemedText type="body">
                        {checkOutTime.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                      </ThemedText>
                    </Pressable>
                    {showCheckOutPicker ? (
                      <DateTimePicker
                        value={checkOutTime}
                        mode="time"
                        display={Platform.OS === "ios" ? "spinner" : "default"}
                        onChange={(_, time) => {
                          setShowCheckOutPicker(Platform.OS === "ios");
                          if (time) setCheckOutTime(time);
                        }}
                      />
                    ) : null}
                  </View>
                </View>

                <View style={styles.wfhToggle}>
                  <Pressable
                    style={[
                      styles.toggleButton,
                      isWFH && { backgroundColor: theme.primaryAccent },
                      !isWFH && { backgroundColor: theme.backgroundSecondary },
                    ]}
                    onPress={() => setIsWFH(true)}
                  >
                    <Feather name="home" size={18} color={isWFH ? "#fff" : theme.textSecondary} />
                    <ThemedText type="body" style={{ color: isWFH ? "#fff" : theme.textSecondary }}>
                      Work From Home
                    </ThemedText>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.toggleButton,
                      !isWFH && { backgroundColor: theme.primaryAccent },
                      isWFH && { backgroundColor: theme.backgroundSecondary },
                    ]}
                    onPress={() => setIsWFH(false)}
                  >
                    <Feather name="map-pin" size={18} color={!isWFH ? "#fff" : theme.textSecondary} />
                    <ThemedText type="body" style={{ color: !isWFH ? "#fff" : theme.textSecondary }}>
                      Office
                    </ThemedText>
                  </Pressable>
                </View>

                {isWFH ? (
                  <View
                    style={[
                      styles.approvalStatus,
                      { backgroundColor: hasWFHApproval ? `${theme.success}20` : `${theme.warning}20` },
                    ]}
                  >
                    <Feather
                      name={hasWFHApproval ? "check-circle" : "alert-circle"}
                      size={16}
                      color={hasWFHApproval ? theme.success : theme.warning}
                    />
                    <ThemedText
                      type="small"
                      style={{ color: hasWFHApproval ? theme.success : theme.warning }}
                    >
                      {hasWFHApproval
                        ? "WFH approved for this date"
                        : "No WFH approval for this date - request WFH first"}
                    </ThemedText>
                  </View>
                ) : null}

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
                    style={[
                      styles.submitButton,
                      { backgroundColor: theme.primaryAccent },
                      (isWFH && !hasWFHApproval) && { opacity: 0.5 },
                    ]}
                    onPress={handleSubmit}
                    disabled={loading || (isWFH && !hasWFHApproval)}
                  >
                    <ThemedText type="body" style={{ color: "#fff", fontWeight: "600" }}>
                      {loading ? "Adding..." : "Add Record"}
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
              <Feather name="clock" size={48} color={theme.textSecondary} />
              <ThemedText type="body" style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
                No attendance records yet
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
  timeFields: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  wfhToggle: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  toggleButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  approvalStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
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
  recordCard: {
    marginBottom: Spacing.md,
    padding: Spacing.md,
  },
  recordHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  dateBox: {
    width: 50,
    alignItems: "center",
  },
  recordDetails: {
    flex: 1,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  wfhBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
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
