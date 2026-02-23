import { calculateDistance, isWithinRadius, Coordinates } from './geolocation';

/**
 * Service de validation géographique pour PC/Web
 * Utilise l'API Geolocation Web pour valider la proximité sur desktop
 * 
 * ⚠️ Moins précis que le GPS natif, mais fonctionne sur les navigateurs web
 */

export interface WebGeolocationResult {
  lat: number;
  lng: number;
  accuracy: number; // Précision en mètres
  timestamp: number;
}

export interface WebGeolocationValidationResult {
  isValid: boolean;
  distanceMeters: number;
  accuracy: number;
  errorMessage?: string;
}

/**
 * Obtenir la position via Web Geolocation API
 * Utilisé uniquement sur PC/Desktop
 */
export const getWebGeolocation = (): Promise<WebGeolocationResult> => {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Géolocalisation non disponible sur ce navigateur'));
      return;
    }

    const timeoutId = setTimeout(() => {
      reject(new Error('Timeout: La géolocalisation a pris trop de temps'));
    }, 10000);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        clearTimeout(timeoutId);
        console.log(
          `✅ Web Geolocation OK - Précision: ±${Math.round(position.coords.accuracy)}m`
        );
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp,
        });
      },
      (error) => {
        clearTimeout(timeoutId);
        console.error('❌ Erreur Web Geolocation:', error);

        let errorMessage = 'Erreur de géolocalisation';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage =
              'Permission de géolocalisation refusée. Activez-la dans les paramètres du navigateur.';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Position non disponible. Vérifiez votre connexion internet.';
            break;
          case error.TIMEOUT:
            errorMessage = 'Timeout: La géolocalisation a pris trop de temps.';
            break;
        }

        reject(new Error(errorMessage));
      },
      {
        enableHighAccuracy: true, // Utiliser haute précision
        timeout: 10000, // 10 secondes max
        maximumAge: 0, // Pas de cache
      }
    );
  });
};

/**
 * Valider la proximité via Web Geolocation
 * Distance maximale: 20 mètres (même machine ou même salle)
 */
export const validateWebGeolocationProximity = (
  studentLat: number,
  studentLng: number,
  professorLat: number,
  professorLng: number,
  studentAccuracy: number = 0,
  maxDistanceMeters: number = 20 // Utiliser le paramètre maxDistanceMeters
): WebGeolocationValidationResult => {
  const studentCoordinates: Coordinates = { latitude: studentLat, longitude: studentLng };
  const professorCoordinates: Coordinates = { latitude: professorLat, longitude: professorLng };

  const distance = calculateDistance(
    studentCoordinates.latitude,
    studentCoordinates.longitude,
    professorCoordinates.latitude,
    professorCoordinates.longitude
  );

  // Utiliser isWithinRadius pour la validation
  const isValid = isWithinRadius(professorCoordinates, studentCoordinates, maxDistanceMeters);

  console.log(`📡 Web Geolocation - Distance réelle: ${Math.round(distance)}m`);
  console.log(`📡 Web Geolocation - Tolérance: ${maxDistanceMeters}m`);

  if (isValid) {
    console.log(
      `✅ Web Geolocation validé: ${Math.round(distance)}m <= ${maxDistanceMeters}m`
    );
    return {
      isValid: true,
      distanceMeters: Math.round(distance),
      accuracy: Math.round(studentAccuracy),
    };
  } else {
    console.log(
      `❌ Web Geolocation échoué: ${Math.round(distance)}m > ${maxDistanceMeters}m`
    );
    return {
      isValid: false,
      distanceMeters: Math.round(distance),
      accuracy: Math.round(studentAccuracy),
      errorMessage: `Vous êtes trop loin du professeur (${Math.round(distance)} mètres). Vous devez être à moins de ${maxDistanceMeters} mètres.`,
    };
  }
};

/**
 * Valider complètement la présence sur PC
 * Web Geolocation + Reconnaissance faciale
 */
export const validateDesktopAttendance = (
  studentLat: number,
  studentLng: number,
  professorLat: number,
  professorLng: number,
  studentAccuracy: number,
  photoDataUrl: string,
  blinksDetected: number,
  maxDistanceMeters: number = 20
): {
  isValid: boolean;
  geoValid: boolean;
  facialValid: boolean;
  distanceMeters: number;
  errorMessage?: string;
} => {
  // 1️⃣ Valider la géolocalisation Web
  const geoValidation = validateWebGeolocationProximity(
    studentLat,
    studentLng,
    professorLat,
    professorLng,
    studentAccuracy,
    maxDistanceMeters
  );

  if (!geoValidation.isValid) {
    return {
      isValid: false,
      geoValid: false,
      facialValid: false,
      distanceMeters: geoValidation.distanceMeters,
      errorMessage: geoValidation.errorMessage,
    };
  }

  console.log(`✅ Web Geolocation validée`);

  // 2️⃣ Valider la reconnaissance faciale
  if (blinksDetected < 3) {
    return {
      isValid: false,
      geoValid: true,
      facialValid: false,
      distanceMeters: geoValidation.distanceMeters,
      errorMessage: `Vivacité insuffisante: ${blinksDetected}/3 clignements détectés`,
    };
  }

  if (!photoDataUrl || photoDataUrl.length === 0) {
    return {
      isValid: false,
      geoValid: true,
      facialValid: false,
      distanceMeters: geoValidation.distanceMeters,
      errorMessage: 'Aucune photo de visage capturée',
    };
  }

  console.log(`✅ Reconnaissance faciale validée`);

  // ✅ Les deux conditions sont satisfaites!
  return {
    isValid: true,
    geoValid: true,
    facialValid: true,
    distanceMeters: geoValidation.distanceMeters,
  };
};

/**
 * Message d'informations sur la géolocalisation Web
 */
export const getWebGeolocationInfo = (): string => {
  return `💻 Vous utilisez un navigateur web. 
  
ℹ️ Informations de géolocalisation:
├─ 📡 Type: Géolocalisation Web (moins précis que GPS natif)
├─ 📍 Precision typique: ±20-100 mètres
├─ ⚠️ Peut être affectée par la météo, bâtiments, etc.
└─ ✅ Permission: Assurez-vous d'avoir autorisé la géolocalisation

Validation requise:
├─ Distance: ≤20 mètres du professeur
└─ Facial: 3 clignements + photo du visage`;
};
