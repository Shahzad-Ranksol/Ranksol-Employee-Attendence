# Employee Attendance App

## Overview

This is a cross-platform mobile application for tracking employee attendance built with Expo/React Native. The app features two distinct user experiences: an Admin portal for managing employees, approving leave requests, and viewing attendance reports, and an Employee portal for checking in/out of work and submitting leave requests. The app uses GPS location verification to confirm employees are at the office when checking in.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: Expo SDK 54 with React Native 0.81
- **Navigation**: React Navigation v7 with native stack and bottom tab navigators
- **State Management**: TanStack React Query for server state, React Context for auth state
- **Styling**: React Native StyleSheet with a custom theming system supporting light/dark modes
- **Animations**: React Native Reanimated for smooth UI transitions

### App Structure
The application uses a role-based navigation pattern:
- `RootStackNavigator` - Handles authentication flow (Login vs Main app)
- `AdminTabNavigator` - Six-tab interface for administrators (Dashboard, Employees, Leaves, Reports, Settings, Profile)
- `EmployeeTabNavigator` - Four-tab interface for regular employees (Dashboard, History, Leave, Profile)

### Backend Architecture
- **Server**: Express.js running on Node.js
- **Database ORM**: Drizzle ORM configured for PostgreSQL
- **API Pattern**: RESTful endpoints prefixed with `/api`
- **Current Storage**: In-memory storage via `MemStorage` class with AsyncStorage for client-side persistence

### Data Storage
- **Client-side**: AsyncStorage for offline data persistence and caching
- **Server-side**: Currently uses in-memory storage (MemStorage), prepared for PostgreSQL via Drizzle
- **Schema Location**: `shared/schema.ts` contains database schema definitions using Drizzle

### Key Features Implementation
1. **Location Verification**: Uses `expo-location` to verify employee proximity to office coordinates during check-in
2. **Authentication**: PIN-based login with email identifier, stored in AsyncStorage
3. **Attendance Tracking**: Records check-in/check-out times with work-from-home flag and manual entry support
4. **Leave Management**: Full CRUD for leave requests with admin approval workflow
5. **WFH Management**: Employees can request WFH dates, admins approve/reject with filtering options
6. **Manual Attendance**: Employees can add manual attendance records (WFH requires approved request)
7. **Admin Reports**: Enhanced attendance reports showing Office/WFH/Active breakdown
8. **Device Binding Security**: Each employee is bound to one device - prevents multiple employees from using the same device and ensures employees can only manage their own attendance

### Security Features
- **One Device Per Employee**: When an employee first logs in, their device is permanently bound to their account
- **Device Verification**: Check-in/check-out operations verify the device binding before allowing attendance actions
- **Admin Exemption**: Admin accounts are not bound to devices (can access from any device for management purposes)
- **Prevention of Attendance Fraud**: Employees cannot check in/out for other employees from the same device

### Navigation Structure
- **Employee Tabs (5)**: Dashboard, Records (manual entry), Leave, WFH, Profile
- **Admin Tabs (6)**: Dashboard, Employees, Leaves, WFH, Reports, Profile
- Default admin account: admin@company.com / PIN: 1234

### Directory Structure
- `/client` - React Native/Expo frontend code
- `/server` - Express backend code
- `/shared` - Shared types and schema definitions (Drizzle)
- `/migrations` - Database migrations (Drizzle Kit)
- `/assets` - Images and static assets

## External Dependencies

### Core Services
- **PostgreSQL Database**: Configured via `DATABASE_URL` environment variable (Drizzle ORM)
- **Expo Location Services**: GPS-based office proximity verification

### Key NPM Packages
- `expo-location` - GPS location access for attendance verification
- `@react-native-async-storage/async-storage` - Local data persistence
- `drizzle-orm` + `pg` - Database ORM and PostgreSQL driver
- `@tanstack/react-query` - Server state management
- `react-native-reanimated` - Animation library
- `expo-haptics` - Haptic feedback for user interactions

### Environment Variables Required
- `DATABASE_URL` - PostgreSQL connection string
- `EXPO_PUBLIC_DOMAIN` - API server domain for client requests
- `REPLIT_DEV_DOMAIN` - Development domain (auto-set in Replit)