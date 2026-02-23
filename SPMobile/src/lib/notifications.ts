import { projectId, publicAnonKey } from "../utils/supabase/info"; // Placeholder for Supabase info
import type { NotificationType } from "../types/types"; // Updated import path

interface CreateNotificationParams {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  metadata?: {
    courseId?: string;
    courseName?: string;
    sessionId?: string;
    permissionId?: string;
    [key: string]: any;
  };
}

export async function createNotification(params: CreateNotificationParams): Promise<boolean> {
  try {
    // Simulate API call
    console.log("Simulating notification creation:", params);
    // In a real app, this would be an actual fetch to your Supabase function
    
    // const response = await fetch(
    //   `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/notification`,
    //   {
    //     method: "POST",
    //     headers: {
    //       "Content-Type": "application/json",
    //       Authorization: `Bearer ${publicAnonKey}`,
    //     },
    //     body: JSON.stringify(params),
    //   }
    // );

    // if (!response.ok) {
    //   throw new Error("Failed to create notification");
    // }

    return true; // Simulate success
  } catch (error) {
    console.error("Error creating notification:", error);
    return false;
  }
}

// Helper functions for common notification types

export async function notifySessionStarted(
  professorId: string,
  courseName: string,
  courseId: string
): Promise<boolean> {
  return createNotification({
    userId: professorId,
    type: "session_started",
    title: "Session démarrée",
    message: `La session du cours "${courseName}" a démarré avec succès`,
    metadata: {
      courseId,
      courseName,
    },
  });
}

export async function notifySessionEnded(
  professorId: string,
  courseName: string,
  courseId: string
): Promise<boolean> {
  return createNotification({
    userId: professorId,
    type: "session_ended",
    title: "Session terminée",
    message: `La session du cours "${courseName}" est terminée`,
    metadata: {
      courseId,
      courseName,
    },
  });
}

export async function notifyAttendanceRecorded(
  studentId: string,
  courseName: string,
  courseId: string
): Promise<boolean> {
  return createNotification({
    userId: studentId,
    type: "attendance_recorded",
    title: "Présence enregistrée",
    message: `Votre présence au cours "${courseName}" a été enregistrée`,
    metadata: {
      courseId,
      courseName,
    },
  });
}

export async function notifyPermissionRequest(
  professorId: string,
  studentName: string,
  courseName: string,
  permissionId: string
): Promise<boolean> {
  return createNotification({
    userId: professorId,
    type: "permission_request",
    title: "Nouvelle demande d'autorisation",
    message: `${studentName} demande l'autorisation d'utiliser son téléphone pendant "${courseName}"`,
    metadata: {
      permissionId,
      courseName,
      studentName,
    },
  });
}

export async function notifyPermissionApproved(
  studentId: string,
  courseName: string,
  duration: number
): Promise<boolean> {
  return createNotification({
    userId: studentId,
    type: "permission_approved",
    title: "Autorisation accordée",
    message: `Votre demande d'utilisation du téléphone pour "${courseName}" a été approuvée (${duration} min)`,
    metadata: {
      courseName,
      duration,
    },
  });
}

export async function notifyPermissionDenied(
  studentId: string,
  courseName: string
): Promise<boolean> {
  return createNotification({
    userId: studentId,
    type: "permission_denied",
    title: "Autorisation refusée",
    message: `Votre demande d'utilisation du téléphone pour "${courseName}" a été refusée`,
    metadata: {
      courseName,
    },
  });
}

export async function notifyPhoneUsageDetected(
  studentId: string,
  courseName: string,
  courseId: string
): Promise<boolean> {
  return createNotification({
    userId: studentId,
    type: "phone_usage_detected",
    title: "Utilisation non autorisée détectée",
    message: `Une utilisation non autorisée du téléphone a été détectée pendant "${courseName}"`,
    metadata: {
      courseId,
      courseName,
    },
  });
}

export async function notifyProfessorPhoneUsage(
  professorId: string,
  studentName: string,
  studentEmail: string,
  courseName: string,
  courseId: string,
  sessionId: string
): Promise<boolean> {
  return createNotification({
    userId: professorId,
    type: "alert",
    title: "⚠️ Utilisation téléphone détectée",
    message: `${studentName} utilise son téléphone sans autorisation dans le cours "${courseName}"`,
    metadata: {
      courseId,
      courseName,
      sessionId,
      studentName,
      studentEmail,
      timestamp: new Date().toISOString(),
    },
  });
}

export async function notifyAlert(
  userId: string,
  title: string,
  message: string,
  metadata?: any
): Promise<boolean> {
  return createNotification({
    userId,
    type: "alert",
    title,
    message,
    metadata,
  });
}

export async function notifyWarning(
  userId: string,
  title: string,
  message: string,
  metadata?: any
): Promise<boolean> {
  return createNotification({
    userId,
    type: "warning",
    title,
    message,
    metadata,
  });
}

export async function notifyInfo(
  userId: string,
  title: string,
  message: string,
  metadata?: any
): Promise<boolean> {
  return createNotification({
    userId,
    type: "info",
    title,
    message,
    metadata,
  });
}
