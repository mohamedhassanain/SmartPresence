import { projectId, publicAnonKey } from "../utils/supabase/info";

export interface SecuritySettings {
  faceRecognitionEnabled: boolean;
  locationEnabled: boolean;
}

/**
 * Récupère les paramètres de sécurité d'un professeur
 * @param professorId - ID du professeur
 * @returns Les paramètres de sécurité ou les valeurs par défaut
 */
export async function getProfessorSecuritySettings(
  professorId: string
): Promise<SecuritySettings> {
  try {
    // Simulate API call
    console.log("Simulating fetching security settings for professor:", professorId);
    
    // const response = await fetch(
    //   `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/security-settings/${professorId}`,
    //   {
    //     headers: {
    //       Authorization: `Bearer ${publicAnonKey}`,
    //     },
    //   }
    // );

    // if (response.ok) {
    //   const data = await response.json();
    //   return data.settings;
    // }

    // Valeurs par défaut en cas d'erreur ou de simulation
    return {
      faceRecognitionEnabled: true,
      locationEnabled: true,
    };
  } catch (error) {
    console.error("Error fetching security settings:", error);
    // Valeurs par défaut en cas d'erreur
    return {
      faceRecognitionEnabled: true,
      locationEnabled: true,
    };
  }
}

/**
 * Vérifie si la reconnaissance faciale est requise pour un cours
 * @param professorId - ID du professeur qui a créé le cours
 * @returns true si la reconnaissance faciale est activée
 */
export async function isFaceRecognitionRequired(
  professorId: string
): Promise<boolean> {
  const settings = await getProfessorSecuritySettings(professorId);
  return settings.faceRecognitionEnabled;
}

/**
 * Vérifie si la géolocalisation est requise pour un cours
 * @param professorId - ID du professeur qui a créé le cours
 * @returns true si la géolocalisation est activée
 */
export async function isLocationRequired(
  professorId: string
): Promise<boolean> {
  const settings = await getProfessorSecuritySettings(professorId);
  return settings.locationEnabled;
}
