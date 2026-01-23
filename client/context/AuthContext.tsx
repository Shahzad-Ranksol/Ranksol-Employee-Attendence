import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { storage, Employee } from "@/lib/storage";

interface AuthContextType {
  user: Employee | null;
  isLoading: boolean;
  login: (email: string, pin: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Employee | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      await storage.initializeDefaultData();
      const currentUser = await storage.getCurrentUser();
      setUser(currentUser);
    } catch (error) {
      console.error("Failed to load user:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, pin: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const employee = await storage.getEmployeeByEmail(email);
      if (!employee) {
        return { success: false, error: "Employee not found" };
      }
      if (employee.pin !== pin) {
        return { success: false, error: "Invalid PIN" };
      }
      
      if (!employee.isAdmin) {
        const deviceCheck = await storage.canEmployeeUseDevice(employee.id);
        if (!deviceCheck.allowed) {
          return { 
            success: false, 
            error: `This device is registered to ${deviceCheck.boundToEmail}. Each employee must use their own device.` 
          };
        }
        await storage.bindDeviceToEmployee(employee.id);
      }
      
      await storage.setCurrentUser(employee);
      setUser(employee);
      return { success: true };
    } catch (error) {
      return { success: false, error: "Login failed. Please try again." };
    }
  };

  const logout = async () => {
    await storage.setCurrentUser(null);
    setUser(null);
  };

  const refreshUser = async () => {
    if (user) {
      const employees = await storage.getEmployees();
      const updatedUser = employees.find((e) => e.id === user.id);
      if (updatedUser) {
        setUser(updatedUser);
        await storage.setCurrentUser(updatedUser);
      }
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
