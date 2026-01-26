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
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { storage, Employee } from "@/lib/storage";

export default function EmployeeManagementScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [position, setPosition] = useState("");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");

  const loadEmployees = useCallback(async () => {
    try {
      const data = await storage.getEmployees();
      setEmployees(data.filter((e) => !e.isAdmin));
    } catch (error) {
      console.error("Failed to load employees:", error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadEmployees();
  }, [loadEmployees]);

  const resetForm = () => {
    setName("");
    setEmail("");
    setPosition("");
    setPhone("");
    setPin("");
  };

  const handleAddEmployee = async () => {
    if (!name.trim() || !email.trim() || !position.trim() || !pin.trim()) {
      Alert.alert("Error", "Please fill in all required fields");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    if (pin.length !== 4) {
      Alert.alert("Error", "PIN must be 4 digits");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    const existing = await storage.getEmployeeByEmail(email);
    if (existing) {
      Alert.alert("Error", "An employee with this email already exists");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setIsSubmitting(true);

    try {
      await storage.saveEmployee({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        position: position.trim(),
        phone: phone.trim(),
        pin: pin.trim(),
        isAdmin: false,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setIsModalVisible(false);
      resetForm();
      loadEmployees();
    } catch (error) {
      console.error("Failed to add employee:", error);
      Alert.alert("Error", "Failed to add employee");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteEmployee = (employee: Employee) => {
    Alert.alert(
      "Delete Employee",
      `Are you sure you want to remove ${employee.name}? This action cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await storage.deleteEmployee(employee.id);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              loadEmployees();
            } catch (error) {
              console.error("Failed to delete employee:", error);
              Alert.alert("Error", "Failed to delete employee");
            }
          },
        },
      ]
    );
  };

  const renderEmployee = ({ item, index }: { item: Employee; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 50).duration(400)}>
      <Card elevation={1} style={styles.employeeCard}>
        <View style={styles.employeeHeader}>
          <View style={[styles.avatar, { backgroundColor: theme.adminAccent }]}>
            <ThemedText type="body" style={styles.avatarText}>
              {item.name.charAt(0).toUpperCase()}
            </ThemedText>
          </View>
          <View style={styles.employeeInfo}>
            <ThemedText type="body" style={styles.employeeName}>
              {item.name}
            </ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              {item.position}
            </ThemedText>
          </View>
          <Pressable
            onPress={() => handleDeleteEmployee(item)}
            style={({ pressed }) => [
              styles.deleteButton,
              { backgroundColor: `${theme.error}15`, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <Feather name="trash-2" size={18} color={theme.error} />
          </Pressable>
        </View>

        <View style={[styles.employeeDetails, { backgroundColor: theme.backgroundSecondary }]}>
          <View style={styles.detailRow}>
            <Feather name="mail" size={14} color={theme.textSecondary} />
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              {item.email}
            </ThemedText>
          </View>
          {item.phone ? (
            <View style={styles.detailRow}>
              <Feather name="phone" size={14} color={theme.textSecondary} />
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                {item.phone}
              </ThemedText>
            </View>
          ) : null}
        </View>
      </Card>
    </Animated.View>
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
      <FlatList
        data={employees}
        keyExtractor={(item) => item.id}
        renderItem={renderEmployee}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: tabBarHeight + Spacing.xl + 80,
          paddingHorizontal: Spacing.lg,
          flexGrow: 1,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.adminAccent} />
        }
        ListEmptyComponent={
          <EmptyState
            icon="users"
            title="No Employees"
            message="You haven't added any employees yet. Tap the button below to add your first employee."
          />
        }
        ItemSeparatorComponent={() => <View style={{ height: Spacing.md }} />}
      />

      <Pressable
        onPress={() => setIsModalVisible(true)}
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: theme.adminAccent,
            bottom: tabBarHeight + Spacing.xl,
            opacity: pressed ? 0.9 : 1,
            transform: [{ scale: pressed ? 0.95 : 1 }],
          },
        ]}
        testID="button-add-employee"
      >
        <Feather name="user-plus" size={24} color="#FFFFFF" />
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
              <ThemedText type="h4">Add Employee</ThemedText>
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
              <Input
                label="Full Name *"
                placeholder="Enter employee name"
                value={name}
                onChangeText={setName}
                testID="input-name"
              />

              <Input
                label="Email Address *"
                placeholder="Enter email address"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                testID="input-email"
              />

              <Input
                label="Position *"
                placeholder="Enter job title"
                value={position}
                onChangeText={setPosition}
                testID="input-position"
              />

              <Input
                label="Phone Number"
                placeholder="Enter phone number"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                testID="input-phone"
              />

              <Input
                label="4-Digit PIN *"
                placeholder="Enter login PIN"
                value={pin}
                onChangeText={setPin}
                keyboardType="number-pad"
                maxLength={4}
                secureTextEntry
                testID="input-pin"
              />

              <Button
                onPress={handleAddEmployee}
                disabled={isSubmitting}
                style={styles.submitButton}
                testID="button-submit-employee"
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  "Add Employee"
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
  employeeCard: {},
  employeeHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  employeeInfo: {
    flex: 1,
  },
  employeeName: {
    fontWeight: "600",
    marginBottom: Spacing.xs,
  },
  deleteButton: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  employeeDetails: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.sm,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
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
    maxHeight: "90%",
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
  submitButton: {
    marginTop: Spacing.md,
  },
});
