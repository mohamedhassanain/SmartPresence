/**
 * Service de détection et adaptation selon le type d'appareil pour React Native
 * 
 * Téléphone (Mobile):
 * ✅ GPS natif disponible
 * ✅ Caméra frontale
 * ✅ Détection de proximité 20m (précis)
 * ✅ Validation double: GPS + Facial
 */

import { Platform, Dimensions } from 'react-native';

export type DeviceType = 'mobile' | 'tablet'; // Removed 'desktop' as it's a native app

/**
 * Informations sur le type d'appareil
 */
export interface DeviceInfo {
  type: DeviceType;
  isNative: boolean;
  isWeb: boolean; // Always false for a native app
  platform: string;
  hasGPS: boolean;
  hasCamera: boolean;
  supportsDualValidation: boolean; // Native GPS + Facial
  supportsFacialValidation: boolean; // Facial only
  maxDistanceMeters: number; // Distance maximale autorisée
  gpsType: 'native-gps' | 'none'; // Removed 'web-geolocation'
}

/**
 * Obtenir les informations d'appareil pour React Native
 */
export const getDeviceInfo = (): DeviceInfo => {
  const { width } = Dimensions.get('window');
  const isNative = Platform.OS === 'ios' || Platform.OS === 'android';
  const platform = Platform.OS;

  let deviceType: DeviceType = 'mobile';
  if (width >= 768) { // Common breakpoint for tablets
    deviceType = 'tablet';
  }

  // For a pure React Native app, these are always true/false
  const hasGPS = true; // Assume native devices have GPS
  const hasCamera = true; // Assume native devices have camera
  const supportsDualValidation = true; // Native GPS + Facial
  const supportsFacialValidation = true;
  const maxDistanceMeters = 20;

  return {
    type: deviceType,
    isNative: true,
    isWeb: false,
    platform,
    hasGPS,
    hasCamera,
    supportsDualValidation,
    supportsFacialValidation,
    maxDistanceMeters,
    gpsType: hasGPS ? 'native-gps' : 'none',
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

  const errors: Record<string, Record<DeviceType, string>> = {
    noGPS: {
      mobile: "GPS non disponible. Vérifiez que le GPS est activé dans vos paramètres.",
      tablet: "GPS non disponible sur cette tablette.",
    },
    noCamera: {
      mobile: "Caméra non disponible. Vérifiez les permissions.",
      tablet: "Caméra non disponible sur cette tablette.",
    },
    gpsRequired: {
      mobile: "Le GPS est requis pour valider votre présence.",
      tablet: "Le GPS est requis pour valider votre présence.",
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
    return 'dual'; // 📱 Mobile: GPS natif 20m + Facial
  } else if (info.supportsFacialValidation) {
    return 'facial-only'; // Fallback if dual is not supported, but facial is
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

  if (info.type === 'desktop' || info.isWeb) { // This block will likely not be reached in a pure RN app
    return '💡 Conseil: Un téléphone offre une meilleure précision (GPS natif).';
  }

  return '';
};

// Removed getWebGeolocation as it's not applicable to native React Native
