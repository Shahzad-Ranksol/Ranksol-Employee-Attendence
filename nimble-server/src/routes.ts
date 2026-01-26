import type { Express } from "express";
import { createServer, type Server } from "node:http";
import { storage } from "./storage.js";

export async function registerRoutes(app: Express): Promise<Server> {
  await storage.initializeDefaultData();

  app.get("/api/employees", async (req, res) => {
    try {
      const employees = await storage.getEmployees();
      res.json(employees);
    } catch (error) {
      console.error("Error fetching employees:", error);
      res.status(500).json({ error: "Failed to fetch employees" });
    }
  });

  app.get("/api/employees/:id", async (req, res) => {
    try {
      const employee = await storage.getEmployeeById(req.params.id);
      if (!employee) {
        return res.status(404).json({ error: "Employee not found" });
      }
      res.json(employee);
    } catch (error) {
      console.error("Error fetching employee:", error);
      res.status(500).json({ error: "Failed to fetch employee" });
    }
  });

  app.get("/api/employees/email/:email", async (req, res) => {
    try {
      const employee = await storage.getEmployeeByEmail(req.params.email);
      if (!employee) {
        return res.status(404).json({ error: "Employee not found" });
      }
      res.json(employee);
    } catch (error) {
      console.error("Error fetching employee by email:", error);
      res.status(500).json({ error: "Failed to fetch employee" });
    }
  });

  app.post("/api/employees", async (req, res) => {
    try {
      const employee = await storage.createEmployee(req.body);
      res.status(201).json(employee);
    } catch (error) {
      console.error("Error creating employee:", error);
      res.status(500).json({ error: "Failed to create employee" });
    }
  });

  app.put("/api/employees/:id", async (req, res) => {
    try {
      const employee = await storage.updateEmployee(req.params.id, req.body);
      if (!employee) {
        return res.status(404).json({ error: "Employee not found" });
      }
      res.json(employee);
    } catch (error) {
      console.error("Error updating employee:", error);
      res.status(500).json({ error: "Failed to update employee" });
    }
  });

  app.delete("/api/employees/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteEmployee(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Employee not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting employee:", error);
      res.status(500).json({ error: "Failed to delete employee" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, pin } = req.body;
      const employee = await storage.getEmployeeByEmail(email);
      if (!employee) {
        return res.status(401).json({ error: "Employee not found" });
      }
      if (employee.pin !== pin) {
        return res.status(401).json({ error: "Invalid PIN" });
      }
      res.json(employee);
    } catch (error) {
      console.error("Error during login:", error);
      res.status(500).json({ error: "Login failed" });
    }
  });

  app.get("/api/attendance", async (req, res) => {
    try {
      const { employeeId, date } = req.query;
      let records;
      if (employeeId) {
        records = await storage.getAttendanceByEmployee(employeeId as string);
      } else if (date) {
        records = await storage.getAttendanceByDate(date as string);
      } else {
        records = await storage.getAttendanceRecords();
      }
      res.json(records);
    } catch (error) {
      console.error("Error fetching attendance:", error);
      res.status(500).json({ error: "Failed to fetch attendance records" });
    }
  });

  app.get("/api/attendance/today/:employeeId", async (req, res) => {
    try {
      const record = await storage.getTodayAttendance(req.params.employeeId);
      res.json(record || null);
    } catch (error) {
      console.error("Error fetching today's attendance:", error);
      res.status(500).json({ error: "Failed to fetch attendance" });
    }
  });

  app.post("/api/attendance/checkin", async (req, res) => {
    try {
      const { employeeId, isWorkFromHome, latitude, longitude } = req.body;
      const today = new Date().toISOString().split("T")[0];
      const record = await storage.checkIn({
        employeeId,
        checkInTime: new Date(),
        date: today,
        isWorkFromHome: isWorkFromHome || false,
        latitude,
        longitude,
      });
      res.status(201).json(record);
    } catch (error) {
      console.error("Error during check-in:", error);
      res.status(500).json({ error: "Check-in failed" });
    }
  });

  app.post("/api/attendance/checkout/:id", async (req, res) => {
    try {
      const record = await storage.checkOut(req.params.id);
      if (!record) {
        return res.status(404).json({ error: "Attendance record not found" });
      }
      res.json(record);
    } catch (error) {
      console.error("Error during check-out:", error);
      res.status(500).json({ error: "Check-out failed" });
    }
  });

  app.post("/api/attendance/manual", async (req, res) => {
    try {
      const record = await storage.createAttendance(req.body);
      res.status(201).json(record);
    } catch (error) {
      console.error("Error creating manual attendance:", error);
      res.status(500).json({ error: "Failed to create attendance record" });
    }
  });

  app.get("/api/leave-requests", async (req, res) => {
    try {
      const { employeeId } = req.query;
      let requests;
      if (employeeId) {
        requests = await storage.getLeaveRequestsByEmployee(employeeId as string);
      } else {
        requests = await storage.getLeaveRequests();
      }
      res.json(requests);
    } catch (error) {
      console.error("Error fetching leave requests:", error);
      res.status(500).json({ error: "Failed to fetch leave requests" });
    }
  });

  app.post("/api/leave-requests", async (req, res) => {
    try {
      const request = await storage.createLeaveRequest(req.body);
      res.status(201).json(request);
    } catch (error) {
      console.error("Error creating leave request:", error);
      res.status(500).json({ error: "Failed to create leave request" });
    }
  });

  app.put("/api/leave-requests/:id", async (req, res) => {
    try {
      const request = await storage.updateLeaveRequest(req.params.id, req.body);
      if (!request) {
        return res.status(404).json({ error: "Leave request not found" });
      }
      res.json(request);
    } catch (error) {
      console.error("Error updating leave request:", error);
      res.status(500).json({ error: "Failed to update leave request" });
    }
  });

  app.get("/api/wfh-requests", async (req, res) => {
    try {
      const { employeeId } = req.query;
      let requests;
      if (employeeId) {
        requests = await storage.getWfhRequestsByEmployee(employeeId as string);
      } else {
        requests = await storage.getWfhRequests();
      }
      res.json(requests);
    } catch (error) {
      console.error("Error fetching WFH requests:", error);
      res.status(500).json({ error: "Failed to fetch WFH requests" });
    }
  });

  app.post("/api/wfh-requests", async (req, res) => {
    try {
      const request = await storage.createWfhRequest(req.body);
      res.status(201).json(request);
    } catch (error) {
      console.error("Error creating WFH request:", error);
      res.status(500).json({ error: "Failed to create WFH request" });
    }
  });

  app.put("/api/wfh-requests/:id", async (req, res) => {
    try {
      const request = await storage.updateWfhRequest(req.params.id, req.body);
      if (!request) {
        return res.status(404).json({ error: "WFH request not found" });
      }
      res.json(request);
    } catch (error) {
      console.error("Error updating WFH request:", error);
      res.status(500).json({ error: "Failed to update WFH request" });
    }
  });

  app.get("/api/wfh-requests/check/:employeeId/:date", async (req, res) => {
    try {
      const hasApproved = await storage.hasApprovedWfhForDate(
        req.params.employeeId,
        req.params.date
      );
      res.json({ hasApprovedWfh: hasApproved });
    } catch (error) {
      console.error("Error checking WFH approval:", error);
      res.status(500).json({ error: "Failed to check WFH approval" });
    }
  });

  app.get("/api/office-settings", async (req, res) => {
    try {
      const settings = await storage.getOfficeSettings();
      res.json(settings || { name: "Main Office", latitude: 0, longitude: 0, radius: 100 });
    } catch (error) {
      console.error("Error fetching office settings:", error);
      res.status(500).json({ error: "Failed to fetch office settings" });
    }
  });

  app.post("/api/office-settings", async (req, res) => {
    try {
      const settings = await storage.saveOfficeSettings(req.body);
      res.json(settings);
    } catch (error) {
      console.error("Error saving office settings:", error);
      res.status(500).json({ error: "Failed to save office settings" });
    }
  });

  app.get("/api/reports/attendance", async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      const records = await storage.getAttendanceRecords();
      const employees = await storage.getEmployees();
      
      let filteredRecords = records;
      if (startDate) {
        filteredRecords = filteredRecords.filter(r => r.date >= (startDate as string));
      }
      if (endDate) {
        filteredRecords = filteredRecords.filter(r => r.date <= (endDate as string));
      }

      const report = {
        totalRecords: filteredRecords.length,
        officeAttendance: filteredRecords.filter(r => !r.isWorkFromHome).length,
        wfhAttendance: filteredRecords.filter(r => r.isWorkFromHome).length,
        activeToday: filteredRecords.filter(r => 
          r.date === new Date().toISOString().split("T")[0] && !r.checkOutTime
        ).length,
        employees: employees.length,
        records: filteredRecords,
      };
      
      res.json(report);
    } catch (error) {
      console.error("Error generating attendance report:", error);
      res.status(500).json({ error: "Failed to generate report" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
