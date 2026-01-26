import { db } from "./db.js";
import { eq, and, desc, gte, lte } from "drizzle-orm";
import {
  employees,
  attendanceRecords,
  leaveRequests,
  wfhRequests,
  officeSettings,
  type Employee,
  type InsertEmployee,
  type AttendanceRecord,
  type InsertAttendance,
  type LeaveRequest,
  type InsertLeaveRequest,
  type WfhRequest,
  type InsertWfhRequest,
  type OfficeSettings,
  type InsertOfficeSettings,
} from "./shared/schema.js";

export const storage = {
  async getEmployees(): Promise<Employee[]> {
    return await db.select().from(employees).orderBy(desc(employees.createdAt));
  },

  async getEmployeeById(id: string): Promise<Employee | undefined> {
    const result = await db.select().from(employees).where(eq(employees.id, id));
    return result[0];
  },

  async getEmployeeByEmail(email: string): Promise<Employee | undefined> {
    const result = await db.select().from(employees).where(eq(employees.email, email));
    return result[0];
  },

  async createEmployee(data: InsertEmployee): Promise<Employee> {
    const result = await db.insert(employees).values(data).returning();
    return result[0];
  },

  async updateEmployee(id: string, data: Partial<InsertEmployee>): Promise<Employee | undefined> {
    const result = await db.update(employees).set(data).where(eq(employees.id, id)).returning();
    return result[0];
  },

  async deleteEmployee(id: string): Promise<boolean> {
    const result = await db.delete(employees).where(eq(employees.id, id)).returning();
    return result.length > 0;
  },

  async getAttendanceRecords(): Promise<AttendanceRecord[]> {
    return await db.select().from(attendanceRecords).orderBy(desc(attendanceRecords.date));
  },

  async getAttendanceByEmployee(employeeId: string): Promise<AttendanceRecord[]> {
    return await db
      .select()
      .from(attendanceRecords)
      .where(eq(attendanceRecords.employeeId, employeeId))
      .orderBy(desc(attendanceRecords.date));
  },

  async getAttendanceByDate(date: string): Promise<AttendanceRecord[]> {
    return await db
      .select()
      .from(attendanceRecords)
      .where(eq(attendanceRecords.date, date));
  },

  async getTodayAttendance(employeeId: string): Promise<AttendanceRecord | undefined> {
    const today = new Date().toISOString().split("T")[0];
    const result = await db
      .select()
      .from(attendanceRecords)
      .where(
        and(
          eq(attendanceRecords.employeeId, employeeId),
          eq(attendanceRecords.date, today)
        )
      );
    return result[0];
  },

  async checkIn(data: InsertAttendance): Promise<AttendanceRecord> {
    const result = await db.insert(attendanceRecords).values(data).returning();
    return result[0];
  },

  async checkOut(id: string): Promise<AttendanceRecord | undefined> {
    const result = await db
      .update(attendanceRecords)
      .set({ checkOutTime: new Date() })
      .where(eq(attendanceRecords.id, id))
      .returning();
    return result[0];
  },

  async createAttendance(data: InsertAttendance): Promise<AttendanceRecord> {
    const result = await db.insert(attendanceRecords).values(data).returning();
    return result[0];
  },

  async getLeaveRequests(): Promise<LeaveRequest[]> {
    return await db.select().from(leaveRequests).orderBy(desc(leaveRequests.createdAt));
  },

  async getLeaveRequestsByEmployee(employeeId: string): Promise<LeaveRequest[]> {
    return await db
      .select()
      .from(leaveRequests)
      .where(eq(leaveRequests.employeeId, employeeId))
      .orderBy(desc(leaveRequests.createdAt));
  },

  async createLeaveRequest(data: InsertLeaveRequest): Promise<LeaveRequest> {
    const result = await db.insert(leaveRequests).values(data).returning();
    return result[0];
  },

  async updateLeaveRequest(
    id: string,
    data: Partial<LeaveRequest>
  ): Promise<LeaveRequest | undefined> {
    const result = await db
      .update(leaveRequests)
      .set(data)
      .where(eq(leaveRequests.id, id))
      .returning();
    return result[0];
  },

  async getWfhRequests(): Promise<WfhRequest[]> {
    return await db.select().from(wfhRequests).orderBy(desc(wfhRequests.createdAt));
  },

  async getWfhRequestsByEmployee(employeeId: string): Promise<WfhRequest[]> {
    return await db
      .select()
      .from(wfhRequests)
      .where(eq(wfhRequests.employeeId, employeeId))
      .orderBy(desc(wfhRequests.createdAt));
  },

  async createWfhRequest(data: InsertWfhRequest): Promise<WfhRequest> {
    const result = await db.insert(wfhRequests).values(data).returning();
    return result[0];
  },

  async updateWfhRequest(
    id: string,
    data: Partial<WfhRequest>
  ): Promise<WfhRequest | undefined> {
    const result = await db
      .update(wfhRequests)
      .set(data)
      .where(eq(wfhRequests.id, id))
      .returning();
    return result[0];
  },

  async hasApprovedWfhForDate(employeeId: string, date: string): Promise<boolean> {
    const result = await db
      .select()
      .from(wfhRequests)
      .where(
        and(
          eq(wfhRequests.employeeId, employeeId),
          eq(wfhRequests.status, "approved"),
          lte(wfhRequests.startDate, date),
          gte(wfhRequests.endDate, date)
        )
      );
    return result.length > 0;
  },

  async getOfficeSettings(): Promise<OfficeSettings | undefined> {
    const result = await db.select().from(officeSettings);
    return result[0];
  },

  async saveOfficeSettings(data: InsertOfficeSettings): Promise<OfficeSettings> {
    const existing = await this.getOfficeSettings();
    if (existing) {
      const result = await db
        .update(officeSettings)
        .set(data)
        .where(eq(officeSettings.id, existing.id))
        .returning();
      return result[0];
    }
    const result = await db.insert(officeSettings).values(data).returning();
    return result[0];
  },

  async initializeDefaultData(): Promise<void> {
    const existingEmployees = await this.getEmployees();
    if (existingEmployees.length === 0) {
      await this.createEmployee({
        name: "Admin User",
        email: "admin@ranksol.com",
        position: "HR Manager",
        phone: "555-0100",
        isAdmin: true,
        pin: "2026",
      });
    }

    const existingOffice = await this.getOfficeSettings();
    if (!existingOffice) {
      await this.saveOfficeSettings({
        name: "Main Office",
        latitude: 0,
        longitude: 0,
        radius: 100,
      });
    }
  },
};
