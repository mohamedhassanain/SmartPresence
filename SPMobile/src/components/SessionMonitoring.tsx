import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
} from "react-native";
import {
  ArrowLeft,
  Users,
  UserCheck,
  UserX,
  Smartphone,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Play,
  Square,
  UserPlus,
  Loader2,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import { getCurrentPosition } from "../lib/nativeAPIs";
import { type Course } from "../types/types"; // Import Course type

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  isPresent: boolean;
  phoneUsage?: {
    isUsing: boolean;
    duration: number; // en secondes
    startTime?: string;
  };
}

interface SessionMonitoringProps {
  courseId: string;
  courseName: string;
  professorId: string;
  onBack: () => void;
}

export function SessionMonitoring({
  courseId,
  courseName,
  professorId,
  onBack,
}: SessionMonitoringProps) {
  const navigation = useNavigation();
  const [students, setStudents] = useState<Student[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionActive, setSessionActive] = useState(false);
  const [filter, setFilter] = useState<"all" | "present" | "absent">("all");
  const [startTime, setStartTime] = useState<string>("");
  const [endingSession, setEndingSession] = useState(false);
  const [markingAllPresent, setMarkingAllPresent] = useState(false);

  useEffect(() => {
    checkActiveSession();
  }, [courseId]);

  useEffect(() => {
    if (sessionActive && sessionId) {
      fetchStudentsData();
      const interval = setInterval(fetchStudentsData, 3000); // Refresh every 3s
      return () => clearInterval(interval);
    }
  }, [sessionActive, sessionId]);

  // Vérification de cohérence d'état avec correction automatique
  useEffect(() => {
    if (sessionActive && !sessionId) {
      console.warn("⚠️ État incohérent détecté: sessionActive=true mais sessionId=null");
      console.log("🔄 Tentative de récupération de la session depuis le serveur...");
      
      const recoverSession = async () => {
        try {
          const response = await fetch(
            `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/session/active/${courseId}`,
            {
              headers: {
                Authorization: `Bearer ${publicAnonKey}`,
              },
            }
          );

          if (response.ok) {
            const data = await response.json();
            if (data.session && data.session.isActive && data.session.id) {
              console.log(`✅ Session récupérée avec succès: ${data.session.id}`);
              setSessionId(data.session.id);
              setStartTime(data.session.startTime);
              Alert.alert("Succès", "Session récupérée avec succès !");
              return;
            }
          }
          
          console.log("🔧 Aucune session active trouvée - Correction: sessionActive → false");
          setSessionActive(false);
          Alert.alert("Info", "Aucune session active. Veuillez démarrer une session.");
        } catch (error) {
          console.error("❌ Erreur lors de la récupération:", error);
          console.log("🔧 Correction automatique: sessionActive → false");
          setSessionActive(false);
        }
      };
      
      recoverSession();
    }
  }, [sessionActive, sessionId, courseId]);

  const checkActiveSession = async () => {
    try {
      console.log(`🔍 Vérification session active pour cours: ${courseId}`);
      
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/session/active/${courseId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log("📥 Données session reçues:", data);
        
        if (data.session && data.session.isActive && data.session.id) {
          console.log(`✅ Session active trouvée: ${data.session.id}`);
          setSessionId(data.session.id);
          setStartTime(data.session.startTime);
          setSessionActive(true);
        } else {
          console.log("ℹ️ Aucune session active pour ce cours");
          setSessionActive(false);
          setSessionId(null);
          setStartTime("");
        }
      } else {
        console.error(`❌ Erreur HTTP ${response.status} lors de la vérification`);
        setSessionActive(false);
        setSessionId(null);
        setStartTime("");
      }
    } catch (error) {
      console.error("❌ Erreur vérification session:", error);
      setSessionActive(false);
      setSessionId(null);
      setStartTime("");
    } finally {
      setLoading(false);
    }
  };

  const fetchStudentsData = async () => {
    try {
      // 1. Récupérer tous les étudiants du cours
      const courseResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/course/${courseId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (!courseResponse.ok) return;

      const courseData = await courseResponse.json();
      const course: Course = courseData.course; // Cast to Course type

      // 2. Récupérer tous les étudiants du même groupe/niveau/année/filière
      const studentsResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/users/student`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (!studentsResponse.ok) return;

      const studentsData = await studentsResponse.json();
      const allStudents = studentsData.users || [];

      // Filtrer les étudiants du cours
      const courseStudents = allStudents.filter(
        (student: any) =>
          student.yearLevel === course.yearLevel &&
          student.schoolYear === course.schoolYear &&
          student.group === course.group &&
          student.filiere === course.filiere
      );

      // 3. Récupérer les présences de la session
      const attendanceResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/session/students/${sessionId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      const attendanceData = attendanceResponse.ok
        ? await attendanceResponse.json()
        : { present: [] };
      const presentStudentIds = attendanceData.present?.map((s: any) => s.id) || [];

      // 4. Récupérer les détections téléphone
      const phoneResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/phone-usage-detections/${sessionId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      const phoneData = phoneResponse.ok ? await phoneResponse.json() : { detections: [] };
      const phoneDetections = phoneData.detections || [];

      // 5. Construire la liste complète
      const studentsWithStatus: Student[] = courseStudents.map((student: any) => {
        const isPresent = presentStudentIds.includes(student.id);
        const phoneDetection = phoneDetections.find((d: any) => d.studentId === student.id);

        return {
          id: student.id,
          firstName: student.firstName,
          lastName: student.lastName,
          email: student.email,
          isPresent,
          phoneUsage: phoneDetection
            ? {
                isUsing: true,
                duration: phoneDetection.duration || 0,
                startTime: phoneDetection.detectedAt,
              }
            : undefined,
        };
      });

      setStudents(studentsWithStatus);
    } catch (error) {
      console.error("Erreur récupération données étudiants:", error);
    }
  };

  const startSession = async () => {
    try {
      console.log("🚀 Démarrage session - Récupération GPS...");
      
      const position = await getCurrentPosition();
      
      console.log("✅ GPS obtenu:", {
        latitude: position.latitude,
        longitude: position.longitude,
        accuracy: position.accuracy
      });

      const professorResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/users/professor`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      let professorName = "Professeur";
      if (professorResponse.ok) {
        const professors = await professorResponse.json();
        const professor = professors.users?.find((p: any) => p.id === professorId);
        if (professor) {
          professorName = `${professor.firstName} ${professor.lastName}`;
        }
      }

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/session`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            courseId,
            courseName,
            professorId,
            professorName,
            professorLatitude: position.latitude,
            professorLongitude: position.longitude,
            totalStudents: 0,
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log("✅ Session démarrée - Données reçues:", data);
        console.log("📝 Mise à jour de l'état avec sessionId:", data.session.id);
        
        if (!data.session || !data.session.id) {
          console.error("❌ Session créée mais pas d'ID retourné!");
          Alert.alert("Erreur", "Session créée sans ID");
          return;
        }
        
        setSessionId(data.session.id);
        setStartTime(data.session.startTime);
        setTimeout(() => {
          setSessionActive(true);
          console.log("✅ États synchronisés - sessionId:", data.session.id);
          Alert.alert("Succès", `Session démarrée avec succès pour ${courseName} !`);
        }, 0);
      } else {
        const errorData = await response.text();
        console.error("Erreur serveur lors du démarrage de session:", errorData);
        Alert.alert("Erreur", `Impossible de démarrer la session: ${errorData || 'Erreur serveur'}`);
      }
    } catch (error: any) {
      console.error("❌ Erreur démarrage session:", error);
      console.error("📊 Type d'erreur:", typeof error, "Keys:", error ? Object.keys(error) : "null");
      
      if (!error || (typeof error === 'object' && Object.keys(error).length === 0)) {
        console.error("⚠️ Erreur vide détectée - Probablement une erreur de permissions");
        Alert.alert(
          "Erreur GPS",
          "Permissions refusées ou bloquées.\n\n" +
          "Solutions :\n" +
          "1. Rechargez la page et autorisez le GPS quand demandé\n" +
          "2. Vérifiez les paramètres de géolocalisation du navigateur\n" +
          "3. Ouvrez l'application dans un nouvel onglet (pas iframe)\n" +
          "4. Utilisez HTTPS si disponible"
        );
        return;
      }
      
      if (error && typeof error === 'object' && 'code' in error) {
        const geoError = error as GeolocationPositionError;
        console.error("📍 Erreur GPS - Code:", geoError.code, "Message:", geoError.message);
        
        const isPermissionsPolicy = geoError.message && (
          geoError.message.includes("permissions policy") ||
          geoError.message.includes("Permissions-Policy") ||
          geoError.message.includes("Feature-Policy") ||
          geoError.message.includes("disabled in this document")
        );
        
        if (isPermissionsPolicy) {
          Alert.alert(
            "Erreur GPS",
            "La géolocalisation est bloquée par les paramètres de sécurité.\n\n" +
            "Solutions:\n" +
            "1. Rechargez la page et autorisez le GPS\n" +
            "2. Vérifiez les paramètres de votre navigateur\n" +
            "3. Utilisez HTTPS si disponible"
          );
          return;
        }
        
        switch (geoError.code) {
          case 1: // PERMISSION_DENIED
            Alert.alert(
              "Accès GPS refusé",
              "Pour autoriser:\n" +
              "1. Allez dans les paramètres de votre appareil\n" +
              "2. Trouvez l'application SmartPresence\n" +
              "3. Autorisez l'accès à la localisation\n" +
              "4. Redémarrez l'application"
            );
            break;
          case 2: // POSITION_UNAVAILABLE
            Alert.alert("Erreur GPS", "Position GPS indisponible. Vérifiez votre connexion et réessayez.");
            break;
          case 3: // TIMEOUT
            Alert.alert("Erreur GPS", "Délai d'attente GPS dépassé. Vérifiez que le GPS est activé et réessayez.");
            break;
          default:
            Alert.alert("Erreur GPS", "Erreur GPS inconnue. Vérifiez que le GPS est activé.");
        }
      } else if (error instanceof Error) {
        console.error("📡 Erreur réseau ou serveur:", error.message);
        
        if (error.message && (
          error.message.includes("Permission") ||
          error.message.includes("refusée") ||
          error.message.includes("denied")
        )) {
          Alert.alert(
            "Accès GPS refusé",
            "Pour autoriser:\n" +
            "1. Allez dans les paramètres de votre appareil\n" +
            "2. Trouvez l'application SmartPresence\n" +
            "3. Autorisez l'accès à la localisation\n" +
            "4. Redémarrez l'application"
          );
        } else {
          Alert.alert("Erreur", `Erreur: ${error.message}`);
        }
      } else {
        console.error("❓ Erreur inconnue:", JSON.stringify(error));
        Alert.alert("Erreur", "Impossible de démarrer la session. Vérifiez que le GPS est activé.");
      }
    }
  };

  const endSession = async () => {
    console.log(`🔍 État actuel - sessionId: ${sessionId}, sessionActive: ${sessionActive}, courseId: ${courseId}`);
    
    let currentSessionId = sessionId;
    
    if (!currentSessionId) {
      console.log("⚠️ Pas de sessionId local - Vérification serveur...");
      
      try {
        const response = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/session/active/${courseId}`,
          {
            headers: {
              Authorization: `Bearer ${publicAnonKey}`,
            },
          }
        );

        if (response.ok) {
          const data = await response.json();
          if (data.session && data.session.isActive && data.session.id) {
            console.log(`✅ Session trouvée sur le serveur: ${data.session.id}`);
            currentSessionId = data.session.id;
            setSessionId(data.session.id);
            setStartTime(data.session.startTime);
          }
        }
      } catch (error) {
        console.error("❌ Erreur lors de la récupération de session:", error);
      }
      
      if (!currentSessionId) {
        console.error("❌ Aucune session active trouvée sur le serveur");
        setSessionActive(false);
        setSessionId(null);
        Alert.alert("Erreur", "Aucune session active trouvée. Veuillez démarrer une session d'abord.");
        return;
      }
    }

    Alert.alert(
      "Confirmation",
      `Voulez-vous vraiment terminer la session de ${courseName} ?\n\nCette action est irréversible et mettra fin à la surveillance des étudiants.`,
      [
        {
          text: "Annuler",
          style: "cancel",
        },
        {
          text: "Terminer",
          onPress: async () => {
            setEndingSession(true);
            // const toastId = toast.loading("Terminaison de la session en cours..."); // Removed toast

            try {
              const url = `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/session/end/${currentSessionId}`;
              console.log(`📡 Envoi requête PUT vers: ${url}`);

              const response = await fetch(url, {
                method: "PUT",
                headers: {
                  Authorization: `Bearer ${publicAnonKey}`,
                  "Content-Type": "application/json",
                },
              });

              console.log(`📥 Réponse reçue - Status: ${response.status} ${response.statusText}`);

              if (response.ok) {
                const data = await response.json();
                console.log("✅ Session terminée avec succès:", data);
                
                const presentCount = students.filter(s => s.isPresent).length;
                const totalStudents = students.length;
                const attendanceRate = totalStudents > 0 
                  ? Math.round((presentCount / totalStudents) * 100) 
                  : 0;

                console.log(`📊 Statistiques finales: ${presentCount}/${totalStudents} présents (${attendanceRate}%)`);

                Alert.alert(
                  "Succès",
                  `Session terminée avec succès !\n${presentCount}/${totalStudents} étudiants présents (${attendanceRate}%)`
                );

                setSessionActive(false);
                setSessionId(null);
                
                console.log("🔄 Retour au dashboard dans 1.5s...");
                
                setTimeout(() => {
                  onBack();
                }, 1500);
              } else {
                const errorData = await response.text();
                console.error("❌ Erreur serveur:", response.status, errorData);
                Alert.alert("Erreur", `Erreur ${response.status}: ${errorData || 'Impossible de terminer la session'}`);
              }
            } catch (error) {
              console.error("❌ Erreur fin de session:", error);
              Alert.alert("Erreur", "Erreur réseau lors de la terminaison de la session");
            } finally {
              setEndingSession(false);
              console.log("🏁 Fin du processus de terminaison");
            }
          },
          style: "destructive",
        },
      ],
      { cancelable: true }
    );
  };

  const markAllPresent = async () => {
    if (!sessionId) {
      Alert.alert("Erreur", "Aucune session active");
      return;
    }

    const absentStudents = students.filter((s) => !s.isPresent);
    
    if (absentStudents.length === 0) {
      Alert.alert("Info", "Tous les étudiants sont déjà présents !");
      return;
    }

    Alert.alert(
      "Confirmation",
      `Marquer tous les étudiants absents (${absentStudents.length}) comme présents ?\n\nCette action est irréversible et créera des enregistrements de présence manuels.`,
      [
        {
          text: "Annuler",
          style: "cancel",
        },
        {
          text: "Marquer présents",
          onPress: async () => {
            setMarkingAllPresent(true);
            // const toastId = toast.loading(`Marquage de ${absentStudents.length} étudiants en cours...`); // Removed toast

            try {
              let successCount = 0;
              let errorCount = 0;

              for (const student of absentStudents) {
                try {
                  const response = await fetch(
                    `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/attendance`,
                    {
                      method: "POST",
                      headers: {
                        Authorization: `Bearer ${publicAnonKey}`,
                        "Content-Type": "application/json",
                      },
                      body: JSON.stringify({
                        studentId: student.id,
                        courseId,
                        courseName,
                        sessionId,
                        timestamp: new Date().toISOString(),
                        location: {
                          latitude: 0,
                          longitude: 0,
                        },
                        verified: false,
                        manualMark: true,
                        markedBy: professorId,
                      }),
                    }
                  );

                  if (response.ok) {
                    successCount++;
                  } else {
                    errorCount++;
                    console.error(`Erreur marquage ${student.firstName} ${student.lastName}`);
                  }
                } catch (error) {
                  errorCount++;
                  console.error(`Erreur marquage ${student.firstName} ${student.lastName}:`, error);
                }
              }

              await fetchStudentsData();

              if (errorCount === 0) {
                Alert.alert(
                  "Succès",
                  `✅ ${successCount} étudiant(s) marqué(s) présent(s) avec succès !`
                );
              } else {
                Alert.alert(
                  "Avertissement",
                  `${successCount} réussi(s), ${errorCount} erreur(s). Vérifiez la console.`
                );
              }
            } catch (error) {
              console.error("Erreur marquage tous présents:", error);
              Alert.alert("Erreur", "Erreur lors du marquage de présence");
            } finally {
              setMarkingAllPresent(false);
            }
          },
          style: "default",
        },
      ],
      { cancelable: true }
    );
  };

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (minutes === 0) return `${secs}s`;
    return `${minutes}m ${secs}s`;
  };

  const getSessionDuration = () => {
    if (!startTime) return "0 min";
    const start = new Date(startTime);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - start.getTime()) / 60000);

    if (diffMinutes < 60) {
      return `${diffMinutes} min`;
    }
    const hours = Math.floor(diffMinutes / 60);
    const minutes = diffMinutes % 60;
    return `${hours}h ${minutes}min`;
  };

  const filteredStudents = students.filter((student) => {
    if (filter === "present") return student.isPresent;
    if (filter === "absent") return !student.isPresent;
    return true;
  });

  const presentCount = students.filter((s) => s.isPresent).length;
  const absentCount = students.filter((s) => !s.isPresent).length;
  const phoneCount = students.filter((s) => s.phoneUsage?.isUsing).length;

  if (loading) {
    return (
      <View className="flex-1 bg-[#F9FAFB] items-center justify-center">
        <View className="text-center">
          <ActivityIndicator size="large" color="#2563EB" className="mb-4" />
          <Text className="text-[#6B7280]">Chargement...</Text>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-[#F9FAFB]">
      {/* Header */}
      <View className="bg-white border-b p-3 sticky top-0 z-40">
        <View className="flex-row items-center gap-3 max-w-4xl mx-auto">
          <TouchableOpacity
            onPress={onBack}
            className="h-8 w-8 p-0 items-center justify-center"
          >
            <ArrowLeft className="h-5 w-5 text-[#6B7280]" />
          </TouchableOpacity>
          <View className="flex-1 min-w-0">
            <Text className="text-[#1F2937] text-lg font-semibold truncate">
              Surveillance - {courseName}
            </Text>
            {sessionActive && (
              <Text className="text-xs text-[#6B7280]">
                Session active depuis {getSessionDuration()}
                <Text className="ml-2 text-[10px] opacity-50">
                  ({sessionId ? `ID: ${sessionId.substring(0, 15)}...` : "Pas d'ID"})
                </Text>
              </Text>
            )}
            {!sessionActive && sessionId && (
              <Text className="text-xs text-[#F59E0B]">
                ⚠️ Session ID existe mais inactive
              </Text>
            )}
          </View>
        </View>
      </View>

      {/* Contenu */}
      <ScrollView className="flex-1 p-3 pb-20">
        <View className="space-y-3 max-w-4xl mx-auto w-full">
          {!sessionActive ? (
            /* Démarrer Session */
            <View className="p-6 rounded-xl bg-white shadow-sm items-center">
              <View className="max-w-md items-center">
                <Play className="h-16 w-16 text-[#2563EB] mx-auto mb-4" />
                <Text className="text-xl mb-2 text-[#1F2937] font-semibold">
                  Aucune session active
                </Text>
                <Text className="text-[#6B7280] mb-6 text-center">
                  Démarrez une session pour permettre aux étudiants de marquer
                  leur présence et surveiller leur utilisation du téléphone.
                </Text>
                
                <TouchableOpacity
                  onPress={startSession}
                  className="bg-[#2563EB] rounded-lg h-12 flex items-center justify-center px-6 w-full"
                >
                  <Play className="h-5 w-5 mr-2 text-white" />
                  <Text className="text-white text-lg font-medium">Démarrer la Session</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
              {/* Stats */}
              <View className="flex-row flex-wrap justify-between gap-3">
                <View className="p-3 rounded-xl bg-white flex-1 shadow-sm items-center">
                  <Users className="h-4 w-4 text-[#2563EB] mb-1" />
                  <Text className="text-xs text-[#6B7280]">Total</Text>
                  <Text className="text-2xl text-[#1F2937] font-bold">{students.length}</Text>
                </View>

                <View className="p-3 rounded-xl bg-white flex-1 shadow-sm items-center">
                  <UserCheck className="h-4 w-4 text-[#10B981] mb-1" />
                  <Text className="text-xs text-[#6B7280]">Présents</Text>
                  <Text className="text-2xl text-[#10B981] font-bold">{presentCount}</Text>
                </View>

                <View className="p-3 rounded-xl bg-white flex-1 shadow-sm items-center">
                  <UserX className="h-4 w-4 text-[#EF4444] mb-1" />
                  <Text className="text-xs text-[#6B7280]">Absents</Text>
                  <Text className="text-2xl text-[#EF4444] font-bold">{absentCount}</Text>
                </View>

                <View className="p-3 rounded-xl bg-white flex-1 shadow-sm items-center">
                  <Smartphone className="h-4 w-4 text-[#F59E0B] mb-1" />
                  <Text className="text-xs text-[#6B7280]">Téléphone</Text>
                  <Text className="text-2xl text-[#F59E0B] font-bold">{phoneCount}</Text>
                </View>
              </View>

              {/* Actions */}
              <View className="p-3 rounded-xl bg-white shadow-sm">
                <View className="flex-col gap-2">
                  <TouchableOpacity
                    onPress={markAllPresent}
                    className={`bg-[#10B981] rounded-lg h-12 flex-row items-center justify-center px-4 ${absentCount === 0 || markingAllPresent ? "opacity-50" : ""}`}
                    disabled={absentCount === 0 || markingAllPresent}
                  >
                    {markingAllPresent ? (
                      <>
                        <ActivityIndicator size="small" color="#ffffff" className="mr-2" />
                        <Text className="text-white text-base font-medium">Marquage en cours...</Text>
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-4 w-4 mr-2 text-white" />
                        <Text className="text-white text-base font-medium">Marquer Tous Présents ({absentCount})</Text>
                      </>
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      console.log("🔴 BOUTON TERMINER SESSION CLIQUÉ !");
                      console.log(`📊 État: sessionId=${sessionId}, sessionActive=${sessionActive}`);
                      endSession();
                    }}
                    className={`bg-[#EF4444] rounded-lg h-12 flex-row items-center justify-center px-4 ${endingSession ? "opacity-50" : ""}`}
                    disabled={endingSession}
                  >
                    {endingSession ? (
                      <>
                        <ActivityIndicator size="small" color="#ffffff" className="mr-2" />
                        <Text className="text-white text-base font-medium">Terminaison...</Text>
                      </>
                    ) : (
                      <>
                        <Square className="h-4 w-4 mr-2 text-white" />
                        <Text className="text-white text-base font-medium">Terminer la Session</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              {/* Filtres */}
              <View className="flex-row gap-2 overflow-x-auto pb-2">
                <TouchableOpacity
                  onPress={() => setFilter("all")}
                  className={`px-4 py-2 rounded-lg ${filter === "all" ? "bg-[#2563EB]" : "bg-white border border-gray-300"}`}
                >
                  <Text className={`${filter === "all" ? "text-white" : "text-[#1F2937]"} text-sm font-medium`}>Tous ({students.length})</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setFilter("present")}
                  className={`px-4 py-2 rounded-lg ${filter === "present" ? "bg-[#10B981]" : "bg-white border border-gray-300"}`}
                >
                  <Text className={`${filter === "present" ? "text-white" : "text-[#1F2937]"} text-sm font-medium`}>Présents ({presentCount})</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setFilter("absent")}
                  className={`px-4 py-2 rounded-lg ${filter === "absent" ? "bg-[#EF4444]" : "bg-white border border-gray-300"}`}
                >
                  <Text className={`${filter === "absent" ? "text-white" : "text-[#1F2937]"} text-sm font-medium`}>Absents ({absentCount})</Text>
                </TouchableOpacity>
              </View>

              {/* Liste des Étudiants */}
              <View className="p-0 rounded-xl bg-white shadow-sm overflow-hidden">
                <View className="p-3 bg-white border-b border-gray-200">
                  <Text className="text-[#1F2937] text-lg font-semibold">
                    Liste des Étudiants
                  </Text>
                  <Text className="text-xs text-[#6B7280] mt-1">
                    {filteredStudents.length} étudiant(s) affiché(s)
                  </Text>
                </View>

                <ScrollView className="h-[400px]">
                  {filteredStudents.length === 0 ? (
                    <View className="p-8 items-center">
                      <Users className="h-12 w-12 text-[#6B7280] opacity-50 mb-3" />
                      <Text className="text-[#6B7280] text-base">
                        Aucun étudiant dans cette catégorie
                      </Text>
                    </View>
                  ) : (
                    <View className="divide-y divide-gray-100">
                      {filteredStudents
                        .sort((a, b) => a.lastName.localeCompare(b.lastName))
                        .map((student) => (
                          <View
                            key={student.id}
                            className={`p-3 border-b border-gray-100 ${
                              student.phoneUsage?.isUsing
                                ? "bg-[#FEF3C7]"
                                : ""
                            }`}
                          >
                            <View className="flex-row items-start gap-3">
                              {/* Avatar avec Statut */}
                              <View className="relative flex-shrink-0">
                                <View className="h-10 w-10 rounded-full bg-gradient-to-br from-[#2563EB] to-[#1E40AF] flex items-center justify-center">
                                  <Text className="text-white text-base font-semibold">
                                    {student.firstName[0]}
                                    {student.lastName[0]}
                                  </Text>
                                </View>
                                <View
                                  className={`absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-white flex items-center justify-center ${
                                    student.isPresent
                                      ? "bg-[#10B981]"
                                      : "bg-[#EF4444]"
                                  }`}
                                >
                                  {student.isPresent ? (
                                    <CheckCircle2 className="h-3 w-3 text-white" />
                                  ) : (
                                    <XCircle className="h-3 w-3 text-white" />
                                  )}
                                </View>
                              </View>

                              {/* Info Étudiant */}
                              <View className="flex-1 min-w-0">
                                <View className="flex-row items-start justify-between gap-2">
                                  <View className="min-w-0">
                                    <Text className="text-[#1F2937] text-base font-semibold">
                                      {student.lastName}{" "}
                                      {student.firstName}
                                    </Text>
                                    <Text className="text-xs text-[#6B7280] truncate">
                                      {student.email}
                                    </Text>
                                  </View>

                                  {/* Badges */}
                                  <View className="flex-col items-end gap-1 flex-shrink-0">
                                    <Text
                                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                        student.isPresent
                                          ? "bg-[#10B981]/10 text-[#10B981]"
                                          : "bg-[#EF4444]/10 text-[#EF4444]"
                                      }`}
                                    >
                                      {student.isPresent
                                        ? "Présent"
                                        : "Absent"}
                                    </Text>

                                    {student.phoneUsage?.isUsing && (
                                      <Text className="bg-[#F59E0B]/10 text-[#F59E0B] px-2.5 py-0.5 rounded-full text-xs font-semibold flex-row items-center gap-1">
                                        <Smartphone className="h-3 w-3" />
                                        {formatDuration(
                                          student.phoneUsage.duration
                                        )}
                                      </Text>
                                    )}
                                  </View>
                                </View>

                                {/* Alerte Téléphone */}
                                {student.phoneUsage?.isUsing && (
                                  <View className="mt-2 flex-row items-center gap-2 text-xs bg-[#F59E0B]/5 p-2 rounded">
                                    <AlertTriangle className="h-4 w-4 flex-shrink-0 text-[#F59E0B]" />
                                    <Text className="text-[#F59E0B] flex-1">
                                      Utilise son téléphone depuis{" "}
                                      {formatDuration(
                                        student.phoneUsage.duration
                                      )}
                                    </Text>
                                  </View>
                                )}
                              </View>
                            </View>
                          </View>
                        ))}
                    </View>
                  )}
                </ScrollView>
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
