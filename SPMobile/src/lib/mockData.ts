import { type AttendanceRecord, type Course, type User } from '../types/types';

// Note: PhonePermission and ClassSession types are not directly used in the current mobile components,
// but are kept here for consistency if they are needed later.

export const mockStudentUser: User = {
  id: '1',
  email: 'marie.dupont@ecole.fr',
  firstName: 'Marie',
  lastName: 'Dupont',
  role: 'student',
  avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop'
};

export const mockProfessorUser: User = {
  id: 'prof1',
  email: 'jean.martin@ecole.fr',
  firstName: 'Jean',
  lastName: 'Martin',
  role: 'professor',
  avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop'
};

export const mockAttendanceRecords: AttendanceRecord[] = [
  {
    id: '1',
    studentId: '1',
    courseId: 'c1',
    courseName: 'Mathématiques',
    date: new Date(2025, 9, 26, 8, 0),
    status: 'present',
    checkInTime: '08:02',
    location: 'Salle A101',
    professorId: 'prof1',
  },
  {
    id: '2',
    studentId: '1',
    courseId: 'c2',
    courseName: 'Physique',
    date: new Date(2025, 9, 25, 10, 0),
    status: 'present',
    checkInTime: '10:05',
    location: 'Laboratoire B205',
    professorId: 'prof1',
  },
  {
    id: '3',
    studentId: '1',
    courseId: 'c3',
    courseName: 'Informatique',
    date: new Date(2025, 9, 24, 14, 0),
    status: 'late',
    checkInTime: '14:15',
    location: 'Salle Informatique C102',
    professorId: 'prof1',
  },
  {
    id: '4',
    studentId: '1',
    courseId: 'c4',
    courseName: 'Français',
    date: new Date(2025, 9, 23, 9, 0),
    status: 'absent',
    location: 'Amphi D301',
    professorId: 'prof1',
  },
  {
    id: '5',
    studentId: '1',
    courseId: 'c5',
    courseName: 'Histoire',
    date: new Date(2025, 9, 22, 11, 0),
    status: 'present',
    checkInTime: '11:00',
    location: 'Salle A101',
    professorId: 'prof1',
  },
];

export const mockCourses: Course[] = [
  {
    id: 'c1',
    name: 'Mathématiques Avancées',
    professorId: 'prof1',
    professorName: 'Jean Martin',
    // schedule: 'Lun, Mer, Ven - 8h00', // Not directly used in RN components yet
    // studentCount: 32,
    // location: 'Salle A101',
  },
  {
    id: 'c2',
    name: 'Physique Quantique',
    professorId: 'prof1',
    professorName: 'Jean Martin',
    // schedule: 'Mar, Jeu - 10h00',
    // studentCount: 28,
    // location: 'Laboratoire B205',
  },
  {
    id: 'c3',
    name: 'Informatique',
    professorId: 'prof1',
    professorName: 'Jean Martin',
    // schedule: 'Mer - 14h00',
    // studentCount: 35,
    // location: 'Salle Informatique C102',
  },
  {
    id: 'c4',
    name: 'Algorithmique',
    professorId: 'prof1',
    professorName: 'Jean Martin',
    // schedule: 'Ven - 13h00',
    // studentCount: 30,
    // location: 'Amphi D301',
  },
];

// Placeholder for mockPhonePermissions and mockClassSessions if needed later
// export const mockPhonePermissions: PhonePermission[] = [];
// export const mockClassSessions: ClassSession[] = [];

export const mockStudentsList = [
  { id: 's1', name: 'Marie Dupont', status: 'present', phoneUsage: false },
  { id: 's2', name: 'Lucas Bernard', status: 'present', phoneUsage: true },
  { id: 's3', name: 'Sophie Leroy', status: 'present', phoneUsage: false },
  { id: 's4', name: 'Thomas Petit', status: 'late', phoneUsage: false },
  { id: 's5', name: 'Emma Rousseau', status: 'absent', phoneUsage: false },
];

export const calculateAttendanceStats = (records: AttendanceRecord[]) => {
  const total = records.length;
  const present = records.filter(r => r.status === 'present').length;
  const late = records.filter(r => r.status === 'late').length;
  const absent = records.filter(r => r.status === 'absent').length;
  
  return {
    total,
    present,
    late,
    absent,
    attendanceRate: total > 0 ? Math.round(((present + late) / total) * 100) : 0,
    punctualityRate: total > 0 ? Math.round((present / total) * 100) : 0,
  };
};

export const generateMockClassStats = (studentAttendanceRate: number) => {
  // In a real application, these would be calculated based on all students' data.
  // For now, we'll generate mock values that are somewhat dynamic based on the student's attendance.
  if (studentAttendanceRate === 0) {
    return {
      classAverage: 0,
      studentRanking: "N/A",
    };
  }

  const classAverage = Math.min(100, Math.max(60, studentAttendanceRate + (Math.random() * 10 - 5))); // Class average +/- 5% from student's rate
  let studentRanking: string;

  if (studentAttendanceRate >= 95) {
    studentRanking = "Top 5%";
  } else if (studentAttendanceRate >= 90) {
    studentRanking = "Top 10%";
  } else if (studentAttendanceRate >= 80) {
    studentRanking = "Top 25%";
  } else if (studentAttendanceRate >= 70) {
    studentRanking = "Top 50%";
  } else {
    studentRanking = "Bottom 50%";
  }

  return {
    classAverage: Math.round(classAverage),
    studentRanking,
  };
};
