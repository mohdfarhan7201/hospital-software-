"use client";

import React, { createContext, useContext } from "react";
import { User, UserRole } from "@/types";
import { useStore } from "@/lib/store";

interface AuthContextType {
  user: User;
  setUserRole: (role: UserRole) => void;
  login: (email: string, role?: UserRole) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

export const DEMO_PASSWORD = "Hospital@2026";

export const demoProfiles: Record<
  UserRole,
  { name: string; email: string; department: string; photoUrl: string }
> = {
  "Hospital Admin": {
    name: "Dr. Vikramaditya Singhal",
    email: "admin@nuvertos.health",
    department: "Executive Management",
    photoUrl: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&auto=format&fit=crop&q=80",
  },
  "Super Admin": {
    name: "Kavita R. Deshmukh (Group CIO)",
    email: "cio@nuvertos.health",
    department: "System Administration",
    photoUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
  },
  Doctor: {
    name: "Dr. Arvind Subramaniam",
    email: "cardiology@nuvertos.health",
    department: "Cardiology",
    photoUrl: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=150&auto=format&fit=crop&q=80",
  },
  Receptionist: {
    name: "Sneha K. Varma",
    email: "frontdesk@nuvertos.health",
    department: "Front Desk & Registrations",
    photoUrl: "https://images.unsplash.com/photo-1594824813508-4d64319087cf?w=150&auto=format&fit=crop&q=80",
  },
  Nurse: {
    name: "Sister Marykutty Thomas",
    email: "nurse.ccu@nuvertos.health",
    department: "Coronary ICU (CCU)",
    photoUrl: "https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=150&auto=format&fit=crop&q=80",
  },
  Accountant: {
    name: "Ramesh P. Kulkarni",
    email: "accounts@nuvertos.health",
    department: "Accounts & Billing",
    photoUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
  },
  Pharmacist: {
    name: "Deepak S. Joshi",
    email: "pharmacy@nuvertos.health",
    department: "Central Pharmacy",
    photoUrl: "https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=150&auto=format&fit=crop&q=80",
  },
  "Lab Technician": {
    name: "Pooja V. Patil",
    email: "lab@nuvertos.health",
    department: "Clinical Pathology & Biochemistry",
    photoUrl: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=150&auto=format&fit=crop&q=80",
  },
};

function buildUser(role: UserRole): User {
  const profile = demoProfiles[role];
  return {
    id: `usr-${role.toLowerCase().replace(/\s+/g, "-")}`,
    role,
    branchId: "branch-1",
    ...profile,
    avatar: profile.name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join(""),
  };
}

const defaultSession: { role: UserRole; loggedIn: boolean } = {
  role: "Hospital Admin",
  loggedIn: true,
};

const AuthContext = createContext<AuthContextType>({
  user: buildUser(defaultSession.role),
  setUserRole: () => {},
  login: () => {},
  logout: () => {},
  isAuthenticated: true,
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useStore("auth", defaultSession);

  const setUserRole = (role: UserRole) => setSession({ role, loggedIn: true });
  const login = (_email: string, role: UserRole = "Hospital Admin") => setUserRole(role);
  const logout = () => setSession((s) => ({ ...s, loggedIn: false }));

  return (
    <AuthContext.Provider
      value={{
        user: buildUser(demoProfiles[session.role] ? session.role : "Hospital Admin"),
        setUserRole,
        login,
        logout,
        isAuthenticated: session.loggedIn,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
