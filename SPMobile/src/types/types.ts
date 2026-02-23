export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatar: string;
  role: "student" | "professor" | "admin";
  pin?: string;
  telephoneEtudiant?: string;
  telephoneConseiller?: string;
  yearLevel?: string;
  anneeScolaire?: string;
  filiere?: string;
  groupe?: string;
}

export interface AttendanceRecord {
  id: string;
  date: Date;
  status: "present" | "late" | "absent";
  courseName: string;
  checkInTime?: string;
  duration?: number; // Added duration property
  studentId: string;
  courseId: string;
  professorId: string;
  location: string;
  distance?: number;
  studentLatitude?: number;
  studentLongitude?: number;
  photoDataUrl?: string;
  validationMethod?: string;
  deviceType?: string;
  gpsType?: string;
  sessionId?: string;
}

export interface Course {
  id: string;
  name: string;
  professorId: string;
  professorName: string;
  schedule?: string;
  room?: string;
  startTime?: string;
  endTime?: string;
  yearLevel?: string;
  schoolYear?: string;
  group?: string;
}

export interface Session {
  id: string;
  courseId: string;
  professorId: string;
  professorLatitude?: number;
  professorLongitude?: number;
  startTime: Date;
  endTime?: Date;
  isActive: boolean;
  // Add other session properties as needed
}

export type NotificationType =
  | "session_started"
  | "session_ended"
  | "attendance_recorded"
  | "permission_request"
  | "permission_approved"
  | "permission_denied"
  | "phone_usage_detected"
  | "alert"
  | "warning"
  | "info";
