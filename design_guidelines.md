# Employee Attendance App - Design Guidelines

## Brand Identity

**Purpose**: Professional attendance tracking system for employees and HR administrators.

**Aesthetic Direction**: Corporate minimal - crisp, data-focused, trustworthy. Emphasizes clarity and efficiency over playfulness. Clean cards, ample whitespace, clear status indicators. Feels like enterprise software but approachable.

**Memorable Element**: Location-based check-in uses animated radius visualization showing proximity to office. Status badges (Present/On Leave/WFH) use distinctive color-coding throughout the app for instant recognition.

## Navigation Architecture

**Type**: Tab Navigation (4 tabs) + Floating Action Button

**Tabs**:
1. **Dashboard** - Today's attendance status, quick stats, recent activity
2. **Requests** - Leave and WFH management (requests and approvals)
3. **Team** - Employee directory and management (admin view shows all employees)
4. **Profile** - Settings, account, preferences

**Floating Action Button**: Check-In/Out (positioned bottom-right, always visible except on Check-In screen)

**Authentication**: Required. Apple Sign-In (iOS), Google Sign-In (Android). Mock auth flow with local state persistence.

## Screen-by-Screen Specifications

### 1. Login Screen (Stack-only, before tabs)
- **Header**: None
- **Layout**: Centered logo, app name, SSO buttons vertically stacked
- **Components**: Apple/Google sign-in buttons, privacy policy link (footer)
- **Safe Area**: Full screen padding (insets.top/bottom + Spacing.xl)

### 2. Dashboard (Tab 1)
- **Header**: Transparent, title "Dashboard", profile avatar button (right)
- **Layout**: ScrollView with status card at top, stats grid, activity list
- **Components**: 
  - Current status card (Present/Absent/On Leave/WFH with colored indicator)
  - Stats grid (2x2): Hours This Week, Leaves Left, WFH Days Used, Attendance %
  - Recent activity list (check-ins, approvals)
- **Empty State**: If no recent activity, show "No recent activity" with empty-activity.png
- **Safe Area**: Top: headerHeight + Spacing.xl, Bottom: tabBarHeight + Spacing.xl

### 3. Check-In/Out Modal (Triggered by FAB)
- **Header**: Custom, title "Check In/Out", close button (left)
- **Layout**: Centered content, non-scrollable
- **Components**:
  - Animated location radius visualization (circular)
  - Distance from office text
  - Large primary button "Check In" or "Check Out" (changes based on current status)
  - Location permission prompt if needed
- **Safe Area**: Top: insets.top + Spacing.xl, Bottom: insets.bottom + Spacing.xl

### 4. Requests (Tab 2)
- **Header**: Transparent, title "Requests", filter button (right)
- **Layout**: ScrollView with segmented control, request cards list
- **Components**:
  - Segmented control: "My Requests" | "Approvals" (if user is manager/admin)
  - Request cards showing type (Leave/WFH), dates, status badge
  - Add button in header (right, next to filter)
- **Empty State**: "No pending requests" with empty-requests.png
- **Safe Area**: Top: headerHeight + Spacing.xl, Bottom: tabBarHeight + Spacing.xl

### 5. New Request Form (Modal from Requests)
- **Header**: Custom, title "New Request", cancel (left), submit (right, disabled until valid)
- **Layout**: ScrollView form
- **Components**:
  - Request type picker (Leave/WFH)
  - Date range picker
  - Reason text input (multiline)
  - Submit button in header
- **Safe Area**: Top: insets.top + Spacing.xl, Bottom: insets.bottom + Spacing.xl

### 6. Request Detail (Stack from Requests)
- **Header**: Default navigation, title "Request Details", back button
- **Layout**: ScrollView
- **Components**:
  - Request info (type, dates, reason, status)
  - Approval timeline (if approved/rejected)
  - Action buttons (Approve/Reject for managers, Cancel for employees if pending)
- **Safe Area**: Top: Spacing.xl, Bottom: tabBarHeight + Spacing.xl

### 7. Team (Tab 3)
- **Header**: Transparent, title "Team", search icon (right)
- **Layout**: List (FlatList)
- **Components**:
  - Employee cards with avatar, name, status badge, role
  - Search bar (appears when search icon tapped)
- **Empty State**: "No team members found" with empty-team.png
- **Safe Area**: Top: headerHeight + Spacing.xl, Bottom: tabBarHeight + Spacing.xl

### 8. Employee Detail (Stack from Team, admin only)
- **Header**: Default navigation, title "Employee Details", back button, edit (right)
- **Layout**: ScrollView with sections
- **Components**:
  - Profile section (avatar, name, role, department)
  - Attendance stats (monthly/yearly)
  - Leave balance
  - Recent check-ins list
- **Safe Area**: Top: Spacing.xl, Bottom: tabBarHeight + Spacing.xl

### 9. Profile (Tab 4)
- **Header**: Transparent, title "Profile"
- **Layout**: ScrollView
- **Components**:
  - User avatar (editable), name, role
  - Settings list: Notifications, Theme (Light/Dark), Language
  - Account section: Log Out, Delete Account (nested)
- **Safe Area**: Top: headerHeight + Spacing.xl, Bottom: tabBarHeight + Spacing.xl

### 10. Reports (Admin only, accessible from Dashboard)
- **Header**: Default navigation, title "Reports", back button, filter (right)
- **Layout**: ScrollView
- **Components**:
  - Date range selector
  - Charts: Attendance trend, Leave distribution
  - Export button
- **Safe Area**: Top: Spacing.xl, Bottom: tabBarHeight + Spacing.xl

## Color Palette

**Primary**: #0891B2 (Teal-600 - professional, trustworthy)
**Secondary**: #0E7490 (Teal-700 - darker accent)
**Background**: #F8FAFC (Slate-50 - soft white)
**Surface**: #FFFFFF (cards, modals)
**Text Primary**: #1E293B (Slate-800)
**Text Secondary**: #64748B (Slate-500)
**Border**: #E2E8F0 (Slate-200)

**Semantic**:
- Success (Present): #10B981 (Green)
- Warning (Pending): #F59E0B (Amber)
- Error (Absent): #EF4444 (Red)
- Info (WFH): #8B5CF6 (Purple)

**Interactive**:
- Button Primary: #0891B2 with 0.9 opacity on press
- Button Secondary: #F1F5F9 with #0891B2 text, 0.8 opacity on press
- FAB: #0891B2 with shadow (offset: width 0, height 2, opacity 0.10, radius 2)

## Typography

**Font**: System (SF Pro for iOS, Roboto for Android)

**Type Scale**:
- Display (32px, Bold): Screen titles
- Heading 1 (24px, Bold): Section headers
- Heading 2 (20px, Semibold): Card titles
- Body (16px, Regular): Main content
- Caption (14px, Regular): Secondary info
- Label (12px, Medium): Badges, tags

## Assets to Generate

1. **icon.png** - App icon with teal location pin containing clock symbol
   - WHERE USED: Device home screen

2. **splash-icon.png** - Simplified version of app icon
   - WHERE USED: App launch screen

3. **empty-activity.png** - Minimal illustration of calendar with checkmark
   - WHERE USED: Dashboard when no recent activity

4. **empty-requests.png** - Illustration of document with clock
   - WHERE USED: Requests tab when no pending requests

5. **empty-team.png** - Illustration of group of people silhouettes
   - WHERE USED: Team tab when no employees found

6. **avatar-preset-1.png** - Default professional avatar (blue circle, white initials placeholder)
   - WHERE USED: Profile screen default, employee cards

7. **location-marker.png** - Teal location pin icon
   - WHERE USED: Check-in modal location visualization