import AsyncStorage from "@react-native-async-storage/async-storage";
import { v4 as uuidv4 } from "uuid";

export interface Employee {
  id: string;
  name: string;
  email: string;
  position: string;
  phone: string;
  isAdmin: boolean;
  pin: string;
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  checkInTime: string;
  checkOutTime: string | null;
  date: string;
  isWorkFromHome: boolean;
  location?: { latitude: number; longitude: number };
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  requestDate: string;
  startDate: string;
  endDate: string;
  leaveType: "sick" | "vacation" | "personal" | "other";
  reason: string;
  status: "pending" | "approved" | "rejected";
  adminNotes?: string;
  createdAt: string;
}

export interface OfficeSettings {
  latitude: number;
  longitude: number;
  radius: number;
  name: string;
}

export interface WFHRequest {
  id: string;
  employeeId: string;
  requestDate: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  adminNotes?: string;
  createdAt: string;
}

const KEYS = {
  EMPLOYEES: "employees",
  ATTENDANCE: "attendance",
  LEAVE_REQUESTS: "leave_requests",
  WFH_REQUESTS: "wfh_requests",
  OFFICE_SETTINGS: "office_settings",
  CURRENT_USER: "current_user",
  DEVICE_ID: "device_id",
  DEVICE_BINDING: "device_binding",
};

const DEFAULT_OFFICE: OfficeSettings = {
  latitude: 0,
  longitude: 0,
  radius: 100,
  name: "Main Office",
};

export const storage = {
  async getEmployees(): Promise<Employee[]> {
    try {
      const data = await AsyncStorage.getItem(KEYS.EMPLOYEES);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  async saveEmployee(employee: Omit<Employee, "id" | "createdAt">): Promise<Employee> {
    const employees = await this.getEmployees();
    const newEmployee: Employee = {
      ...employee,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
    };
    employees.push(newEmployee);
    await AsyncStorage.setItem(KEYS.EMPLOYEES, JSON.stringify(employees));
    return newEmployee;
  },

  async updateEmployee(id: string, updates: Partial<Employee>): Promise<Employee | null> {
    const employees = await this.getEmployees();
    const index = employees.findIndex((e) => e.id === id);
    if (index === -1) return null;
    employees[index] = { ...employees[index], ...updates };
    await AsyncStorage.setItem(KEYS.EMPLOYEES, JSON.stringify(employees));
    return employees[index];
  },

  async deleteEmployee(id: string): Promise<boolean> {
    const employees = await this.getEmployees();
    const filtered = employees.filter((e) => e.id !== id);
    await AsyncStorage.setItem(KEYS.EMPLOYEES, JSON.stringify(filtered));
    return filtered.length < employees.length;
  },

  async getEmployeeByEmail(email: string): Promise<Employee | null> {
    const employees = await this.getEmployees();
    return employees.find((e) => e.email.toLowerCase() === email.toLowerCase()) || null;
  },

  async getAttendance(): Promise<AttendanceRecord[]> {
    try {
      const data = await AsyncStorage.getItem(KEYS.ATTENDANCE);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  async getAttendanceByEmployee(employeeId: string): Promise<AttendanceRecord[]> {
    const records = await this.getAttendance();
    return records.filter((r) => r.employeeId === employeeId);
  },

  async getAttendanceByDate(date: string): Promise<AttendanceRecord[]> {
    const records = await this.getAttendance();
    return records.filter((r) => r.date === date);
  },

  async getTodayAttendance(employeeId: string): Promise<AttendanceRecord | null> {
    const today = new Date().toISOString().split("T")[0];
    const records = await this.getAttendanceByEmployee(employeeId);
    return records.find((r) => r.date === today) || null;
  },

  async checkIn(
    employeeId: string,
    isWorkFromHome: boolean,
    location?: { latitude: number; longitude: number }
  ): Promise<AttendanceRecord> {
    const records = await this.getAttendance();
    const today = new Date().toISOString().split("T")[0];
    const now = new Date().toISOString();

    const newRecord: AttendanceRecord = {
      id: uuidv4(),
      employeeId,
      checkInTime: now,
      checkOutTime: null,
      date: today,
      isWorkFromHome,
      location,
    };

    records.push(newRecord);
    await AsyncStorage.setItem(KEYS.ATTENDANCE, JSON.stringify(records));
    return newRecord;
  },

  async checkOut(recordId: string): Promise<AttendanceRecord | null> {
    const records = await this.getAttendance();
    const index = records.findIndex((r) => r.id === recordId);
    if (index === -1) return null;

    records[index].checkOutTime = new Date().toISOString();
    await AsyncStorage.setItem(KEYS.ATTENDANCE, JSON.stringify(records));
    return records[index];
  },

  async manualCheckInOut(
    employeeId: string,
    checkInTime: string,
    checkOutTime: string,
    date: string
  ): Promise<AttendanceRecord> {
    const records = await this.getAttendance();
    const newRecord: AttendanceRecord = {
      id: uuidv4(),
      employeeId,
      checkInTime,
      checkOutTime,
      date,
      isWorkFromHome: true,
    };

    records.push(newRecord);
    await AsyncStorage.setItem(KEYS.ATTENDANCE, JSON.stringify(records));
    return newRecord;
  },

  async getLeaveRequests(): Promise<LeaveRequest[]> {
    try {
      const data = await AsyncStorage.getItem(KEYS.LEAVE_REQUESTS);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  async getLeaveRequestsByEmployee(employeeId: string): Promise<LeaveRequest[]> {
    const requests = await this.getLeaveRequests();
    return requests.filter((r) => r.employeeId === employeeId);
  },

  async createLeaveRequest(
    request: Omit<LeaveRequest, "id" | "status" | "createdAt">
  ): Promise<LeaveRequest> {
    const requests = await this.getLeaveRequests();
    const newRequest: LeaveRequest = {
      ...request,
      id: uuidv4(),
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    requests.push(newRequest);
    await AsyncStorage.setItem(KEYS.LEAVE_REQUESTS, JSON.stringify(requests));
    return newRequest;
  },

  async updateLeaveRequest(
    id: string,
    updates: Partial<LeaveRequest>
  ): Promise<LeaveRequest | null> {
    const requests = await this.getLeaveRequests();
    const index = requests.findIndex((r) => r.id === id);
    if (index === -1) return null;

    requests[index] = { ...requests[index], ...updates };
    await AsyncStorage.setItem(KEYS.LEAVE_REQUESTS, JSON.stringify(requests));
    return requests[index];
  },

  async getWFHRequests(): Promise<WFHRequest[]> {
    try {
      const data = await AsyncStorage.getItem(KEYS.WFH_REQUESTS);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  async getWFHRequestsByEmployee(employeeId: string): Promise<WFHRequest[]> {
    const requests = await this.getWFHRequests();
    return requests.filter((r) => r.employeeId === employeeId);
  },

  async createWFHRequest(
    request: Omit<WFHRequest, "id" | "status" | "createdAt">
  ): Promise<WFHRequest> {
    const requests = await this.getWFHRequests();
    const newRequest: WFHRequest = {
      ...request,
      id: uuidv4(),
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    requests.push(newRequest);
    await AsyncStorage.setItem(KEYS.WFH_REQUESTS, JSON.stringify(requests));
    return newRequest;
  },

  async updateWFHRequest(
    id: string,
    updates: Partial<WFHRequest>
  ): Promise<WFHRequest | null> {
    const requests = await this.getWFHRequests();
    const index = requests.findIndex((r) => r.id === id);
    if (index === -1) return null;

    requests[index] = { ...requests[index], ...updates };
    await AsyncStorage.setItem(KEYS.WFH_REQUESTS, JSON.stringify(requests));
    return requests[index];
  },

  async hasApprovedWFHForDate(employeeId: string, date: string): Promise<boolean> {
    const requests = await this.getWFHRequestsByEmployee(employeeId);
    return requests.some(
      (r) =>
        r.status === "approved" &&
        date >= r.startDate &&
        date <= r.endDate
    );
  },

  async addManualAttendance(
    employeeId: string,
    date: string,
    checkInTime: string,
    checkOutTime: string | null,
    isWorkFromHome: boolean
  ): Promise<AttendanceRecord> {
    const records = await this.getAttendance();
    const newRecord: AttendanceRecord = {
      id: uuidv4(),
      employeeId,
      checkInTime,
      checkOutTime,
      date,
      isWorkFromHome,
    };

    records.push(newRecord);
    await AsyncStorage.setItem(KEYS.ATTENDANCE, JSON.stringify(records));
    return newRecord;
  },

  async getOfficeSettings(): Promise<OfficeSettings> {
    try {
      const data = await AsyncStorage.getItem(KEYS.OFFICE_SETTINGS);
      return data ? JSON.parse(data) : DEFAULT_OFFICE;
    } catch {
      return DEFAULT_OFFICE;
    }
  },

  async saveOfficeSettings(settings: OfficeSettings): Promise<void> {
    await AsyncStorage.setItem(KEYS.OFFICE_SETTINGS, JSON.stringify(settings));
  },

  async getCurrentUser(): Promise<Employee | null> {
    try {
      const data = await AsyncStorage.getItem(KEYS.CURRENT_USER);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  async setCurrentUser(user: Employee | null): Promise<void> {
    if (user) {
      await AsyncStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(user));
    } else {
      await AsyncStorage.removeItem(KEYS.CURRENT_USER);
    }
  },

  async getDeviceId(): Promise<string> {
    let deviceId = await AsyncStorage.getItem(KEYS.DEVICE_ID);
    if (!deviceId) {
      deviceId = uuidv4();
      await AsyncStorage.setItem(KEYS.DEVICE_ID, deviceId);
    }
    return deviceId;
  },

  async getDeviceBinding(): Promise<{ deviceId: string; employeeId: string } | null> {
    try {
      const data = await AsyncStorage.getItem(KEYS.DEVICE_BINDING);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  async bindDeviceToEmployee(employeeId: string): Promise<void> {
    const deviceId = await this.getDeviceId();
    await AsyncStorage.setItem(
      KEYS.DEVICE_BINDING,
      JSON.stringify({ deviceId, employeeId })
    );
  },

  async isDeviceBoundToEmployee(employeeId: string): Promise<boolean> {
    const binding = await this.getDeviceBinding();
    if (!binding) return true;
    return binding.employeeId === employeeId;
  },

  async canEmployeeUseDevice(employeeId: string): Promise<{ allowed: boolean; boundToEmail?: string }> {
    const binding = await this.getDeviceBinding();
    if (!binding) {
      return { allowed: true };
    }
    if (binding.employeeId === employeeId) {
      return { allowed: true };
    }
    const boundEmployee = await this.getEmployeeById(binding.employeeId);
    return { 
      allowed: false, 
      boundToEmail: boundEmployee?.email || "another employee" 
    };
  },

  async getEmployeeById(id: string): Promise<Employee | null> {
    const employees = await this.getEmployees();
    return employees.find((e) => e.id === id) || null;
  },

  async clearDeviceBinding(): Promise<void> {
    await AsyncStorage.removeItem(KEYS.DEVICE_BINDING);
  },

  async initializeDefaultData(): Promise<void> {
    const employees = await this.getEmployees();
    if (employees.length === 0) {
      await this.saveEmployee({
        name: "Admin User",
        email: "admin@company.com",
        position: "HR Manager",
        phone: "555-0100",
        isAdmin: true,
        pin: "1234",
      });
    }
  },
};

export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3;
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

export function formatTime(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatDate(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function getWorkDuration(checkIn: string, checkOut: string | null): string {
  if (!checkOut) return "In progress";
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  const diff = end.getTime() - start.getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${minutes}m`;
}
