import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.smartpresence.app',
  appName: 'SmartPresence',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    // Pour le développement local, décommenter:
    // url: 'http://localhost:5173',
    // cleartext: true
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: '#2563EB',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      androidSpinnerStyle: 'large',
      iosSpinnerStyle: 'small',
      spinnerColor: '#ffffff',
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      style: 'dark',
      backgroundColor: '#2563EB',
      overlaysWebView: false,
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
    Camera: {
      // Pas de configuration spécifique nécessaire
    },
    Geolocation: {
      // Pas de configuration spécifique nécessaire
    },
    Haptics: {
      // Pas de configuration spécifique nécessaire
    },
    Network: {
      // Pas de configuration spécifique nécessaire
    },
  },
  android: {
    // Configuration spécifique Android
    buildOptions: {
      // keystorePath: 'smartpresence.keystore',
      // keystoreAlias: 'smartpresence',
    },
  },
  ios: {
    // Configuration spécifique iOS
    scheme: 'SmartPresence',
  },
};

export default config;
