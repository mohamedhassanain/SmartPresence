/**
 * Wrapper pour les APIs natives React Native
 * Fournit une interface unifiée pour les fonctionnalités natives
 */

import { Platform } from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import { RNCamera } from 'react-native-camera'; // Assuming react-native-camera
import PushNotification from 'react-native-push-notification'; // Assuming react-native-push-notification
import HapticFeedback from 'react-native-haptic-feedback';
import NetInfo from '@react-native-community/netinfo';
import SplashScreen from 'react-native-splash-screen';
import { StatusBar } from 'react-native'; // React Native's StatusBar

/**
 * GÉOLOCALISATION
 */

interface Position {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number | null;
  altitudeAccuracy?: number | null;
  heading?: number | null;
  speed?: number | null;
}

/**
 * Obtenir la position GPS actuelle
 */
export const getCurrentPosition = async (): Promise<Position> => {
  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          altitude: position.coords.altitude,
          altitudeAccuracy: position.coords.altitudeAccuracy,
          heading: position.coords.heading,
          speed: position.coords.speed,
        });
      },
      (error) => {
        let errorMessage = '';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Permission GPS refusée par l\'utilisateur. Autorisez l\'accès à la localisation dans les paramètres de votre appareil.';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Position GPS indisponible. Vérifiez que le GPS est activé sur votre appareil.';
            break;
          case error.TIMEOUT:
            errorMessage = 'Délai d\'attente GPS dépassé. Réessayez dans un endroit avec une meilleure réception.';
            break;
          default:
            errorMessage = error.message || 'Erreur GPS inconnue';
        }
        console.error('Erreur GPS détaillée:', {
          message: errorMessage,
          code: error.code,
          error: error
        });
        reject(new Error(errorMessage));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  });
};

/**
 * Surveiller la position GPS en continu
 */
export const watchPosition = (
  callback: (position: Position) => void,
  errorCallback?: (error: any) => void
): number => {
  return Geolocation.watchPosition(
    (position) => {
      callback({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        altitude: position.coords.altitude,
        altitudeAccuracy: position.coords.altitudeAccuracy,
        heading: position.coords.heading,
        speed: position.coords.speed,
      });
    },
    errorCallback,
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0,
      distanceFilter: 10, // Update every 10 meters
    }
  );
};

/**
 * Arrêter la surveillance de la position
 */
export const clearWatch = (watchId: number): void => {
  Geolocation.clearWatch(watchId);
};

/**
 * CAMÉRA
 */

interface CameraPhoto {
  uri: string; // Local file path
  width: number;
  height: number;
  base64?: string; // Base64 encoded image
}

/**
 * Prendre une photo avec la caméra
 * NOTE: Cette fonction est une simplification.
 * En réalité, `react-native-camera` nécessite un composant `RNCamera`
 * pour être rendu et interagi avec. Pour cette migration, nous allons
 * simuler la prise de photo ou nécessiter une implémentation plus complexe
 * dans le composant `AttendanceCamera`.
 */
export const takePhoto = async (): Promise<CameraPhoto> => {
  // This is a placeholder. Actual camera interaction needs to be done
  // within the component where RNCamera is rendered.
  console.warn("takePhoto: This is a placeholder. Implement actual camera logic in component.");
  return {
    uri: "file://simulated/path/to/photo.jpg",
    width: 1080,
    height: 1920,
    base64: "data:image/jpeg;base64,SIMULATED_BASE64_IMAGE",
  };
};

/**
 * NOTIFICATIONS PUSH
 */

/**
 * Initialiser les notifications push
 */
export const initPushNotifications = async (): Promise<void> => {
  PushNotification.configure({
    onRegister: function (token: any) {
      console.log("TOKEN:", token);
    },
    onNotification: function (notification: any) {
      console.log("NOTIFICATION:", notification);
      notification.finish(PushNotification.FetchResult.NoData);
    },
    onAction: function (notification: any) {
      console.log("ACTION:", notification.action);
      console.log("NOTIFICATION:", notification);
    },
    onRegistrationError: function(err: any) {
      console.error(err.message, err);
    },
    permissions: {
      alert: true,
      badge: true,
      sound: true,
    },
    popInitialNotification: true,
    requestPermissions: true,
  });
};

/**
 * VIBRATIONS (HAPTIC FEEDBACK)
 */

/**
 * Vibration légère (pour feedback touch)
 */
export const vibrateLight = async (): Promise<void> => {
  HapticFeedback.trigger("impactLight", {
    enableVibrateFallback: true,
    ignoreAndroidSystemSettings: false,
  });
};

/**
 * Vibration moyenne
 */
export const vibrateMedium = async (): Promise<void> => {
  HapticFeedback.trigger("impactMedium", {
    enableVibrateFallback: true,
    ignoreAndroidSystemSettings: false,
  });
};

/**
 * Vibration forte (pour succès/erreur)
 */
export const vibrateHeavy = async (): Promise<void> => {
  HapticFeedback.trigger("impactHeavy", {
    enableVibrateFallback: true,
    ignoreAndroidSystemSettings: false,
  });
};

/**
 * RÉSEAU
 */

/**
 * Vérifier le statut de la connexion réseau
 */
export const getNetworkStatus = async (): Promise<{
  connected: boolean;
  connectionType: string;
}> => {
  const state = await NetInfo.fetch();
  return {
    connected: state.isConnected || false,
    connectionType: state.type || 'unknown',
  };
};

/**
 * BARRE DE STATUT
 */

/**
 * Définir la couleur de la barre de statut
 */
export const setStatusBarColor = async (color: string): Promise<void> => {
  StatusBar.setBackgroundColor(color);
};

/**
 * Définir le style de la barre de statut
 */
export const setStatusBarStyle = async (
  style: 'light' | 'dark'
): Promise<void> => {
  StatusBar.setBarStyle(style === 'light' ? 'light-content' : 'dark-content');
};

/**
 * SPLASH SCREEN
 */

/**
 * Cacher le splash screen
 */
export const hideSplashScreen = async (): Promise<void> => {
  SplashScreen.hide();
};

/**
 * Afficher le splash screen
 */
export const showSplashScreen = async (): Promise<void> => {
  SplashScreen.show();
};
