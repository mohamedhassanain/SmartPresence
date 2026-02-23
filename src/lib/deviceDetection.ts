/**
 * Service de détection et adaptation selon le type d'appareil
 * TÉLÉPHONE vs PC - Logique différente
 * 
 * Téléphone (Mobile):
 * ✅ GPS natif disponible
 * ✅ Caméra frontale
 * ✅ Détection de proximité 20m (précis)
 * ✅ Validation double: GPS + Facial
 * 
 * PC/Web (Desktop):
 * ✅ Geolocation Web API disponible (moins précis)
 * ✅ Caméra web (si disponible)
 * ✅ Vérification de proximité 20m (Web Geolocation)
 * ✅ Validation double: Web Geolocation + Facial
 */

import { Capacitor } from '@capacitor/core';

export type DeviceType = 'mobile' | 'desktop' | 'tablet';

/**
 * Informations sur le type d'appareil
 */
export interface DeviceInfo {
  type: DeviceType;
  isNative: boolean;
  isWeb: boolean;
  platform: string;
  hasGPS: boolean;
  hasWebGeolocation: boolean; // Web Geolocation API pour PC
  hasCamera: boolean;
  supportsDualValidation: boolean; // GPS/WebGeolocation + Facial
  supportsFacialValidation: boolean; // Facial only
  maxDistanceMeters: number; // Distance maximale autorisée
  gpsType: 'native-gps' | 'web-geolocation' | 'none'; // Type de GPS
}

/**
 * Détecter le type d'appareil
 * Retourne: 'mobile' | 'desktop' | 'tablet'
 */
export const detectDeviceType = (): DeviceType => {
  const userAgent = navigator.userAgent.toLowerCase();
  const screenWidth = window.innerWidth;

  // Détection par User Agent
  if (
    /mobile|iphone|ipod|android/.test(userAgent) &&
    !/ipad/.test(userAgent)
  ) {
    return 'mobile';
  }

  if (/ipad|android.*tablet/.test(userAgent)) {
    return 'tablet';
  }

  // Détection par écran (mobile généralement < 768px)
  if (screenWidth < 768) {
    return 'mobile';
  }

  return 'desktop';
};

/**
 * Obtenir les informations d'appareil
 */
export const getDeviceInfo = (): DeviceInfo => {
  const deviceType = detectDeviceType();
  const isNative = Capacitor.isNativePlatform();
  const platform = Capacitor.getPlatform();

  // Déterminer capacités selon type d'appareil
  let hasGPS = false;
  let hasCamera = false;
  let supportsDualValidation = false;
  let supportsFacialValidation = false;
  let maxDistanceMeters = 20;
  const hasWebGeolocation = 'geolocation' in navigator;

  if (deviceType === 'mobile' && isNative) {
    // 📱 MOBILE NATIF (Android/iOS)
    hasGPS = true;
    hasCamera = true;
    supportsDualValidation = true; // ✅ GPS natif + Facial
    supportsFacialValidation = true;
  } else if (deviceType === 'tablet' && isNative) {
    // 📱 TABLET NATIF
    hasGPS = true; // Certaines tablettes ont GPS
    hasCamera = true;
    supportsDualValidation = true; // ✅ GPS natif + Facial
    supportsFacialValidation = true;
  } else if (deviceType === 'desktop' || !isNative) {
    // 💻 DESKTOP / WEB
    hasGPS = false; // ❌ GPS natif pas disponible
    hasCamera = true; // ✅ Caméra web possible
    supportsDualValidation = hasWebGeolocation; // ✅ Web Geolocation + Facial
    supportsFacialValidation = true; // ✅ Facial only
  }

  return {
    type: deviceType,
    isNative,
    isWeb: platform === 'web',
    platform,
    hasGPS,
    hasWebGeolocation,
    hasCamera,
    supportsDualValidation,
    supportsFacialValidation,
    maxDistanceMeters,
    gpsType: hasGPS
      ? 'native-gps'
      : hasWebGeolocation
        ? 'web-geolocation'
        : 'none',
  };
};

/**
 * Logger les informations d'appareil
 */
export const logDeviceInfo = (): DeviceInfo => {
  const info = getDeviceInfo();

  console.log('🔍 DEVICE INFO:', {
    type: info.type,
    platform: info.platform,
    isNative: info.isNative,
    isWeb: info.isWeb,
  });

  console.log('📊 CAPACITÉS:', {
    hasGPS: info.hasGPS ? '✅ GPS' : '❌ GPS',
    hasCamera: info.hasCamera ? '✅ Caméra' : '❌ Caméra',
    validation: info.supportsDualValidation
      ? '✅ Double (GPS + Facial)'
      : info.supportsFacialValidation
        ? '✅ Simple (Facial only)'
        : '❌ Aucune',
    maxDistance: info.maxDistanceMeters > 0 ? `${info.maxDistanceMeters}m` : 'N/A',
  });

  return info;
};

/**
 * Obtenir le message d'erreur approprié selon l'appareil
 */
export const getDeviceSpecificError = (errorType: string): string => {
  const info = getDeviceInfo();

  const errors: Record<string, Record<string, string>> = {
    noGPS: {
      mobile: "GPS non disponible. Vérifiez que le GPS est activé dans vos paramètres.",
      tablet: "GPS non disponible sur cette tablette.",
      desktop: "💻 La validation de proximité GPS n'est pas disponible sur PC. Seule la reconnaissance faciale sera validée.",
    },
    noCamera: {
      mobile: "Caméra non disponible. Vérifiez les permissions.",
      tablet: "Caméra non disponible sur cette tablette.",
      desktop: "Caméra web non disponible. Assurez-vous qu'une caméra est connectée et autorisée.",
    },
    gpsRequired: {
      mobile: "Le GPS est requis pour valider votre présence.",
      tablet: "Le GPS est requis pour valider votre présence.",
      desktop: "⚠️ Vous utilisez un PC. Seule la reconnaissance faciale sera validée (pas de GPS).",
    },
  };

  return errors[errorType]?.[info.type] || "Erreur inconnue";
};

/**
 * Déterminer le mode de validation selon l'appareil
 */
export const getValidationMode = (): 'dual' | 'facial-only' | 'none' => {
  const info = getDeviceInfo();

  if (info.supportsDualValidation) {
    return 'dual'; // 📱 Mobile: GPS 20m + Facial
  } else if (info.supportsFacialValidation) {
    return 'facial-only'; // 💻 Desktop: Facial only
  } else {
    return 'none'; // ❌ Aucune validation possible
  }
};

/**
 * Interface de validation selon l'appareil
 */
export interface ValidationMode {
  mode: 'dual' | 'facial-only' | 'none';
  requiresGPS: boolean;
  requiresFacial: boolean;
  description: string;
}

/**
 * Obtenir les détails du mode de validation
 */
export const getValidationModeDetails = (): ValidationMode => {
  const mode = getValidationMode();
  const info = getDeviceInfo();

  const modeDescription = () => {
    if (info.gpsType === 'native-gps') {
      return `📱 Mobile - Validation double: GPS natif ${info.maxDistanceMeters}m + Reconnaissance faciale`;
    } else if (info.gpsType === 'web-geolocation') {
      return `💻 Desktop - Validation double: Géolocalisation Web ${info.maxDistanceMeters}m + Reconnaissance faciale`;
    } else {
      return '❌ Aucune validation possible';
    }
  };

  const modes: Record<string, ValidationMode> = {
    dual: {
      mode: 'dual',
      requiresGPS: true,
      requiresFacial: true,
      description: modeDescription(),
    },
    'facial-only': {
      mode: 'facial-only',
      requiresGPS: false,
      requiresFacial: true,
      description: '❌ Géolocalisation non disponible - Validation faciale uniquement',
    },
    none: {
      mode: 'none',
      requiresGPS: false,
      requiresFacial: false,
      description: '❌ Aucune validation possible',
    },
  };

  return modes[mode];
};

/**
 * Message de bienvenue selon l'appareil
 */
export const getWelcomeMessage = (): string => {
  const info = getDeviceInfo();

  if (info.type === 'mobile' && info.isNative) {
    return `📱 Bienvenue! Vous utilisez un téléphone. Validation double requise: GPS natif 20m + Reconnaissance faciale.`;
  } else if (info.type === 'tablet') {
    return `📱 Bienvenue! Vous utilisez une tablette. Validation: GPS + Reconnaissance faciale.`;
  } else if (info.type === 'desktop' || info.isWeb) {
    if (info.hasWebGeolocation) {
      return `💻 Bienvenue! Vous utilisez un PC. Validation double requise: Géolocalisation Web 20m + Reconnaissance faciale. ⚠️ Note: Moins précis qu'un téléphone.`;
    } else {
      return `💻 Bienvenue! Vous utilisez un PC. Seule la reconnaissance faciale sera validée (géolocalisation non disponible).`;
    }
  }

  return '👋 Bienvenue!';
};

/**
 * Vérifier si la validation est possible sur cet appareil
 */
export const canValidateAttendance = (): boolean => {
  const mode = getValidationMode();
  return mode !== 'none';
};

/**
 * Recommandation pour le meilleur usage
 */
export const getRecommendation = (): string => {
  const info = getDeviceInfo();

  if (info.type === 'desktop' || info.isWeb) {
    if (info.hasWebGeolocation) {
      return '💡 Conseil: Un téléphone offre une meilleure précision (GPS natif vs Web Geolocation).';
    } else {
      return '💡 Conseil: Utilisez plutôt un téléphone pour une meilleure sécurité (avec GPS natif).';
    }
  }

  return '';
};

/**
 * Obtenir les coordonnées GPS via Web Geolocation API
 * Utilisé pour les PC/Desktop
 */
export const getWebGeolocation = (): Promise<{ lat: number; lng: number }> => {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Géolocalisation non disponible'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (error) => {
        reject(new Error(`Erreur géolocalisation: ${error.message}`));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  });
};
