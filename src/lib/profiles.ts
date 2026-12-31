import { UserRole } from "@/types";

/** The starter staff accounts, one per role. */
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
