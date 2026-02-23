export interface AttendancePayload {
  studentId: string;
  courseId: string;
  courseName: string;
  professorName: string;
  status: "present" | "absent";
  date: string;
  time: string;
  location: string;
  distance?: number | null;
  studentLatitude: number;
  studentLongitude: number;
  photoDataUrl: string;
  validationMethod: string;
  deviceType: string;
  gpsType: string;
  sessionId: string | null;
  manualMark?: boolean;
  markedBy?: string;
}
