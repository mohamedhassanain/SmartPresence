export type UserRole = 'student' | 'professor' | 'admin';
export type YearLevel = '1' | '2' | '3' | '4' | '5';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  avatar?: string;
  yearLevel?: YearLevel; // Niveau scolaire pour les étudiants (1ère, 2ème, 3ème, 4ème, 5ème année)
  pin?: string; // Code PIN de 4 chiffres (pour étudiants ET professeurs)
  
  // Champs additionnels pour les étudiants
  anneeScolaire?: string; // Ex: "2024-2025"
  filiere?: string; // Ex: "Informatique", "Génie Civil"
  telephoneEtudiant?: string; // Numéro de téléphone de l'étudiant
  telephoneConseiller?: string; // Numéro de téléphone du conseiller
  groupe?: string; // Ex: "A", "B", "C"
  
  // Champs additionnels pour les professeurs
  telephoneProfesseur?: string; // Numéro de téléphone du professeur
  matieres?: string[]; // Liste des matières enseignées par le professeur
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  courseId: string;
  courseName: string;
  date: Date;
  status: 'present' | 'absent' | 'late' | 'ongoing';
  checkInTime?: string;
  duration?: number;
  phoneUsageDetected?: boolean;
}

export interface Course {
  id: string;
  name: string;
  professorId: string;
  professorName?: string;
  schedule: string;
  location?: string;
  yearLevel?: YearLevel; // Niveau cible du cours (1ère, 2ème, 3ème, 4ème, 5ème année)
  schoolYear?: string; // Année scolaire (ex: "2024-2025")
  group?: string; // Groupe ciblé (ex: "G1", "G2", "G3")
  filiere?: string; // Filière du cours (ex: "Informatique", "Génie Civil")
  studentCount?: number; // Nombre d'étudiants dans ce cours
  startMode?: 'manual' | 'automatic'; // Mode de démarrage du cours
  recursiveDays?: string[]; // Jours de la semaine où le cours a lieu (ex: ["lundi", "mercredi"])
  startTime?: string; // Heure de début du cours (format "HH:MM")
  endTime?: string; // Heure de fin du cours (format "HH:MM")
  room?: string; // Salle de cours
  createdAt?: string;
  updatedAt?: string;
}

export interface PhonePermission {
  id: string;
  studentId: string;
  studentName: string;
  courseId: string;
  courseName?: string;
  sessionId?: string;
  requestTime: Date;
  duration: number;
  status: 'pending' | 'approved' | 'denied';
  reason?: string;
  professorId?: string;
}

export interface PhoneUsageDetection {
  id: string;
  studentId: string;
  studentName: string;
  courseId: string;
  courseName: string;
  sessionId: string;
  professorId: string;
  detectedAt: string;
  duration: number; // en secondes
  hasPermission: boolean;
  notificationSent: boolean;
}

export interface ClassSession {
  id: string;
  courseId: string;
  courseName: string;
  professorId: string;
  professorName: string;
  startTime: Date;
  endTime?: Date;
  isActive: boolean;
  presentCount: number;
  totalStudents: number;
  // Position GPS du professeur pour vérification proximité (50m)
  professorLatitude?: number;
  professorLongitude?: number;
  professorLocationTimestamp?: string; // Quand la position a été enregistrée
}

export type NotificationType = 
  | 'session_started'
  | 'session_ended'
  | 'attendance_recorded'
  | 'permission_request'
  | 'permission_approved'
  | 'permission_denied'
  | 'phone_usage_detected'
  | 'alert'
  | 'info'
  | 'warning';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  metadata?: {
    courseId?: string;
    courseName?: string;
    sessionId?: string;
    permissionId?: string;
    [key: string]: any;
  };
}
