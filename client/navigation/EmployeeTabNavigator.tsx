import React from "react";
import { Platform, StyleSheet } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";

import EmployeeDashboardScreen from "@/screens/employee/EmployeeDashboardScreen";
import AttendanceHistoryScreen from "@/screens/employee/AttendanceHistoryScreen";
import LeaveRequestScreen from "@/screens/employee/LeaveRequestScreen";
import WFHRequestScreen from "@/screens/employee/WFHRequestScreen";
import ManualAttendanceScreen from "@/screens/employee/ManualAttendanceScreen";
import EmployeeProfileScreen from "@/screens/employee/EmployeeProfileScreen";
import { HeaderTitle } from "@/components/HeaderTitle";
import { useTheme } from "@/hooks/useTheme";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type EmployeeTabParamList = {
  Dashboard: undefined;
  Records: undefined;
  Leave: undefined;
  WFH: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<EmployeeTabParamList>();

export default function EmployeeTabNavigator() {
  const { theme, isDark } = useTheme();
  const screenOptions = useScreenOptions();

  return (
    <Tab.Navigator
      screenOptions={{
        ...screenOptions,
        tabBarActiveTintColor: theme.employeeAccent,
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
        component={EmployeeDashboardScreen}
        options={{
          headerTitle: () => <HeaderTitle title="Employee Attendance" />,
          tabBarIcon: ({ color, size }) => (
            <Feather name="home" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Records"
        component={ManualAttendanceScreen}
        options={{
          headerTitle: "Attendance",
          tabBarIcon: ({ color, size }) => (
            <Feather name="clock" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Leave"
        component={LeaveRequestScreen}
        options={{
          headerTitle: "Leave Requests",
          tabBarIcon: ({ color, size }) => (
            <Feather name="calendar" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="WFH"
        component={WFHRequestScreen}
        options={{
          headerTitle: "Work From Home",
          tabBarIcon: ({ color, size }) => (
            <Feather name="home" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={EmployeeProfileScreen}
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
