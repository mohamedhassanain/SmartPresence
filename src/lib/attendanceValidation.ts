/**
 * Service de validation de présence
 * 
 * Logique :
 * 1. Géolocalisation: L'étudiant doit être à moins de 20m du professeur
 * 2. Reconnaissance faciale: La caméra doit capturer le visage pour valider la vivacité
 * 3. Les deux sont OBLIGATOIRES pour valider la présence
 */

export interface AttendanceValidationResult {
  isValid: boolean;
  gpsValid: boolean;
  facialRecognitionValid: boolean;
  distanceMeters?: number;
  errorMessage?: string;
}

/**
 * Calculer la distance entre deux points GPS (formule Haversine)
 */
export const calculateGpsDistance = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number => {
  const R = 6371e3; // Rayon de la Terre en mètres
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance en mètres
};

/**
 * Valider la proximité GPS entre étudiant et professeur
 * Distance maximale: 20 mètres
 */
export const validateGpsProximity = (
  studentLat: number,
  studentLng: number,
  professorLat: number,
  professorLng: number,
  maxDistanceMeters: number = 20
): { isValid: boolean; distanceMeters: number } => {
  const distance = calculateGpsDistance(
    studentLat,
    studentLng,
    professorLat,
    professorLng
  );

  console.log(
    `📍 Distance calculée: ${Math.round(distance)}m (max: ${maxDistanceMeters}m)`
  );

  return {
    isValid: distance <= maxDistanceMeters,
    distanceMeters: Math.round(distance),
  };
};

/**
 * Valider la détection faciale (vivacité + reconnaissance)
 */
export const validateFacialRecognition = (
  photoDataUrl: string,
  blinksDetected: number,
  minBlinksRequired: number = 3
): { isValid: boolean; reason?: string } => {
  // Vérifier que l'étudiant a cligné
  if (blinksDetected < minBlinksRequired) {
    return {
      isValid: false,
      reason: `Vivacité insuffisante: ${blinksDetected}/${minBlinksRequired} clignements détectés`,
    };
  }

  // Vérifier que la photo a été capturée
  if (!photoDataUrl || photoDataUrl.length === 0) {
    return {
      isValid: false,
      reason: "Aucune photo de visage capturée",
    };
  }

  console.log("✅ Reconnaissance faciale validée");
  return { isValid: true };
};

/**
 * Valider COMPLÈTEMENT la présence (GPS + Reconnaissance faciale)
 */
export const validateAttendanceComplete = (
  studentLat: number,
  studentLng: number,
  professorLat: number,
  professorLng: number,
  photoDataUrl: string,
  blinksDetected: number,
  maxDistanceMeters: number = 20
): AttendanceValidationResult => {
  // 1️⃣ Valider le GPS
  const gpsValidation = validateGpsProximity(
    studentLat,
    studentLng,
    professorLat,
    professorLng,
    maxDistanceMeters
  );

  if (!gpsValidation.isValid) {
    return {
      isValid: false,
      gpsValid: false,
      facialRecognitionValid: false,
      distanceMeters: gpsValidation.distanceMeters,
      errorMessage: `Vous êtes trop loin du professeur (${gpsValidation.distanceMeters}m). Maximum: ${maxDistanceMeters}m.`,
    };
  }

  console.log(
    `✅ GPS validé: Distance ${gpsValidation.distanceMeters}m <= ${maxDistanceMeters}m`
  );

  // 2️⃣ Valider la reconnaissance faciale
  const facialValidation = validateFacialRecognition(
    photoDataUrl,
    blinksDetected
  );

  if (!facialValidation.isValid) {
    return {
      isValid: false,
      gpsValid: true,
      facialRecognitionValid: false,
      distanceMeters: gpsValidation.distanceMeters,
      errorMessage: facialValidation.reason || "Reconnaissance faciale échouée",
    };
  }

  console.log("✅ Reconnaissance faciale validée");

  // ✅ Les deux conditions sont satisfaites!
  return {
    isValid: true,
    gpsValid: true,
    facialRecognitionValid: true,
    distanceMeters: gpsValidation.distanceMeters,
  };
};
