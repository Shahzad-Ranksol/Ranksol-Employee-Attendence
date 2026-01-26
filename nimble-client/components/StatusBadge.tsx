import React from "react";
import { StyleSheet, View } from "react-native";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

interface StatusBadgeProps {
  status: "pending" | "approved" | "rejected" | "checked-in" | "checked-out";
  size?: "small" | "medium";
}

export function StatusBadge({ status, size = "medium" }: StatusBadgeProps) {
  const { theme } = useTheme();

  const getStatusColor = () => {
    switch (status) {
      case "approved":
      case "checked-in":
        return theme.success;
      case "rejected":
      case "checked-out":
        return theme.error;
      case "pending":
        return theme.pending;
      default:
        return theme.textSecondary;
    }
  };

  const getStatusLabel = () => {
    switch (status) {
      case "approved":
        return "Approved";
      case "rejected":
        return "Rejected";
      case "pending":
        return "Pending";
      case "checked-in":
        return "Checked In";
      case "checked-out":
        return "Checked Out";
      default:
        return status;
    }
  };

  const color = getStatusColor();
  const isSmall = size === "small";

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: `${color}20`,
          paddingVertical: isSmall ? Spacing.xs : Spacing.sm,
          paddingHorizontal: isSmall ? Spacing.sm : Spacing.md,
        },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: color }]} />
      <ThemedText
        type="small"
        style={[
          styles.text,
          { color, fontSize: isSmall ? 12 : 14 },
        ]}
      >
        {getStatusLabel()}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: BorderRadius.full,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: Spacing.xs,
  },
  text: {
    fontWeight: "600",
  },
});
