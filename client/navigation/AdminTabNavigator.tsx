import React from "react";
import { Platform, StyleSheet } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";

import AdminDashboardScreen from "@/screens/admin/AdminDashboardScreen";
import EmployeeManagementScreen from "@/screens/admin/EmployeeManagementScreen";
import LeaveApprovalScreen from "@/screens/admin/LeaveApprovalScreen";
import WFHApprovalScreen from "@/screens/admin/WFHApprovalScreen";
import LeaveRecordsScreen from "@/screens/admin/LeaveRecordsScreen";
import AttendanceReportScreen from "@/screens/admin/AttendanceReportScreen";
import OfficeSettingsScreen from "@/screens/admin/OfficeSettingsScreen";
import AdminProfileScreen from "@/screens/admin/AdminProfileScreen";
import { HeaderTitle } from "@/components/HeaderTitle";
import { useTheme } from "@/hooks/useTheme";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type AdminTabParamList = {
  Dashboard: undefined;
  Employees: undefined;
  Leaves: undefined;
  WFH: undefined;
  Reports: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<AdminTabParamList>();

export default function AdminTabNavigator() {
  const { theme, isDark } = useTheme();
  const screenOptions = useScreenOptions();

  return (
    <Tab.Navigator
      screenOptions={{
        ...screenOptions,
        tabBarActiveTintColor: theme.adminAccent,
        tabBarInactiveTintColor: theme.tabIconDefault,
        tabBarStyle: {
          position: "absolute",
          backgroundColor: Platform.select({
            ios: "transparent",
            android: theme.backgroundRoot,
          }),
          borderTopWidth: 0,
          elevation: 0,
        },
        tabBarBackground: () =>
          Platform.OS === "ios" ? (
            <BlurView
              intensity={100}
              tint={isDark ? "dark" : "light"}
              style={StyleSheet.absoluteFill}
            />
          ) : null,
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={AdminDashboardScreen}
        options={{
          headerTitle: () => <HeaderTitle title="Admin Dashboard" />,
          tabBarIcon: ({ color, size }) => (
            <Feather name="grid" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Employees"
        component={EmployeeManagementScreen}
        options={{
          headerTitle: "Manage Employees",
          tabBarIcon: ({ color, size }) => (
            <Feather name="users" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Leaves"
        component={LeaveApprovalScreen}
        options={{
          headerTitle: "Leave Requests",
          tabBarIcon: ({ color, size }) => (
            <Feather name="calendar" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="WFH"
        component={WFHApprovalScreen}
        options={{
          headerTitle: "WFH Requests",
          tabBarIcon: ({ color, size }) => (
            <Feather name="home" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Reports"
        component={AttendanceReportScreen}
        options={{
          headerTitle: "Analytics & Reports",
          tabBarIcon: ({ color, size }) => (
            <Feather name="bar-chart-2" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={AdminProfileScreen}
        options={{
          headerTitle: "My Profile",
          tabBarIcon: ({ color, size }) => (
            <Feather name="user" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
