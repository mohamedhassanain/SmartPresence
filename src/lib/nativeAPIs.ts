/**
 * Wrapper pour les APIs natives Capacitor
 * Fournit une interface unifiée pour web et native
 */

import { isNative } from './platform';

// Imports conditionnels pour éviter les erreurs en mode web
let Geolocation: any;
let Camera: any;
let CameraResultType: any;
let CameraSource: any;
let PushNotifications: any;
let Haptics: any;
let ImpactStyle: any;
let Network: any;
let StatusBar: any;
let Style: any;
let SplashScreen: any;

// Charger les modules Capacitor uniquement en mode natif
if (isNative()) {
  try {
    import('@capacitor/geolocation').then(module => {
      Geolocation = module.Geolocation;
    });
    import('@capacitor/camera').then(module => {
      Camera = module.Camera;
      CameraResultType = module.CameraResultType;
      CameraSource = module.CameraSource;
    });
    import('@capacitor/push-notifications').then(module => {
      PushNotifications = module.PushNotifications;
    });
    import('@capacitor/haptics').then(module => {
      Haptics = module.Haptics;
      ImpactStyle = module.ImpactStyle;
    });
    import('@capacitor/network').then(module => {
      Network = module.Network;
    });
    import('@capacitor/status-bar').then(module => {
      StatusBar = module.StatusBar;
      Style = module.Style;
    });
    import('@capacitor/splash-screen').then(module => {
      SplashScreen = module.SplashScreen;
    });
  } catch (error) {
    console.warn('⚠️ Capacitor modules not available:', error);
  }
}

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
  if (!isNative()) {
    // Fallback Web API avec gestion d'erreur améliorée
    // En mode HTTP, la géolocalisation est bloquée par les navigateurs modernes.
    // Pour le développement en HTTP, nous retournons une position par défaut configurable.
    const defaultLatitude = import.meta.env.VITE_DEFAULT_LATITUDE ? parseFloat(import.meta.env.VITE_DEFAULT_LATITUDE) : 0;
    const defaultLongitude = import.meta.env.VITE_DEFAULT_LONGITUDE ? parseFloat(import.meta.env.VITE_DEFAULT_LONGITUDE) : 0;

    console.log(`ℹ️ Géolocalisation simulée en HTTP. Retourne une position par défaut (${defaultLatitude}, ${defaultLongitude}).`);
    return {
      latitude: defaultLatitude,
      longitude: defaultLongitude,
      accuracy: 9999, // Indique une très faible précision
    };
  }

  try {
    // Vérifier les permissions
    let permissionStatus = await Geolocation.checkPermissions();
    if (permissionStatus.location !== 'granted') {
      console.log('ℹ️ GPS permission not granted, requesting...');
      const requestResult = await Geolocation.requestPermissions();
      if (requestResult.location !== 'granted') {
        throw new Error('Permission GPS refusée par l\'utilisateur.');
      }
      console.log('✅ GPS permission granted after request.');
    } else {
      console.log('✅ GPS permission already granted.');
    }

    // Obtenir la position
    const position = await Geolocation.getCurrentPosition({
      enableHighAccuracy: true,
      timeout: 30000, // Augmenté à 30 secondes
      maximumAge: 0,
    });

    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy,
      altitude: position.coords.altitude,
      altitudeAccuracy: position.coords.altitudeAccuracy,
      heading: position.coords.heading,
      speed: position.coords.speed,
    };
  } catch (error: any) {
    let errorMessage = 'Erreur GPS inconnue';
    if (error.message.includes('Permission GPS refusée')) {
      errorMessage = 'Permission GPS refusée par l\'utilisateur. Veuillez autoriser l\'accès à la localisation dans les paramètres de votre appareil.';
    } else if (error.message.includes('timeout')) {
      errorMessage = 'Délai d\'attente GPS dépassé. Réessayez dans un endroit avec une meilleure réception.';
    } else if (error.message.includes('unavailable')) {
      errorMessage = 'Position GPS indisponible. Vérifiez que le GPS est activé sur votre appareil.';
    }
    
    console.error('❌ Erreur lors de l\'obtention de la position (native):', error);
    throw new Error(errorMessage);
  }
};

/**
 * Surveiller la position GPS en continu
 */
export const watchPosition = async (
  callback: (position: Position) => void,
  errorCallback?: (error: GeolocationPositionError) => void
): Promise<string> => {
  if (!isNative()) {
    // Fallback Web API
    const id = navigator.geolocation.watchPosition(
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
      (error) => errorCallback?.(error), // Explicitly type error
      {
        enableHighAccuracy: true,
        timeout: 30000, // Augmenté à 30 secondes
        maximumAge: 0,
      }
    );
    return String(id);
  }

  try {
    const id = await Geolocation.watchPosition(
      {
        enableHighAccuracy: true,
        timeout: 30000, // Augmenté à 30 secondes
        maximumAge: 0,
      },
      (position: GeolocationPosition | null, err: GeolocationPositionError | null) => { // Explicitly type position and err
        if (err) {
          errorCallback?.(err);
          return;
        }
        if (position) {
          callback({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            altitude: position.coords.altitude,
            altitudeAccuracy: position.coords.altitudeAccuracy,
            heading: position.coords.heading,
            speed: position.coords.speed,
          });
        }
      }
    );
    return id;
  } catch (error) {
    console.error('Error watching position:', error);
    throw error;
  }
};

/**
 * Arrêter la surveillance de la position
 */
export const clearWatch = async (watchId: string): Promise<void> => {
  if (!isNative()) {
    navigator.geolocation.clearWatch(Number(watchId));
    return;
  }

  await Geolocation.clearWatch({ id: watchId });
};

/**
 * CAMÉRA
 */

interface CameraPhoto {
  dataUrl?: string;
  webPath?: string;
  path?: string;
  format: string;
}

/**
 * Prendre une photo avec la caméra
 */
export const takePhoto = async (): Promise<CameraPhoto> => {
  if (!isNative()) {
    // Fallback: utiliser input file pour web
    return new Promise((resolve, reject) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.capture = 'environment';

      input.onchange = (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file) {
          reject(new Error('No file selected'));
          return;
        }

        const reader = new FileReader();
        reader.onload = () => {
          resolve({
            dataUrl: reader.result as string,
            format: file.type.split('/')[1] || 'jpeg',
          });
        };
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      };

      input.click();
    });
  }

  try {
    const image = await Camera.getPhoto({
      quality: 90,
      allowEditing: false,
      resultType: CameraResultType.DataUrl,
      source: CameraSource.Camera,
      saveToGallery: false,
    });

    return {
      dataUrl: image.dataUrl,
      webPath: image.webPath,
      path: image.path,
      format: image.format,
    };
  } catch (error) {
    console.error('Error taking photo:', error);
    throw error;
  }
};

/**
 * NOTIFICATIONS PUSH
 */

/**
 * Initialiser les notifications push
 */
export const initPushNotifications = async (): Promise<void> => {
  if (!isNative()) {
    console.log('Push notifications not available in web');
    return;
  }

  try {
    // Demander la permission
    const permStatus = await PushNotifications.requestPermissions();

    if (permStatus.receive === 'granted') {
      // Enregistrer pour les notifications
      await PushNotifications.register();
    } else {
      console.warn('Push notification permission not granted');
    }

    // Écouter les événements
    PushNotifications.addListener('registration', (token: { value: string }) => { // Explicitly type token
      console.log('Push registration success, token:', token.value);
    });

    PushNotifications.addListener('registrationError', (error: any) => {
      console.error('Push registration error:', error);
    });

    PushNotifications.addListener('pushNotificationReceived', (notification: any) => { // Explicitly type notification
      console.log('Push received:', notification);
    });

    PushNotifications.addListener(
      'pushNotificationActionPerformed',
      (notification: any) => { // Explicitly type notification
        console.log('Push action performed:', notification);
      }
    );
  } catch (error) {
    console.error('Error initializing push notifications:', error);
  }
};

/**
 * VIBRATIONS (HAPTIC FEEDBACK)
 */

/**
 * Vibration légère (pour feedback touch)
 */
export const vibrateLight = async (): Promise<void> => {
  if (!isNative()) {
    // Fallback web vibration API
    if (navigator.vibrate) {
      navigator.vibrate(10);
    }
    return;
  }

  try {
    await Haptics.impact({ style: ImpactStyle.Light });
  } catch (error) {
    console.error('Error vibrating:', error);
  }
};

/**
 * Vibration moyenne
 */
export const vibrateMedium = async (): Promise<void> => {
  if (!isNative()) {
    if (navigator.vibrate) {
      navigator.vibrate(50);
    }
    return;
  }

  try {
    await Haptics.impact({ style: ImpactStyle.Medium });
  }
  catch (error) {
    console.error('Error vibrating:', error);
  }
};

/**
 * Vibration forte (pour succès/erreur)
 */
export const vibrateHeavy = async (): Promise<void> => {
  if (!isNative()) {
    if (navigator.vibrate) {
      navigator.vibrate(100);
    }
    return;
  }

  try {
    await Haptics.impact({ style: ImpactStyle.Heavy });
  } catch (error) {
    console.error('Error vibrating:', error);
  }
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
  if (!isNative()) {
    return {
      connected: navigator.onLine,
      connectionType: 'unknown',
    };
  }

  try {
    const status = await Network.getStatus();
    return {
      connected: status.connected,
      connectionType: status.connectionType,
    };
  } catch (error) {
    console.error('Error getting network status:', error);
    return {
      connected: navigator.onLine,
      connectionType: 'unknown',
    };
  }
};

/**
 * BARRE DE STATUT
 */

/**
 * Définir la couleur de la barre de statut
 */
export const setStatusBarColor = async (color: string): Promise<void> => {
  if (!isNative()) return;

  try {
    await StatusBar.setBackgroundColor({ color });
  } catch (error) {
    console.error('Error setting status bar color:', error);
  }
};

/**
 * Définir le style de la barre de statut
 */
export const setStatusBarStyle = async (
  style: 'light' | 'dark'
): Promise<void> => {
  if (!isNative()) return;

  try {
    await StatusBar.setStyle({
      style: style === 'light' ? Style.Light : Style.Dark,
    });
  } catch (error) {
    console.error('Error setting status bar style:', error);
  }
};

/**
 * SPLASH SCREEN
 */

/**
 * Cacher le splash screen
 */
export const hideSplashScreen = async (): Promise<void> => {
  if (!isNative()) return;

  try {
    await SplashScreen.hide();
  } catch (error) {
    console.error('Error hiding splash screen:', error);
  }
};

/**
 * Afficher le splash screen
 */
export const showSplashScreen = async (): Promise<void> => {
  if (!isNative()) return;

  try {
    await SplashScreen.show({
      autoHide: false,
    });
  } catch (error) {
    console.error('Error showing splash screen:', error);
  }
};
