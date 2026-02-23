import { useState, useEffect } from "react";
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
} from "lucide-react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { ScrollArea } from "./ui/scroll-area";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import { toast } from "sonner";
import { getCurrentPosition, watchPosition, clearWatch } from "../lib/nativeAPIs"; // Ajout de watchPosition et clearWatch
import { isLocationRequired } from "../lib/securitySettings";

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
  initialSessionId?: string; // Nouvelle prop pour l'ID de session initial
  onBack: () => void;
  onEndSession: (courseId: string) => Promise<void>; // Nouvelle prop pour terminer une session
}

export function SessionMonitoring({
  courseId,
  courseName,
  professorId,
  initialSessionId, // Utiliser la nouvelle prop
  onBack,
  onEndSession, // Déstructurer la prop onEndSession
}: SessionMonitoringProps) {
  const [students, setStudents] = useState<Student[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(initialSessionId || null); // Initialiser avec la prop
  const [loading, setLoading] = useState(true);
  const [sessionActive, setSessionActive] = useState(false);
  const [filter, setFilter] = useState<"all" | "present" | "absent">("all");
  const [startTime, setStartTime] = useState<string>("");
  const [endingSession, setEndingSession] = useState(false);
  const [markingAllPresent, setMarkingAllPresent] = useState(false);
  const [professorWatchId, setProfessorWatchId] = useState<string | null>(null); // Nouvel état pour l'ID du watcher GPS

  useEffect(() => {
    if (initialSessionId) {
      setSessionId(initialSessionId);
      setSessionActive(true);
      setLoading(false);
      // Si initialSessionId est fourni, on peut directement tenter de récupérer les données des étudiants
      // et le startTime sera récupéré par fetchStudentsData ou checkActiveSession si nécessaire.
    } else {
      // Seulement appeler checkActiveSession si aucun initialSessionId n'est fourni
      checkActiveSession();
    }
  }, [courseId, initialSessionId]);

  useEffect(() => {
    if (sessionActive && sessionId) {
      fetchStudentsData();
      const interval = setInterval(fetchStudentsData, 3000); // Refresh every 3s
      return () => clearInterval(interval);
    }
  }, [sessionActive, sessionId]);

  // Supprimer le useEffect de vérification de cohérence d'état, car il dépend d'une API backend défectueuse.
  // La logique de récupération de session sera gérée par checkActiveSession si initialSessionId n'est pas fourni.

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
      
      // Essayer de récupérer la session depuis le serveur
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
        if (data.session && data.session.isActive) {
          let retrievedSessionId = data.session.id;
          if (!retrievedSessionId) {
            console.warn("⚠️ L'ID de session est manquant dans la réponse de l'API /session/active/. Utilisation de courseId comme ID de secours.");
            toast.error("Avertissement: L'ID de session est manquant dans la réponse de l'API. La surveillance pourrait être instable.");
            retrievedSessionId = data.session.courseId; // Utilisation de courseId comme ID de secours
          }
          if (retrievedSessionId) {
            console.log(`✅ Session récupérée avec succès: ${retrievedSessionId}`);
            setSessionId(retrievedSessionId);
            setStartTime(data.session.startTime);
            toast.success("Session récupérée avec succès !");
            return;
          }
        }
          }
          
          // Si pas de session active trouvée, corriger l'état
          console.log("🔧 Aucune session active trouvée - Correction: sessionActive → false");
          setSessionActive(false);
          toast.info("Aucune session active. Veuillez démarrer une session.");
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
        console.log("📥 Données session reçues (raw):", JSON.stringify(data, null, 2)); // Added detailed logging
        
        if (data.session && data.session.isActive) {
          let retrievedSessionId = data.session.id;
          if (!retrievedSessionId) {
            console.warn("⚠️ L'ID de session est manquant dans la réponse de l'API /session/active/. Utilisation de courseId comme ID de secours.");
            toast.error("Avertissement: L'ID de session est manquant dans la réponse de l'API. La surveillance pourrait être instable.");
            retrievedSessionId = data.session.courseId; // Utilisation de courseId comme ID de secours
          }
          if (retrievedSessionId) {
            console.log(`✅ Session active trouvée: ${retrievedSessionId}, isActive: ${data.session.isActive}`);
            setSessionId(retrievedSessionId);
            setStartTime(data.session.startTime);
            setSessionActive(true);
          } else {
            console.log("ℹ️ Aucune session active trouvée ou ID manquant. Réinitialisation de l'état.");
            setSessionActive(false);
            setSessionId(null);
            setStartTime("");
            // Pas de toast d'erreur ici, car c'est un comportement normal si aucune session n'est active.
          }
        }
      } else {
        console.error(`❌ Erreur HTTP ${response.status} lors de la vérification`);
        // En cas d'erreur, assurer un état cohérent
        setSessionActive(false);
        setSessionId(null);
        setStartTime("");
      }
    } catch (error) {
      console.error("❌ Erreur vérification session:", error);
      // En cas d'erreur, réinitialiser complètement
      setSessionActive(false);
      setSessionId(null);
      setStartTime("");
    } finally {
      // Ne pas définir setLoading(false) ici si initialSessionId est fourni,
      // car il est déjà défini dans le premier useEffect.
      if (!initialSessionId) {
        setLoading(false);
      }
    }
  };

  const fetchStudentsData = async () => {
    try {
      // 1. Récupérer tous les cours du professeur pour trouver le cours actuel
      const professorCoursesResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/courses/professor/${professorId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (!professorCoursesResponse.ok) {
        console.error("Failed to fetch professor's courses.");
        return;
      }

      const professorCoursesData = await professorCoursesResponse.json();
      const course = professorCoursesData.courses?.find((c: any) => c.id === courseId);

      if (!course) {
        console.error(`Course with ID ${courseId} not found for professor ${professorId}.`);
        return;
      }

      // 2. Récupérer tous les étudiants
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
    console.log("🚀 Début de la fonction startSession.");
    try {
      let professorLatitude: number | null = null;
      let professorLongitude: number | null = null;

      const locationRequired = await isLocationRequired(professorId);

      if (locationRequired) {
        console.log("🚀 Démarrage session - Géolocalisation requise. Récupération GPS...");
        const gpsToastId = toast.loading("⏳ Récupération de votre position GPS...");
        try {
          console.log("DEBUG - Appel de getCurrentPosition...");
          const position = await getCurrentPosition();
          console.log("DEBUG - getCurrentPosition résolue.");
          if (typeof position.latitude !== 'number' || typeof position.longitude !== 'number' || isNaN(position.latitude) || isNaN(position.longitude)) {
            throw new Error("Coordonnées GPS invalides ou manquantes. Veuillez autoriser la géolocalisation et vous assurer d'avoir une position valide.");
          }
          professorLatitude = position.latitude;
          professorLongitude = position.longitude;
          const professorAccuracy: number = position.accuracy!; // Récupérer la précision et s'assurer que c'est un nombre non nul

          console.log("✅ GPS obtenu:", {
            latitude: professorLatitude,
            longitude: professorLongitude,
            accuracy: professorAccuracy
          });

          // Vérifier la précision GPS du professeur
          const MAX_PROFESSOR_GPS_ACCURACY = 50; // Par exemple, 50 mètres
          if (professorAccuracy > MAX_PROFESSOR_GPS_ACCURACY) {
            toast.error(`❌ Précision GPS insuffisante (${Math.round(professorAccuracy)}m). La précision doit être inférieure à ${MAX_PROFESSOR_GPS_ACCURACY}m pour démarrer la session avec géolocalisation.`, { id: gpsToastId, duration: 10000 });
            console.log("🛑 Démarrage session annulé suite à une précision GPS insuffisante.");
            return;
          }

          toast.success("✅ Position GPS du professeur obtenue avec succès !", { id: gpsToastId });
        } catch (gpsError: any) {
          toast.error("❌ Échec de la récupération GPS.", { id: gpsToastId });
          console.error("❌ Erreur GPS lors du démarrage de session:", gpsError);
          if (gpsError && typeof gpsError === 'object' && 'code' in gpsError) {
            const geoError = gpsError as GeolocationPositionError;
            const isPermissionsPolicy = geoError.message && (
              geoError.message.includes("permissions policy") ||
              geoError.message.includes("Permissions-Policy") ||
              geoError.message.includes("Feature-Policy") ||
              geoError.message.includes("disabled in this document")
            );
            if (isPermissionsPolicy) {
              toast.error(
                "❌ La géolocalisation est bloquée par les paramètres de sécurité de votre navigateur.\n\n" +
                "Solutions:\n" +
                "1. Rechargez la page et autorisez le GPS lorsque demandé.\n" +
                "2. Vérifiez les paramètres de localisation de votre navigateur (cliquez sur l'icône 🔒 ou ℹ️ dans la barre d'adresse).\n" +
                "3. Assurez-vous d'utiliser HTTPS si possible.",
                { duration: 10000 }
              );
            } else {
              switch (geoError.code) {
                case 1: // PERMISSION_DENIED
                  toast.error(
                    "❌ Accès GPS refusé par l'utilisateur.\n\n" +
                    "Pour autoriser sur PC:\n" +
                    "1. Cliquez sur l'icône 🔒 ou ℹ️ dans la barre d'adresse.\n" +
                    "2. Autorisez la géolocalisation pour ce site.\n" +
                    "3. Rechargez la page et réessayez de démarrer la session.",
                    { duration: 12000 }
                  );
                  break;
                case 2: // POSITION_UNAVAILABLE
                  toast.error("❌ Position GPS indisponible. Vérifiez que le GPS est activé sur votre appareil et que votre connexion est stable.");
                  break;
                case 3: // TIMEOUT
                  toast.error("❌ Délai d'attente GPS dépassé. Vérifiez que le GPS est activé et réessayez dans un endroit avec une meilleure réception.");
                  break;
                default:
                  toast.error("❌ Erreur GPS inconnue. Assurez-vous que le GPS est activé et que les permissions sont accordées.");
              }
            }
          } else if (gpsError instanceof Error) {
            toast.error(`Erreur de géolocalisation: ${gpsError.message}`);
          } else {
            toast.error("Impossible de démarrer la session. Vérifiez que le GPS est activé et autorisé.");
          }
          console.log("🛑 Démarrage session annulé suite à une erreur GPS.");
          // Ne pas continuer si la géolocalisation est requise et a échoué
          return;
        }
        
        // Nouvelle vérification: si la géolocalisation est requise mais que les coordonnées sont (0,0)
        if (locationRequired && (professorLatitude === 0 && professorLongitude === 0)) {
          toast.error("Impossible de démarrer la session: la géolocalisation est requise mais votre position n'a pas pu être obtenue (coordonnées 0,0). Veuillez vérifier les permissions GPS de votre navigateur/appareil et utiliser HTTPS.");
          console.log("🛑 Démarrage session annulé car la géolocalisation est requise mais la position du professeur est (0,0).");
          return;
        }
      } else if (locationRequired && (professorLatitude === null || professorLongitude === null)) {
        // Si la géolocalisation est requise mais que professorLatitude/Longitude sont toujours null,
        // cela signifie un échec silencieux ou une logique manquante.
        // Dans ce cas, nous devrions également empêcher le démarrage de la session.
        toast.error("Impossible de démarrer la session: la géolocalisation est requise mais votre position n'a pas pu être obtenue. Veuillez vérifier les permissions GPS de votre navigateur/appareil.");
        console.log("🛑 Démarrage session annulé car la géolocalisation est requise mais la position du professeur est manquante.");
        console.log(`DEBUG - professorLatitude=${professorLatitude}, professorLongitude=${professorLongitude}, locationRequired=${locationRequired} avant l'annulation.`);
        return;
      }
      console.log(`DEBUG - Avant envoi payload: professorLatitude=${professorLatitude}, professorLongitude=${professorLongitude}, locationRequired=${locationRequired}`);
      // Si la géolocalisation n'est pas requise, professorLatitude et professorLongitude resteront null, ce qui est le comportement attendu.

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

      const sessionPayload = {
        courseId,
        courseName,
        professorId,
        professorName,
        professorLatitude: professorLatitude ?? 0, // Envoyer 0 si null
        professorLongitude: professorLongitude ?? 0, // Envoyer 0 si null
        isLocationRequiredByProfessor: locationRequired,
        totalStudents: 0,
      };

      console.log("📡 Envoi du payload de session:", JSON.stringify(sessionPayload, null, 2)); // Log de débogage
      console.log(`DEBUG GPS Payload - Latitude: ${professorLatitude}, Longitude: ${professorLongitude}, Location Required: ${locationRequired}`);
      console.log(`DEBUG - Type de professorLatitude: ${typeof professorLatitude}, Type de professorLongitude: ${typeof professorLongitude}`);


      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/session`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(sessionPayload),
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log("✅ Session démarrée - Données reçues:", data);
        console.log("📝 Mise à jour de l'état avec sessionId:", data.session.id);
        
        // Vérifier que nous avons bien un ID de session
        if (!data.session || !data.session.id) {
          console.error("❌ Session créée mais pas d'ID retourné!");
          toast.error("Erreur: Session créée sans ID");
          return;
        }
        
        // Mise à jour atomique dans le bon ordre: sessionId AVANT sessionActive
        setSessionId(data.session.id);
        setStartTime(data.session.startTime);
        // Attendre un tick pour s'assurer que sessionId est mis à jour
        setTimeout(async () => { // Rendre la fonction asynchrone pour pouvoir utiliser await
          setSessionActive(true);
          console.log("✅ États synchronisés - sessionId:", data.session.id);
          toast.success(`Session démarrée avec succès pour ${courseName} !`);

          // Démarrer la surveillance de la position du professeur si la géolocalisation est requise
          if (locationRequired) {
            console.log("📍 Démarrage de la surveillance GPS du professeur...");
            try {
              const watchId = await watchPosition(async (position) => {
                console.log("🔄 Position professeur mise à jour:", position);
                try {
                  await fetch(
                    `https://${projectId}.supabase.co/functions/v1/update-professor-location`,
                    {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${publicAnonKey}`,
                      },
                      body: JSON.stringify({
                        session_id: data.session.id,
                        latitude: position.latitude,
                        longitude: position.longitude,
                      }),
                    }
                  );
                  console.log("✅ Position professeur envoyée au backend.");
                } catch (apiError) {
                  console.error("❌ Erreur lors de l'envoi de la position du professeur au backend:", apiError);
                  toast.error("Erreur lors de la mise à jour de la position du professeur.");
                }
              }, (error) => {
                console.error("❌ Erreur surveillance GPS professeur:", error);
                toast.error("Erreur lors de la surveillance GPS du professeur.");
              });
              setProfessorWatchId(watchId);
              console.log("✅ Surveillance GPS professeur démarrée avec ID:", watchId);
            } catch (watchError) {
              console.error("❌ Impossible de démarrer la surveillance GPS du professeur:", watchError);
              toast.error("Impossible de démarrer la surveillance GPS du professeur.");
            }
          }
        }, 0);
      } else {
        const errorData = await response.text();
        console.error("Erreur serveur lors du démarrage de session:", errorData);
        toast.error(`Impossible de démarrer la session: ${errorData || 'Erreur serveur'}`);
      }
    } catch (error: any) {
      console.error("❌ Erreur démarrage session:", error);
      console.error("📊 Type d'erreur:", typeof error, "Keys:", error ? Object.keys(error) : "null");
      
      // Vérifier si l'erreur est vide ou mal formée
      if (!error || (typeof error === 'object' && Object.keys(error).length === 0)) {
        console.error("⚠️ Erreur vide détectée - Probablement une erreur de permissions");
        toast.error(
          "❌ Erreur GPS : Permissions refusées ou bloquées.\n\n" +
          "Solutions :\n" +
          "1. Rechargez la page et autorisez le GPS quand demandé\n" +
          "2. Vérifiez les paramètres de géolocalisation du navigateur\n" +
          "3. Ouvrez l'application dans un nouvel onglet (pas iframe)\n" +
          "4. Utilisez HTTPS si disponible",
          { duration: 10000 }
        );
        return;
      }
      
      // Erreur de géolocalisation spécifique
      if (error && typeof error === 'object' && 'code' in error) {
        const geoError = error as GeolocationPositionError;
        console.error("📍 Erreur GPS - Code:", geoError.code, "Message:", geoError.message);
        
        // Vérifier si c'est une erreur de permissions policy
        const isPermissionsPolicy = geoError.message && (
          geoError.message.includes("permissions policy") ||
          geoError.message.includes("Permissions-Policy") ||
          geoError.message.includes("Feature-Policy") ||
          geoError.message.includes("disabled in this document")
        );
        
        if (isPermissionsPolicy) {
          toast.error(
            "❌ La géolocalisation est bloquée par les paramètres de sécurité.\n\n" +
            "Solutions:\n" +
            "1. Rechargez la page et autorisez le GPS\n" +
            "2. Vérifiez les paramètres de votre navigateur\n" +
            "3. Utilisez HTTPS si disponible",
            { duration: 10000 }
          );
          return;
        }
        
        switch (geoError.code) {
          case 1: // PERMISSION_DENIED
            toast.error(
              "❌ Accès GPS refusé.\n\n" +
              "Pour autoriser:\n" +
              "1. Cliquez sur l'icône 🔒 ou ℹ️ dans la barre d'adresse\n" +
              "2. Autorisez la géolocalisation\n" +
              "3. Rechargez la page",
              { duration: 8000 }
            );
            break;
          case 2: // POSITION_UNAVAILABLE
            toast.error("❌ Position GPS indisponible. Vérifiez votre connexion et réessayez.");
            break;
          case 3: // TIMEOUT
            toast.error("❌ Délai d'attente GPS dépassé. Vérifiez que le GPS est activé et réessayez.");
            break;
          default:
            toast.error("❌ Erreur GPS inconnue. Vérifiez que le GPS est activé.");
        }
      } else if (error instanceof Error) {
        console.error("📡 Erreur réseau ou serveur:", error.message);
        
        // Vérifier si c'est une erreur liée aux permissions
        if (error.message && (
          error.message.includes("Permission") ||
          error.message.includes("refusée") ||
          error.message.includes("denied")
        )) {
          toast.error(
            "❌ Accès GPS refusé.\n\n" +
            "Pour autoriser:\n" +
            "1. Cliquez sur l'icône 🔒 dans la barre d'adresse\n" +
            "2. Autorisez la géolocalisation\n" +
            "3. Rechargez la page",
            { duration: 8000 }
          );
        } else {
          toast.error(`Erreur: ${error.message}`);
        }
      } else {
        console.error("❓ Erreur inconnue:", JSON.stringify(error));
        toast.error("Impossible de démarrer la session. Vérifiez que le GPS est activé.");
      }
    }
  };

  const endSession = async () => {
    console.log(`🔍 État actuel - sessionId: ${sessionId}, sessionActive: ${sessionActive}, courseId: ${courseId}`);
    
    // Si pas de sessionId, essayer de le récupérer depuis le serveur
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
            // Mettre à jour l'état local
            setSessionId(data.session.id);
            setStartTime(data.session.startTime);
          }
        }
      } catch (error) {
        console.error("❌ Erreur lors de la récupération de session:", error);
      }
      
      // Si toujours pas de session trouvée
      if (!currentSessionId) {
        console.error("❌ Aucune session active trouvée sur le serveur");
        setSessionActive(false);
        setSessionId(null);
        toast.error("Aucune session active trouvée. Veuillez démarrer une session d'abord.");
        return;
      }
    }

    // Arrêter la surveillance GPS du professeur si elle est active
    if (professorWatchId) {
      console.log("🛑 Arrêt de la surveillance GPS du professeur avec ID:", professorWatchId);
      await clearWatch(professorWatchId).catch(err => console.error("Erreur lors de l'arrêt de la surveillance GPS:", err));
      setProfessorWatchId(null);
    }

    console.log(`🔵 Début terminaison session: ${currentSessionId}`);

    if (
      !confirm(
        `Voulez-vous vraiment terminer la session de ${courseName} ?\n\nCette action est irréversible et mettra fin à la surveillance des étudiants.`
      )
    ) {
      console.log("❌ Terminaison annulée par l'utilisateur");
      return;
    }

    setEndingSession(true);
    const toastId = toast.loading("Terminaison de la session en cours...");

    try {
      // Marquer tous les étudiants absents comme présents avant de terminer la session
      await markAllPresent();
      toast.success("Tous les étudiants absents ont été marqués présents.");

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
        
        // Calculer les statistiques de la session
        const presentCount = students.filter(s => s.isPresent).length;
        const totalStudents = students.length;
        const attendanceRate = totalStudents > 0 
          ? Math.round((presentCount / totalStudents) * 100) 
          : 0;

        console.log(`📊 Statistiques finales: ${presentCount}/${totalStudents} présents (${attendanceRate}%)`);

        toast.success(
          `Session terminée avec succès !\n${presentCount}/${totalStudents} étudiants présents (${attendanceRate}%)`,
          { id: toastId, duration: 5000 }
        );

        setSessionActive(false);
        setSessionId(null);
        
        console.log("🔄 Retour au dashboard dans 1.5s...");
        
        // Retour au dashboard après 1.5s
        setTimeout(async () => { // Rendre la fonction asynchrone
          await onEndSession(courseId); // Appeler la prop onEndSession
          onBack();
        }, 1500);
      } else {
        const errorData = await response.text();
        console.error("❌ Erreur serveur:", response.status, errorData);
        toast.error(`Erreur ${response.status}: ${errorData || 'Impossible de terminer la session'}`, { id: toastId });
      }
    } catch (error) {
      console.error("❌ Erreur fin de session:", error);
      toast.error("Erreur réseau lors de la terminaison de la session", { id: toastId });
    } finally {
      setEndingSession(false);
      console.log("🏁 Fin du processus de terminaison");
    }
  };

  const markAllPresent = async () => {
    if (!sessionId) {
      toast.error("Aucune session active");
      return;
    }

    const absentStudents = students.filter((s) => !s.isPresent);
    
    if (absentStudents.length === 0) {
      toast.info("Tous les étudiants sont déjà présents !");
      return;
    }

    if (
      !confirm(
        `Marquer tous les étudiants absents (${absentStudents.length}) comme présents ?\n\nCette action est irréversible et créera des enregistrements de présence manuels.`
      )
    ) {
      return;
    }

    setMarkingAllPresent(true);
    const toastId = toast.loading(`Marquage de ${absentStudents.length} étudiants en cours...`);

    try {
      let successCount = 0;
      let errorCount = 0;

      // Marquer chaque étudiant absent comme présent
      for (const student of absentStudents) {
        try {
          const response = await fetch(
            `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/attendance`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${publicAnonKey}`,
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

      // Rafraîchir la liste des étudiants
      await fetchStudentsData();

      // Afficher le résultat
      if (errorCount === 0) {
        toast.success(
          `✅ ${successCount} étudiant(s) marqué(s) présent(s) avec succès !`,
          { id: toastId, duration: 5000 }
        );
      } else {
        toast.warning(
          `${successCount} réussi(s), ${errorCount} erreur(s). Vérifiez la console.`,
          { id: toastId, duration: 5000 }
        );
      }
    } catch (error) {
      console.error("Erreur marquage tous présents:", error);
      toast.error("Erreur lors du marquage de présence", { id: toastId });
    } finally {
      setMarkingAllPresent(false);
    }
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
      <div className="min-h-screen bg-[#F9FAFB] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#2563EB] mx-auto mb-4" />
          <p className="text-[#6B7280]">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col max-w-[100vw] overflow-x-hidden">
      {/* Header */}
      <header className="bg-white border-b p-3 sm:p-4 sticky top-0 z-40">
        <div className="flex items-center gap-3 max-w-4xl mx-auto">
          <Button
            onClick={onBack}
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1 min-w-0">
            <h1 className="text-[#1F2937] truncate">
              Surveillance - {courseName}
            </h1>
            {sessionActive && (
              <p className="text-xs text-[#6B7280]">
                Session active depuis {getSessionDuration()}
                <span className="ml-2 text-[10px] opacity-50" title={sessionId || "Pas d'ID"}>
                  ({sessionId ? `ID: ${sessionId.substring(0, 15)}...` : "Pas d'ID"})
                </span>
              </p>
            )}
            {!sessionActive && sessionId && (
              <p className="text-xs text-[#F59E0B]">
                ⚠️ Session ID existe mais inactive
              </p>
            )}
          </div>
        </div>
      </header>

      {/* Contenu */}
      <main className="flex-1 overflow-auto p-3 sm:p-4 pb-20">
        <div className="space-y-3 sm:space-y-4 max-w-4xl mx-auto">
          {sessionActive && (
            <>
              {/* Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Card className="p-3 sm:p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <Users className="h-4 w-4 text-[#2563EB]" />
                    <span className="text-xs text-[#6B7280]">Total</span>
                  </div>
                  <p className="text-2xl text-[#1F2937]">{students.length}</p>
                </Card>

                <Card className="p-3 sm:p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <UserCheck className="h-4 w-4 text-[#10B981]" />
                    <span className="text-xs text-[#6B7280]">Présents</span>
                  </div>
                  <p className="text-2xl text-[#10B981]">{presentCount}</p>
                </Card>

                <Card className="p-3 sm:p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <UserX className="h-4 w-4 text-[#EF4444]" />
                    <span className="text-xs text-[#6B7280]">Absents</span>
                  </div>
                  <p className="text-2xl text-[#EF4444]">{absentCount}</p>
                </Card>

                <Card className="p-3 sm:p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <Smartphone className="h-4 w-4 text-[#F59E0B]" />
                    <span className="text-xs text-[#6B7280]">Téléphone</span>
                  </div>
                  <p className="text-2xl text-[#F59E0B]">{phoneCount}</p>
                </Card>
              </div>

              {/* Actions */}
              <Card className="p-3 sm:p-4">
                <div className="flex flex-col sm:flex-row gap-2">
                  <Button
                    onClick={markAllPresent}
                    className="bg-[#10B981] hover:bg-[#059669] flex-1"
                    disabled={absentCount === 0 || markingAllPresent}
                  >
                    {markingAllPresent ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Marquage en cours...
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-4 w-4 mr-2" />
                        Marquer Tous Présents ({absentCount})
                      </>
                    )}
                  </Button>
                  <Button
                    onClick={() => {
                      console.log("🔴 BOUTON TERMINER SESSION CLIQUÉ !");
                      console.log(`📊 État: sessionId=${sessionId}, sessionActive=${sessionActive}`);
                      endSession();
                    }}
                    variant="destructive"
                    className="flex-1"
                    disabled={endingSession}
                  >
                    {endingSession ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Terminaison...
                      </>
                    ) : (
                      <>
                        <Square className="h-4 w-4 mr-2" />
                        Terminer la Session
                      </>
                    )}
                  </Button>
                </div>
              </Card>

              {/* Filtres */}
              <div className="flex gap-2 overflow-x-auto pb-2">
                <Button
                  onClick={() => setFilter("all")}
                  variant={filter === "all" ? "default" : "outline"}
                  size="sm"
                  className={
                    filter === "all"
                      ? "bg-[#2563EB] hover:bg-[#1E40AF]"
                      : ""
                  }
                >
                  Tous ({students.length})
                </Button>
                <Button
                  onClick={() => setFilter("present")}
                  variant={filter === "present" ? "default" : "outline"}
                  size="sm"
                  className={
                    filter === "present"
                      ? "bg-[#10B981] hover:bg-[#059669]"
                      : ""
                  }
                >
                  Présents ({presentCount})
                </Button>
                <Button
                  onClick={() => setFilter("absent")}
                  variant={filter === "absent" ? "default" : "outline"}
                  size="sm"
                  className={
                    filter === "absent"
                      ? "bg-[#EF4444] hover:bg-[#DC2626]"
                      : ""
                  }
                >
                  Absents ({absentCount})
                </Button>
              </div>

              {/* Liste des Étudiants */}
              <Card className="p-0 overflow-hidden">
                <div className="p-3 sm:p-4 bg-white border-b">
                  <h3 className="text-[#1F2937]">
                    Liste des Étudiants
                  </h3>
                  <p className="text-xs text-[#6B7280] mt-1">
                    {filteredStudents.length} étudiant(s) affiché(s)
                  </p>
                </div>

                <ScrollArea className="h-[400px]">
                  {filteredStudents.length === 0 ? (
                    <div className="p-8 text-center">
                      <Users className="h-12 w-12 text-[#6B7280] mx-auto mb-3 opacity-50" />
                      <p className="text-[#6B7280]">
                        Aucun étudiant dans cette catégorie
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y">
                      {filteredStudents
                        .sort((a, b) => a.lastName.localeCompare(b.lastName))
                        .map((student) => (
                          <div
                            key={student.id}
                            className={`p-3 sm:p-4 hover:bg-gray-50 transition-colors ${
                              student.phoneUsage?.isUsing
                                ? "bg-[#FEF3C7]"
                                : ""
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              {/* Avatar avec Statut */}
                              <div className="relative flex-shrink-0">
                                <div className="h-10 w-10 rounded-full bg-gradient-to-br from-[#2563EB] to-[#1E40AF] flex items-center justify-center text-white">
                                  <span>
                                    {student.firstName[0]}
                                    {student.lastName[0]}
                                  </span>
                                </div>
                                <div
                                  className={`absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-white ${
                                    student.isPresent
                                      ? "bg-[#10B981]"
                                      : "bg-[#EF4444]"
                                  }`}
                                >
                                  {student.isPresent ? (
                                    <CheckCircle2 className="h-3 w-3 text-white p-0.5" />
                                  ) : (
                                    <XCircle className="h-3 w-3 text-white p-0.5" />
                                  )}
                                </div>
                              </div>

                              {/* Info Étudiant */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="text-[#1F2937]">
                                      {student.lastName}{" "}
                                      {student.firstName}
                                    </p>
                                    <p className="text-xs text-[#6B7280] truncate">
                                      {student.email}
                                    </p>
                                  </div>

                                  {/* Badges */}
                                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                                    <Badge
                                      className={
                                        student.isPresent
                                          ? "bg-[#10B981]/10 text-[#10B981]"
                                          : "bg-[#EF4444]/10 text-[#EF4444]"
                                      }
                                    >
                                      {student.isPresent
                                        ? "Présent"
                                        : "Absent"}
                                    </Badge>

                                    {student.phoneUsage?.isUsing && (
                                      <Badge className="bg-[#F59E0B]/10 text-[#F59E0B] flex items-center gap-1">
                                        <Smartphone className="h-3 w-3" />
                                        {formatDuration(
                                          student.phoneUsage.duration
                                        )}
                                      </Badge>
                                    )}
                                  </div>
                                </div>

                                {/* Alerte Téléphone */}
                                {student.phoneUsage?.isUsing && (
                                  <div className="mt-2 flex items-center gap-2 text-xs text-[#F59E0B] bg-[#F59E0B]/5 p-2 rounded">
                                    <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                                    <span>
                                      Utilise son téléphone depuis{" "}
                                      {formatDuration(
                                        student.phoneUsage.duration
                                      )}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </ScrollArea>
              </Card>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
