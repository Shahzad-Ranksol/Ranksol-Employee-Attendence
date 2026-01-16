import React from "react";
import { StyleSheet, View, Pressable, Platform, Alert } from "react-native";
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
import { formatDate } from "@/lib/storage";

export default function AdminProfileScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    if (Platform.OS === "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await logout();
    } else {
      Alert.alert(
        "Sign Out",
        "Are you sure you want to sign out?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Sign Out",
            style: "destructive",
            onPress: async () => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              await logout();
            },
          },
        ]
      );
    }
  };

  const profileItems = [
    { icon: "mail" as const, label: "Email", value: user?.email || "" },
    { icon: "briefcase" as const, label: "Position", value: user?.position || "" },
    { icon: "phone" as const, label: "Phone", value: user?.phone || "" },
    { icon: "calendar" as const, label: "Joined", value: user?.createdAt ? formatDate(user.createdAt) : "" },
  ];

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: tabBarHeight + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
    >
      <Animated.View entering={FadeInDown.delay(100).duration(500)}>
        <View style={styles.avatarSection}>
          <View style={[styles.avatar, { backgroundColor: theme.adminAccent }]}>
            <ThemedText type="h1" style={styles.avatarText}>
              {user?.name?.charAt(0).toUpperCase() || "A"}
            </ThemedText>
          </View>
          <ThemedText type="h3" style={styles.name}>
            {user?.name}
          </ThemedText>
          <View style={[styles.roleBadge, { backgroundColor: `${theme.adminAccent}20` }]}>
            <Feather name="shield" size={14} color={theme.adminAccent} />
            <ThemedText type="small" style={{ color: theme.adminAccent, fontWeight: "600" }}>
              Administrator
            </ThemedText>
          </View>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(200).duration(500)}>
        <Card elevation={2} style={styles.infoCard}>
          <ThemedText type="h4" style={styles.sectionTitle}>
            Profile Information
          </ThemedText>
          {profileItems.map((item, index) => (
            <View
              key={item.label}
              style={[
                styles.infoRow,
                index < profileItems.length - 1 && {
                  borderBottomWidth: 1,
                  borderBottomColor: theme.border,
                },
              ]}
            >
              <View style={[styles.iconContainer, { backgroundColor: `${theme.adminAccent}15` }]}>
                <Feather name={item.icon} size={18} color={theme.adminAccent} />
              </View>
              <View style={styles.infoContent}>
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  {item.label}
                </ThemedText>
                <ThemedText type="body" style={styles.infoValue}>
                  {item.value}
                </ThemedText>
              </View>
            </View>
          ))}
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(300).duration(500)}>
        <Pressable
          onPress={handleLogout}
          style={({ pressed }) => [
            styles.logoutButton,
            {
              backgroundColor: `${theme.error}15`,
              opacity: pressed ? 0.8 : 1,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            },
          ]}
          testID="button-logout"
        >
          <Feather name="log-out" size={20} color={theme.error} />
          <ThemedText type="body" style={[styles.logoutText, { color: theme.error }]}>
            Sign Out
          </ThemedText>
        </Pressable>
      </Animated.View>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  avatarSection: {
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  avatarText: {
    color: "#FFFFFF",
  },
  name: {
    marginBottom: Spacing.sm,
    textAlign: "center",
  },
  roleBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.full,
  },
  infoCard: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    marginBottom: Spacing.lg,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  infoContent: {
    flex: 1,
  },
  infoValue: {
    fontWeight: "500",
    marginTop: Spacing.xs,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
  logoutText: {
    fontWeight: "600",
  },
});
