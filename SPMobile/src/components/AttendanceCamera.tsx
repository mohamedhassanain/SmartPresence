import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, Alert } from "react-native";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Loader2,
  MapPin,
  AlertTriangle,
  XCircle,
  Eye,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";

// Placeholder imports for lib functions and types
import { type User, type AttendanceRecord } from "../types/types";
import { notifyAttendanceRecorded } from "../lib/notifications"; // Placeholder
import { getProfessorSecuritySettings } from "../lib/securitySettings"; // Placeholder
import { validateAttendanceComplete } from "../lib/attendanceValidation"; // Placeholder
import { getDeviceInfo } from "../lib/deviceDetection"; // Placeholder
import { projectId, publicAnonKey } from "../utils/supabase/info"; // Placeholder
import { getCurrentPosition, vibrateMedium } from "../lib/nativeAPIs"; // Placeholder

interface AttendanceCameraProps {
  courseName?: string;
  studentId?: string;
  courseId?: string;
  professorId?: string;
}

type SecurityCheckStatus = "pending" | "success" | "failed";

interface SecurityChecks {
  location: SecurityCheckStatus;
  time: SecurityCheckStatus;
  liveness: SecurityCheckStatus;
}

export function AttendanceCamera({
  courseName,
  studentId,
  courseId,
  professorId,
}: Readonly<AttendanceCameraProps>) {
  const navigation = useNavigation();
  const MAX_DISTANCE_METERS = 20;

  const [currentStep, setCurrentStep] = useState<
    | "security-checks"
    | "liveness"
    | "face-detection"
    | "success"
    | "failed"
  >("security-checks");
  const [securityChecks, setSecurityChecks] = useState<SecurityChecks>({
    location: "pending",
    time: "pending",
    liveness: "pending",
  });
  const [blinkCount, setBlinkCount] = useState(0);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isRecorded, setIsRecorded] = useState(false);
  const [sessionTime, setSessionTime] = useState(0);
  const [failureReason, setFailureReason] = useState<string>("");
  const [distanceFromClass, setDistanceFromClass] = useState<number | null>(
    null
  );
  const [maxAllowedDistance, setMaxAllowedDistance] = useState<number>(MAX_DISTANCE_METERS);
  const [securitySettings, setSecuritySettings] = useState({
    faceRecognitionEnabled: true,
    locationEnabled: true,
  });
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [professorLocation, setProfessorLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  // Placeholder for calculateDistance
  const calculateDistance = (
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number
  ): number => {
    // Simplified for placeholder
    return 10; // Assume 10 meters for now
  };

  // Placeholder for handleFaceDetectionComplete
  const handleFaceDetectionComplete = async (photoDataUrl?: string) => {
    setIsDetecting(false);
    setIsRecorded(true);

    // Simulate validation
    const validation = {
      isValid: true,
      errorMessage: "",
      gpsValid: true,
      facialRecognitionValid: true,
      distanceMeters: 10,
    };

    if (!validation.isValid) {
      setCurrentStep("failed");
      setFailureReason(
        validation.errorMessage || "Validation de présence échouée"
      );
      return;
    }

    setCurrentStep("success");
    // await recordAttendance(studentPosition.latitude, studentPosition.longitude, photoDataUrl);
  };

  // Placeholder for startCamera
  const startCamera = async () => {
    console.log("📷 Simulating camera start...");
    // In a real RN app, you'd use react-native-camera here
    setTimeout(() => {
      console.log("✅ Camera simulated successfully");
      // Simulate blink detection
      setSecurityChecks((prev) => ({ ...prev, liveness: "success" }));
      setBlinkCount(3);
      setTimeout(() => {
        setCurrentStep("face-detection");
        setIsDetecting(true);
      }, 500);
    }, 2000);
  };

  // Load security settings and session (simulated)
  useEffect(() => {
    const loadSettingsAndSession = async () => {
      if (!professorId || !courseId) {
        setFailureReason("Missing professorId or courseId.");
        setCurrentStep("failed");
        setSettingsLoaded(true);
        return;
      }

      // Simulate fetching settings
      const settings = await getProfessorSecuritySettings(professorId);
      setSecuritySettings(settings);

      // Simulate fetching active session
      // In a real app, this would call your backend
      const simulatedSession = {
        hasActiveSession: true,
        session: {
          id: "session-123",
          professorLatitude: 34.020882, // Example lat
          professorLongitude: -6.84165, // Example lng
        },
      };

      if (simulatedSession.hasActiveSession && simulatedSession.session) {
        setActiveSessionId(simulatedSession.session.id);
        setProfessorLocation({
          lat: simulatedSession.session.professorLatitude,
          lng: simulatedSession.session.professorLongitude,
        });
      } else {
        setFailureReason("No active session found for this course.");
        setCurrentStep("failed");
      }
      setSettingsLoaded(true);
    };
    loadSettingsAndSession();
  }, [professorId, courseId]);

  // Security checks on mount (simulated)
  useEffect(() => {
    if (!settingsLoaded || currentStep !== "security-checks") return;

    const performChecks = async () => {
      if (securitySettings.locationEnabled) {
        if (!professorLocation || !activeSessionId) {
          setSecurityChecks((prev) => ({ ...prev, location: "failed" }));
          setFailureReason(
            "Session non disponible pour marquer la présence. Le professeur doit démarrer une nouvelle session avec GPS activé."
          );
          setCurrentStep("failed");
          return;
        }

        try {
          const studentPosition = await getCurrentPosition(); // Placeholder
          const distance = calculateDistance(
            studentPosition.latitude,
            studentPosition.longitude,
            professorLocation.lat,
            professorLocation.lng
          );
          setDistanceFromClass(Math.round(distance));

          const isNearProfessor = distance <= MAX_DISTANCE_METERS;
          setSecurityChecks((prev) => ({
            ...prev,
            location: isNearProfessor ? "success" : "failed",
          }));

          if (!isNearProfessor) {
            setFailureReason(
              `Vous êtes trop loin du professeur (${Math.round(distance)} mètres). Vous devez être à moins de ${MAX_DISTANCE_METERS} mètres.`
            );
            setCurrentStep("failed");
            return;
          }

          setSecurityChecks((prev) => ({ ...prev, time: "success" })); // Time is always success if session is active

          if (securitySettings.faceRecognitionEnabled) {
            setCurrentStep("liveness");
          } else {
            handleFaceDetectionComplete();
          }
        } catch (error: any) {
          setSecurityChecks((prev) => ({ ...prev, location: "failed" }));
          setFailureReason(
            error.message || "Impossible d'accéder à votre position."
          );
          setCurrentStep("failed");
        }
      } else {
        // Location disabled
        setSecurityChecks((prev) => ({ ...prev, location: "success" }));
        setSecurityChecks((prev) => ({ ...prev, time: "success" }));
        if (securitySettings.faceRecognitionEnabled) {
          setCurrentStep("liveness");
        } else {
          handleFaceDetectionComplete();
        }
      }
    };
    performChecks();
  }, [currentStep, settingsLoaded, professorLocation, activeSessionId, securitySettings]);

  // Liveness detection (simulated)
  useEffect(() => {
    if (currentStep === "liveness" && securitySettings.faceRecognitionEnabled) {
      startCamera();
    }
  }, [currentStep, securitySettings.faceRecognitionEnabled]);

  // Face detection (simulated)
  useEffect(() => {
    if (currentStep === "face-detection" && isDetecting && !isRecorded) {
      setTimeout(() => {
        handleFaceDetectionComplete("simulated-photo-data-url");
      }, 3000);
    }
  }, [currentStep, isDetecting, isRecorded]);

  // Session timer
  useEffect(() => {
    const interval = setInterval(() => {
      setSessionTime((t) => t + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <View className="flex-1 bg-[#F9FAFB]">
      {/* Header */}
      <View className="bg-white border-b border-gray-200 p-3 sticky top-0 z-40">
        <View className="flex-row items-center justify-between max-w-2xl mx-auto">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="flex-row items-center p-2"
          >
            <ArrowLeft className="h-5 w-5 mr-2 text-[#6B7280]" />
            <Text className="text-[#6B7280] text-base">Retour</Text>
          </TouchableOpacity>
          <View className="flex-row items-center gap-2">
            <View className="w-2 h-2 rounded-full bg-[#EF4444] animate-pulse" />
            <Text className="text-[#6B7280] text-xs">
              En cours
            </Text>
          </View>
        </View>
      </View>

      {/* Content */}
      <View className="flex-1 items-center justify-center p-3 pb-6">
        <View className="w-full max-w-md space-y-3">
          {/* Course Info */}
          <View className="p-3 rounded-xl bg-white shadow-sm items-center">
            <Text className="text-[#1F2937] text-sm font-semibold">{courseName}</Text>
            <Text className="text-[#6B7280] text-xs mt-1">
              {new Date().toLocaleDateString("fr-FR", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </Text>
          </View>

          {/* Security Checks */}
          {currentStep === "security-checks" && (
            <View className="p-3 rounded-xl bg-white shadow-sm">
              <Text className="text-[#1F2937] mb-3 text-sm font-semibold">
                Vérifications de sécurité
              </Text>
              <View className="space-y-2">
                <View className="flex-row items-center justify-between p-2 bg-[#F9FAFB] rounded-lg">
                  <View className="flex-row items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#6B7280]" />
                    <Text className="text-[#1F2937] text-xs">
                      Géolocalisation
                    </Text>
                  </View>
                  {securityChecks.location === "pending" && (
                    <Loader2 className="h-4 w-4 text-[#2563EB] animate-spin" />
                  )}
                  {securityChecks.location === "success" && (
                    <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                  )}
                  {securityChecks.location === "failed" && (
                    <XCircle className="h-4 w-4 text-[#EF4444]" />
                  )}
                </View>

                <View className="flex-row items-center justify-between p-2 bg-[#F9FAFB] rounded-lg">
                  <View className="flex-row items-center gap-2">
                    <Camera className="h-4 w-4 text-[#6B7280]" />
                    <Text className="text-[#1F2937] text-xs">
                      Horaire de cours
                    </Text>
                  </View>
                  {securityChecks.time === "pending" && (
                    <Loader2 className="h-4 w-4 text-[#2563EB] animate-spin" />
                  )}
                  {securityChecks.time === "success" && (
                    <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                  )}
                  {securityChecks.time === "failed" && (
                    <XCircle className="h-4 w-4 text-[#EF4444]" />
                  )}
                </View>
              </View>

              <View className="mt-3 bg-[#60A5FA]/10 border-[#60A5FA]/30 p-3 rounded-md flex-row items-center">
                <AlertTriangle className="h-4 w-4 text-[#2563EB] mr-2" />
                <Text className="text-[#1E40AF] text-xs flex-1">
                  Vérification de votre position GPS...
                  {distanceFromClass !== null && (
                    <Text className="block mt-1">
                      {"\n"}Distance:{" "}
                      <Text
                        className={
                          distanceFromClass !== null && distanceFromClass <= maxAllowedDistance
                            ? "text-[#10B981]"
                            : "text-[#EF4444]"
                        }
                      >
                        {distanceFromClass}m
                      </Text>{" "}
                      (max: {maxAllowedDistance}m)
                    </Text>
                  )}
                </Text>
              </View>
            </View>
          )}

          {/* Liveness Detection (Simulated) */}
          {currentStep === "liveness" && (
            <>
              <View className="p-0 rounded-xl overflow-hidden aspect-[3/4] bg-gray-800 relative">
                {/* Placeholder for Camera View */}
                <View className="absolute inset-0 w-full h-full bg-gray-700 items-center justify-center">
                  <Text className="text-white text-lg">Camera Preview (Simulated)</Text>
                </View>

                {/* Overlay guide visage */}
                <View className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <View className="relative">
                    <View className="w-48 h-64 border-4 border-[#F59E0B] rounded-3xl animate-pulse" />
                  </View>
                </View>

                {/* Compteur clignements */}
                <View className="absolute top-3 left-3 right-3">
                  <View className="bg-black/50 rounded-lg p-2">
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-2">
                        <Eye className="h-4 w-4 text-white" />
                        <Text className="text-white text-xs">
                          Détection de vivacité
                        </Text>
                      </View>
                      <Text className="text-white text-xs">{formatTime(sessionTime)}</Text>
                    </View>
                  </View>
                </View>

                {/* Instructions */}
                <View className="absolute bottom-3 left-3 right-3">
                  <View className="bg-[#F59E0B] rounded-lg p-3 items-center">
                    <Text className="text-white text-sm">
                      Clignez des yeux 3 fois
                    </Text>
                    <View className="flex-row items-center justify-center gap-2 mt-2">
                      {[0, 1, 2].map((i) => (
                        <View
                          key={i}
                          className={`w-2 h-2 rounded-full ${
                            i < blinkCount ? "bg-white" : "bg-white/30"
                          }`}
                        />
                      ))}
                    </View>
                  </View>
                </View>
              </View>

              <View className="bg-[#F59E0B]/10 border-[#F59E0B]/30 p-3 rounded-md flex-row items-center">
                <AlertTriangle className="h-4 w-4 text-[#F59E0B] mr-2" />
                <Text className="text-[#92400E] text-xs flex-1">
                  Cette étape empêche l'utilisation de photos ou vidéos pour
                  frauder
                </Text>
              </View>
            </>
          )}

          {/* Face Detection (Simulated) */}
          {currentStep === "face-detection" && (
            <>
              <View className="p-0 rounded-xl overflow-hidden aspect-[3/4] bg-gray-800 relative">
                {/* Placeholder for Camera View */}
                <View className="absolute inset-0 w-full h-full bg-gray-700 items-center justify-center">
                  <Text className="text-white text-lg">Camera Preview (Simulated)</Text>
                </View>

                {/* Overlay détection */}
                {isDetecting && !isRecorded && (
                  <View className="absolute inset-0 flex items-center justify-center bg-black/30">
                    <View className="relative">
                      <View className="w-48 h-64 border-4 border-[#2563EB] rounded-3xl animate-pulse" />
                      <View className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                        <Loader2 className="h-10 w-10 text-[#2563EB] animate-spin" />
                      </View>
                    </View>
                  </View>
                )}

                {/* Header */}
                <View className="absolute top-3 left-3 right-3">
                  <View className="bg-black/50 rounded-lg p-2">
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-2">
                        <Camera className="h-4 w-4 text-white" />
                        <Text className="text-white text-xs">
                          Reconnaissance faciale
                        </Text>
                      </View>
                      <Text className="text-white text-xs">{formatTime(sessionTime)}</Text>
                    </View>
                  </View>
                </View>
              </View>

              <View className="p-3 rounded-xl bg-[#60A5FA]/10 border-[#60A5FA]/30">
                <Text className="text-[#1E40AF] text-xs text-center">
                  Placez votre visage dans le cadre pour l'enregistrement
                  automatique
                </Text>
              </View>
            </>
          )}

          {/* Success */}
          {currentStep === "success" && (
            <View className="space-y-3">
              <View className="flex-col items-center py-6">
                <View className="bg-[#10B981]/10 rounded-full p-4 mb-4">
                  <CheckCircle2 className="h-12 w-12 text-[#10B981]" />
                </View>
                <Text className="text-xl text-[#1F2937] mb-2 font-semibold">
                  Présence validée !
                </Text>
                <Text className="text-[#6B7280] text-sm text-center">
                  Votre présence a été enregistrée avec succès
                </Text>
                {distanceFromClass !== null && (
                  <View className="mt-4 items-center">
                    <Text className="text-xs text-[#6B7280]">
                      Distance du professeur :{" "}
                      <Text className="text-[#10B981]">
                        {distanceFromClass}m
                      </Text>
                    </Text>
                  </View>
                )}
              </View>

              <TouchableOpacity
                onPress={() => navigation.goBack()}
                className="w-full h-12 bg-[#2563EB] rounded-lg flex items-center justify-center"
              >
                <Text className="text-white text-sm font-medium">Retour au tableau de bord</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Failed */}
          {currentStep === "failed" && (
            <View className="space-y-3">
              <View className="flex-col items-center py-6">
                <View className="bg-[#EF4444]/10 rounded-full p-4 mb-4">
                  <XCircle className="h-12 w-12 text-[#EF4444]" />
                </View>
                <Text className="text-xl text-[#1F2937] mb-2 font-semibold">
                  Échec de validation
                </Text>
                <Text className="text-[#6B7280] text-sm text-center px-4">
                  {failureReason}
                </Text>
                
                {/* Aide supplémentaire si pas de session active */}
                {!professorLocation && (
                  <View className="mt-4 bg-[#F59E0B]/10 border-[#F59E0B]/30 p-3 rounded-md">
                    <AlertTriangle className="h-4 w-4 text-[#F59E0B] mr-2" />
                    <Text className="text-[#92400E] text-xs">
                      <Text className="font-semibold mb-2">💡 Que faire ?</Text>
                      {"\n"}• Contactez votre professeur
                      {"\n"}• Demandez-lui de démarrer une session depuis "Gestion des Sessions"
                      {"\n"}• Réessayez une fois la session démarrée
                    </Text>
                  </View>
                )}
              </View>

              <TouchableOpacity
                onPress={() => navigation.goBack()}
                className="w-full h-12 bg-[#EF4444] rounded-lg flex items-center justify-center"
              >
                <Text className="text-white text-sm font-medium">Retour</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
