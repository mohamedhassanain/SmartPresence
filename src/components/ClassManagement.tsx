import { useState, useEffect, useRef } from "react";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import {
  ArrowLeft,
  Plus,
  BookOpen,
  Users,
  Clock,
  MoreVertical,
  Play,
  Pause,
  X,
  Calendar,
  MapPin,
  BookMarked,
  GraduationCap,
} from "lucide-react";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "./ui/dialog";
import { Course } from "../types";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { toast } from "sonner";
import { notifySessionStarted, notifySessionEnded } from "../lib/notifications";
import { scheduleAutoCourseStart } from "../lib/courseAutoStart";
import { getWebGeolocation } from "../lib/webGeolocationValidation"; // Importation ajoutée

interface ClassManagementProps {
  onBack: () => void;
  courses: Course[];
  onStartMonitoring: (courseId: string, sessionId: string) => void; // Modifié pour accepter sessionId
  professorId: string;
  onCourseDeleted?: (courseId: string) => void;
  onCourseAdded?: (course: Course) => void; // Nouvelle prop
  onEndCourse: (courseId: string) => Promise<void>; // Ajout de la prop onEndCourse
  sessions: any[]; // Ajout de la prop sessions
}

export function ClassManagement({
  onBack,
  courses: initialCourses,
  onStartMonitoring,
  professorId,
  onCourseDeleted,
  onCourseAdded,
  onEndCourse, // Déstructurer la prop
  sessions, // Déstructurer la prop
}: ClassManagementProps) {
  const [courses, setCourses] = useState<Course[]>(initialCourses);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [activeCourseIds, setActiveCourseIds] = useState<Set<string>>(new Set<string>());
  const [isLoading, setIsLoading] = useState(false);
  const [locationEnabledInSettings, setLocationEnabledInSettings] = useState(false); // Nouvel état
  const [newCourse, setNewCourse] = useState({
    name: "",
    schedule: "",
    location: "Salle 101",
    selectedDay: "lundi",
    startTime: "08:00",
    endTime: "10:00",
    yearLevel: "1",
    schoolYear: "2024-2025",
    group: "G1",
    filiere: "Informatique",
    // Note: Courses will always auto-start at scheduled days/times
    recursiveDays: ["lundi"], // Jours récurrents
  });

  // Stocker les fonctions de nettoyage des planificateurs
  const schedulerCleanups = useRef<Map<string, () => void>>(new Map());

  // Charger les cours et sessions depuis la base de données
  useEffect(() => {
    loadCourses();
    loadSessions();
    loadProfessorSecuritySettings(); // Charger les paramètres de sécurité
  }, [professorId]);

  // 🆕 Activer les planificateurs pour les cours ayant des jours récurrents
  useEffect(() => {
    console.log("DEBUG ClassManagement: useEffect for auto-start schedulers triggered.");
    console.log("  Current courses length:", courses.length);
    console.log("  Current locationEnabledInSettings:", locationEnabledInSettings);
    console.log("  Current professorId:", professorId);

    // Nettoyer tous les planificateurs existants avant d'en créer de nouveaux
    schedulerCleanups.current.forEach(cleanup => cleanup());
    schedulerCleanups.current.clear();
    console.log("DEBUG ClassManagement: Existing schedulers cleared.");

    const activateAutoStartSchedulers = () => {
      console.log("DEBUG ClassManagement: All courses for auto-start check:", courses);
      const autoCourses = courses.filter((course: any) => {
        const isAuto = course.recursiveDays && course.recursiveDays.length > 0 && course.startTime;
        console.log(`DEBUG ClassManagement: Course ${course.name} (ID: ${course.id}) - isAuto: ${isAuto}, recursiveDays: ${course.recursiveDays}, startTime: ${course.startTime}`);
        return isAuto;
      });
      
      console.log(`DEBUG ClassManagement: Activation des planificateurs pour ${autoCourses.length} cours automatiques`);
      
      for (const course of autoCourses) {
        if (course.recursiveDays && course.startTime) {
          console.log(`DEBUG ClassManagement: Scheduling auto-start for course: ${course.name} (ID: ${course.id})`);
          console.log(`  Recursive Days: ${course.recursiveDays.join(", ")}`);
          console.log(`  Start Time: ${course.startTime}`);
          console.log(`  End Time: ${course.endTime}`);

          const handleAutoStart = async () => { // Rendre async
            console.log(`DEBUG ClassManagement: Auto-starting loaded course: ${course.name} (ID: ${course.id})`);
            const canStart = await checkGeolocationStatus(); // Vérifier le GPS
            if (canStart) {
              // Pour le démarrage automatique, nous devons d'abord démarrer la session via l'API
              try {
                const startSessionResponse = await fetch(
                  `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/session/start`,
                  {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json",
                      Authorization: `Bearer ${publicAnonKey}`,
                    },
                    body: JSON.stringify({
                      professorId,
                      courseId: course.id,
                    }),
                  }
                );

                if (!startSessionResponse.ok) {
                  const errorData = await startSessionResponse.json();
                  throw new Error(errorData.error || "Failed to start session automatically");
                }
                const sessionData = await startSessionResponse.json();
                const sessionId = sessionData.session.id;

                setActiveCourseIds(prev => new Set(prev).add(course.id));
                onStartMonitoring(course.id, sessionId); // Passer le sessionId réel
                toast.success(`Démarrage automatique du cours: ${course.name}`);
              } catch (error) {
                console.error("Error auto-starting session:", error);
                toast.error(`Impossible de démarrer automatiquement le cours ${course.name}: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
              }
            } else {
              toast.error(`Impossible de démarrer le cours ${course.name}: GPS non actif ou permission refusée.`);
            }
          };
          
          const handleStatusUpdate = (message: string) => {
            console.log(`Course scheduler [${course.name}]: ${message}`);
          };
          
          const cleanup = scheduleAutoCourseStart({
            courseId: course.id,
            professorId: professorId,
            courseName: course.name,
            startMode: 'automatic',
            recursiveDays: course.recursiveDays,
            startTime: course.startTime,
            endTime: course.endTime || "00:00", // Fournir une valeur par défaut si undefined
            onTimeToStart: handleAutoStart,
            onStatusUpdate: handleStatusUpdate
          });
          schedulerCleanups.current.set(course.id, cleanup); // Stocker la fonction de nettoyage
          console.log(`DEBUG ClassManagement: Planificateur activé pour: ${course.name} (${course.recursiveDays.join(", ")} ${course.startTime})`);
        }
      }
    };
    
    if (courses.length > 0) {
      activateAutoStartSchedulers();
    } else {
      console.log("DEBUG ClassManagement: No courses to activate schedulers for.");
    }

    // Fonction de nettoyage du useEffect
    return () => {
      console.log("DEBUG ClassManagement: Cleaning up schedulers on unmount or dependency change.");
      schedulerCleanups.current.forEach((cleanup: () => void) => cleanup());
      schedulerCleanups.current.clear();
    };
  }, [courses, onStartMonitoring, locationEnabledInSettings, professorId]);

  // Fonction pour charger les paramètres de sécurité du professeur
  const loadProfessorSecuritySettings = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/security-settings/${professorId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setLocationEnabledInSettings(data.settings.locationEnabled);
        console.log("🔒 Paramètres de sécurité du professeur chargés. Géolocalisation activée:", data.settings.locationEnabled);
      } else {
        console.error("❌ Erreur lors du chargement des paramètres de sécurité du professeur:", response.status);
      }
    } catch (error) {
      console.error("❌ Erreur de connexion lors du chargement des paramètres de sécurité du professeur:", error);
    }
  };

  // Fonction pour vérifier l'état de la géolocalisation
  const checkGeolocationStatus = async (): Promise<boolean> => {
    if (!locationEnabledInSettings) {
      console.log("Géolocalisation désactivée dans les paramètres du professeur. Pas de vérification GPS.");
      return true; // Pas besoin de vérifier le GPS si la fonctionnalité est désactivée
    }

    try {
      await getWebGeolocation();
      console.log("✅ GPS de l'appareil actif et permission accordée.");
      return true;
    } catch (error: any) {
      console.error("❌ Erreur de géolocalisation:", error.message);
      toast.error(error.message || "Impossible d'obtenir la position GPS. Veuillez vérifier les permissions de votre appareil/navigateur.");
      return false;
    }
  };

  const loadCourses = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/courses/professor/${professorId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to load courses");
      }

      const data = await response.json();
      console.log(`DEBUG ClassManagement: Cours du professeur ${professorId} (nombre: ${data.courses?.length || 0}):`, data.courses);
      setCourses(data.courses || []);
    } catch (error) {
      console.error("Error loading courses:", error);
      toast.error("Erreur lors du chargement des cours");
    } finally {
      setIsLoading(false);
    }
  };

  const loadSessions = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/sessions/professor/${professorId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to load sessions");
      }

      const data = await response.json();
      const activeIds = new Set<string>( // Spécifier le type générique
        (data.sessions || []).map((session: { courseId: string }) => session.courseId)
      );
      setActiveCourseIds(activeIds);
    } catch (error) {
      console.error("Error loading sessions:", error);
    }
  };

  const formatSchedule = () => {
    if (
      !newCourse.selectedDay ||
      !newCourse.startTime ||
      !newCourse.endTime
    )
      return "";
    const dayMap: { [key: string]: string } = {
      lundi: "Lun",
      mardi: "Mar",
      mercredi: "Mer",
      jeudi: "Jeu",
      vendredi: "Ven",
      samedi: "Sam",
    };
    return `${dayMap[newCourse.selectedDay]} ${newCourse.startTime}-${newCourse.endTime}`;
  };

  const activeCourses = courses.filter((course) => activeCourseIds.has(course.id));
  const scheduledCourses = courses.filter(
    (course) => !activeCourseIds.has(course.id),
  );

  const handleStartCourse = async (courseId: string) => {
    const canStart = await checkGeolocationStatus();
    if (!canStart) {
      return; // Empêcher le démarrage si le GPS n'est pas actif ou permission refusée
    }

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/session/start`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            professorId,
            courseId,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to start session");
      }
      const sessionData = await response.json();
      const sessionId = sessionData.session.id;

      // Ajouter le cours aux cours actifs
      setActiveCourseIds(new Set(activeCourseIds).add(courseId));
      const course = courses.find((c) => c.id === courseId);
      
      // Créer une notification
      await notifySessionStarted(professorId, course?.name || "Cours", courseId);
      
      toast.success(`Session démarrée : ${course?.name || "Cours"}`, {
        description: "Le cours est maintenant visible dans les sessions actives",
      });
      onStartMonitoring(courseId, sessionId); // Appeler onStartMonitoring avec le sessionId réel
    } catch (error) {
      console.error("Error starting session:", error);
      toast.error("Erreur lors du démarrage de la session");
    }
  };

  const handleEndCourse = async (courseId: string) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/session/end`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            professorId,
            courseId,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to end session");
      }

      // Retirer le cours des cours actifs
      const newActiveIds = new Set(activeCourseIds);
      newActiveIds.delete(courseId);
      setActiveCourseIds(newActiveIds);
      const course = courses.find((c) => c.id === courseId);
      
      // Créer une notification
      await notifySessionEnded(professorId, course?.name || "Cours", courseId);
      
      toast.info(`Session terminée : ${course?.name || "Cours"}`, {
        description: "Le cours est de nouveau dans les cours programmés",
      });
    } catch (error) {
      console.error("Error ending session:", error);
      toast.error("Erreur lors de la fin de la session");
    }
  };

  const handleDeleteCourse = async (courseId: string) => {
    const course = courses.find((c) => c.id === courseId);
    
    if (!confirm(`Êtes-vous sûr de vouloir supprimer le cours "${course?.name}" ?`)) {
      return;
    }

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/course/${professorId}/${courseId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to delete course");
      }

      // Mettre à jour l'état local
      const updatedCourses = courses.filter((c) => c.id !== courseId);
      setCourses(updatedCourses);
      
      // Retirer des sessions actives si présent
      const newActiveIds = new Set(activeCourseIds);
      newActiveIds.delete(courseId);
      setActiveCourseIds(newActiveIds);

      // Appeler le callback pour informer le parent
      if (onCourseDeleted) {
        onCourseDeleted(courseId);
      }

      toast.success("Cours supprimé avec succès");
    } catch (error) {
      console.error("Error deleting course:", error);
      toast.error("Erreur lors de la suppression du cours");
    }
  };

  const handleAddCourse = async () => {
    if (!newCourse.name) {
      toast.error("Veuillez entrer un nom de cours");
      return;
    }

    // Validation des champs obligatoires
    if (!newCourse.yearLevel || !newCourse.schoolYear || !newCourse.group || !newCourse.filiere) {
      toast.error("Veuillez sélectionner le niveau, l'année scolaire, le groupe et la filière");
      return;
    }

    const schedule = formatSchedule();
    if (!schedule) {
      toast.error("Veuillez sélectionner au moins un jour et une plage horaire");
      return;
    }

    console.log("DEBUG ClassManagement: Adding new course with selectedDay:", newCourse.selectedDay);

    try {
      setIsLoading(true);
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/course`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            professorId,
            name: newCourse.name,
            schedule: schedule,
            location: newCourse.location,
            yearLevel: newCourse.yearLevel,
            schoolYear: newCourse.schoolYear,
            group: newCourse.group,
            filiere: newCourse.filiere,
            // Configure recurrence automatically based on selectedDay
            recursiveDays: [newCourse.selectedDay],
            startTime: newCourse.startTime,
            endTime: newCourse.endTime,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to create course");
      }

      const data = await response.json();
      
      // Mettre à jour l'état local
      const updatedCourses = [...courses, data.course];
      setCourses(updatedCourses);
      
      // Informer le composant parent du nouvel ajout
      if (onCourseAdded) {
        onCourseAdded(data.course);
      }
      
      toast.success(`Cours créé: ${newCourse.name} - ${newCourse.yearLevel}ère année - ${newCourse.filiere} - ${newCourse.schoolYear} - ${newCourse.group}`);
      
      // Activer le planificateur pour le cours si des jours récurrents sont définis
      if (newCourse.recursiveDays && newCourse.recursiveDays.length > 0) {
        const cleanup = scheduleAutoCourseStart({
          courseId: data.course.id,
          professorId: professorId,
          courseName: newCourse.name,
          startMode: 'automatic',
          recursiveDays: newCourse.recursiveDays,
          startTime: newCourse.startTime,
          endTime: newCourse.endTime,
          onTimeToStart: async () => { // Rendre async
            console.log(`Auto-starting course: ${newCourse.name}`);
            const canStart = await checkGeolocationStatus(); // Vérifier le GPS
            if (canStart) {
              // Après le démarrage automatique, nous devons obtenir le sessionId réel
              const sessionResponse = await fetch(
                `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/session/course/${data.course.id}/active`,
                {
                  headers: {
                    Authorization: `Bearer ${publicAnonKey}`,
                  },
                }
              );
              if (sessionResponse.ok) {
                const sessionData = await sessionResponse.json();
                if (sessionData.hasActiveSession && sessionData.session) {
                  onStartMonitoring(data.course.id, sessionData.session.id); // Passer le sessionId réel
                  toast.success(`Démarrage automatique du cours: ${newCourse.name}`);
                } else {
                  toast.error(`Impossible de démarrer automatiquement le cours ${newCourse.name}: Session non trouvée ou GPS professeur non valide.`);
                }
              } else {
                toast.error(`Impossible de démarrer automatiquement le cours ${newCourse.name}: Erreur de récupération de session.`);
              }
            } else {
              toast.error(`Impossible de démarrer le cours ${newCourse.name}: GPS non actif ou permission refusée.`);
            }
          },
          onStatusUpdate: (message: string) => {
            console.log(`Course scheduler: ${message}`);
          }
        });
        schedulerCleanups.current.set(data.course.id, cleanup); // Stocker la fonction de nettoyage
        console.log(`Planificateur activé pour: ${newCourse.name} (${newCourse.recursiveDays.join(", ")} ${newCourse.startTime})`);
      }
      
      // Réinitialiser le formulaire
      setNewCourse({
        name: "",
        schedule: "",
        location: "Salle 101",
        selectedDay: "lundi",
        startTime: "08:00",
        endTime: "10:00",
        yearLevel: "1",
        schoolYear: "2024-2025",
        group: "G1",
        filiere: "Informatique",
        recursiveDays: ["lundi"],
      });
      
      setIsAddDialogOpen(false);
    } catch (error) {
      console.error("Error creating course:", error);
      toast.error("Erreur lors de la création du cours");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col pb-24">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={onBack}
            className="flex items-center text-[#6B7280] hover:text-[#1F2937]"
          >
            <ArrowLeft className="h-5 w-5 mr-2" />
            Retour
          </button>
          <h2 className="text-[#1F2937]">Mes Classes</h2>
          <button
            onClick={() => setIsAddDialogOpen(true)}
            className="text-[#2563EB] hover:text-[#1E40AF]"
            aria-label="Ajouter une classe"
          >
            <Plus className="h-6 w-6" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-4">
        <div className="space-y-6 max-w-2xl mx-auto">
          {/* Stats Summary */}
          <div className="grid grid-cols-2 gap-3">
            <Card className="p-4 rounded-xl text-center">
              <BookOpen className="h-6 w-6 text-[#2563EB] mx-auto mb-2" />
              <p className="text-[#1F2937] text-2xl">
                {courses.length}
              </p>
              <p className="text-[#6B7280] text-sm">
                Total cours
              </p>
            </Card>
            <Card className="p-4 rounded-xl text-center">
              <Clock className="h-6 w-6 text-[#F59E0B] mx-auto mb-2" />
              <p className="text-[#1F2937] text-2xl">
                {activeCourses.length}
              </p>
              <p className="text-[#6B7280] text-sm">En cours</p>
            </Card>
          </div>

          {/* Active Sessions */}
          {activeCourses.length > 0 && (
            <div>
              <h3 className="text-[#1F2937] mb-3">
                Sessions actives
              </h3>
              <div className="space-y-3">
                {activeCourses.map((course) => (
                  <Card
                    key={course.id}
                    className="p-4 rounded-xl border-2 border-[#2563EB]"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-[#2563EB] to-[#1E40AF] rounded-xl flex items-center justify-center flex-shrink-0">
                        <BookOpen className="h-6 w-6 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="text-[#1F2937]">
                                {course.name}
                              </h4>
                              <div className="flex items-center gap-1">
                                <div className="w-2 h-2 rounded-full bg-[#EF4444] animate-pulse" />
                                <Badge className="bg-[#EF4444]/10 text-[#EF4444]">
                                  En direct
                                </Badge>
                              </div>
                            </div>
                            <p className="text-[#6B7280] text-sm">
                              {course.schedule}
                            </p>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button className="text-[#6B7280] hover:text-[#1F2937] p-1">
                                <MoreVertical className="h-5 w-5" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem>
                                Modifier
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                Voir détails
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                className="text-[#EF4444]"
                                onClick={() => handleEndCourse(course.id)}
                              >
                                Terminer la session
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4 text-sm">
                            {course.location && (
                              <span className="text-[#6B7280]">
                                <MapPin className="h-3 w-3 inline mr-1" />
                                {course.location}
                              </span>
                            )}
                            {course.yearLevel && (
                              <Badge className="bg-[#2563EB]/10 text-[#2563EB]">
                                <GraduationCap className="h-3 w-3 mr-1" />
                                {course.yearLevel === "1" && "1ère"}
                                {course.yearLevel === "2" && "2ème"}
                                {course.yearLevel === "3" && "3ème"}
                                {course.yearLevel === "4" && "4ème"}
                                {course.yearLevel === "5" && "5ème"} année
                              </Badge>
                            )}
                            <span className="text-[#6B7280]">
                              Présents:{" "}
                              <span className="text-[#10B981]">
                                28
                              </span>
                            </span>
                          </div>
                          <Button
                            onClick={() => {
                              const activeSession = sessions.find(s => s.courseId === course.id);
                              if (activeSession) {
                                onStartMonitoring(course.id, activeSession.id);
                              } else {
                                toast.error("Session active non trouvée pour ce cours.");
                              }
                            }}
                            className="h-9 bg-[#2563EB] hover:bg-[#1E40AF] rounded-lg text-sm"
                          >
                            <Play className="h-4 w-4 mr-2" />
                            Surveiller
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Scheduled Courses */}
          <div>
            <h3 className="text-[#1F2937] mb-3">
              Cours programmés
            </h3>
            <div className="space-y-3">
              {scheduledCourses.map((course) => (
                <Card
                  key={course.id}
                  className="p-4 rounded-xl hover:border-[#2563EB] transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 bg-[#F9FAFB] rounded-xl flex items-center justify-center flex-shrink-0">
                      <BookOpen className="h-6 w-6 text-[#6B7280]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <h4 className="text-[#1F2937] font-bold text-lg mb-1 bg-[#F9FAFB] px-3 py-2 rounded-lg">
                            {course.name}
                          </h4>
                          <p className="text-[#6B7280] text-sm">
                            <span className="font-semibold">
                              {course.schedule.split(" ")[0]}
                            </span>
                            {" " +
                              course.schedule
                                .split(" ")
                                .slice(1)
                                .join(" ")}
                          </p>
                          {/* 🆕 Afficher le mode de démarrage */}
                          <div className="mt-1">
                            {(course.recursiveDays && course.recursiveDays.length > 0) ? (
                              <Badge className="bg-purple-100 text-purple-800 text-xs">
                                ⏰ Auto: {(course.recursiveDays || []).map((d: string) => d.charAt(0).toUpperCase() + d.slice(1)).join(", ")} {course.startTime}
                              </Badge>
                            ) : (
                              <Badge className="bg-yellow-100 text-yellow-800 text-xs">
                                ⏳ Planifié
                              </Badge>
                            )}
                          </div>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button className="text-[#6B7280] hover:text-[#1F2937] p-1">
                              <MoreVertical className="h-5 w-5" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleStartCourse(course.id)}>
                              Démarrer la session
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              Modifier
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              Voir détails
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              className="text-[#EF4444]"
                              onClick={() => handleDeleteCourse(course.id)}
                            >
                              Supprimer
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          {course.location && (
                            <Badge className="bg-[#6B7280]/10 text-[#6B7280]">
                              <MapPin className="h-3 w-3 mr-1" />
                              {course.location}
                            </Badge>
                          )}
                          {course.yearLevel && (
                            <Badge className="bg-[#2563EB]/10 text-[#2563EB]">
                              <GraduationCap className="h-3 w-3 mr-1" />
                              {course.yearLevel === "1" && "1ère"}
                              {course.yearLevel === "2" && "2ème"}
                              {course.yearLevel === "3" && "3ème"}
                              {course.yearLevel === "4" && "4ème"}
                              {course.yearLevel === "5" && "5ème"} année
                            </Badge>
                          )}
                          {course.group && (
                            <Badge className="bg-[#10B981]/10 text-[#10B981]">
                              <Users className="h-3 w-3 mr-1" />
                              {course.group}
                            </Badge>
                          )}
                          {course.schoolYear && (
                            <Badge className="bg-[#F59E0B]/10 text-[#F59E0B]">
                              <Calendar className="h-3 w-3 mr-1" />
                              {course.schoolYear}
                            </Badge>
                          )}
                          {course.filiere && (
                            <Badge className="bg-[#8B5CF6]/10 text-[#8B5CF6]">
                              <BookMarked className="h-3 w-3 mr-1" />
                              {course.filiere}
                            </Badge>
                          )}
                        </div>
                        <Button
                          variant="outline"
                          className="h-9 rounded-lg text-sm w-full"
                          onClick={() => handleStartCourse(course.id)}
                        >
                          <Play className="h-4 w-4 mr-2" />
                          Démarrer
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <Card className="p-4 rounded-xl bg-gradient-to-br from-[#2563EB]/5 to-[#60A5FA]/5 border-[#2563EB]/20">
            <h3 className="text-[#1F2937] mb-3">
              Actions rapides
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                className="h-12 rounded-lg justify-start"
                onClick={() => setIsAddDialogOpen(true)}
              >
                <Plus className="h-5 w-5 mr-2" />
                Nouveau cours
              </Button>
              <Button
                variant="outline"
                className="h-12 rounded-lg justify-start"
              >
                <Users className="h-5 w-5 mr-2" />
                Importer liste
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Dialogue d'ajout de cours */}
      <Dialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <BookMarked className="h-5 w-5 mr-2 text-[#2563EB]" />
              Nouveau cours
            </DialogTitle>
            <DialogDescription>
              Remplissez les informations ci-dessous pour créer un nouveau cours.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label
                htmlFor="name"
                className="flex items-center"
              >
                <BookOpen className="h-4 w-4 mr-2 text-gray-500" />
                Nom du cours
              </Label>
              <Input
                id="name"
                placeholder="Ex: Algorithmique avancée"
                value={newCourse.name}
                onChange={(e) =>
                  setNewCourse({
                    ...newCourse,
                    name: e.target.value,
                  })
                }
              />
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="day"
                className="flex items-center"
              >
                <Calendar className="h-4 w-4 mr-2 text-gray-500" />
                Jour de cours
              </Label>
              <select
                id="day"
                value={newCourse.selectedDay}
                onChange={(e) =>
                  setNewCourse({
                    ...newCourse,
                    selectedDay: e.target.value,
                  })
                }
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="lundi">Lundi</option>
                <option value="mardi">Mardi</option>
                <option value="mercredi">Mercredi</option>
                <option value="jeudi">Jeudi</option>
                <option value="vendredi">Vendredi</option>
                <option value="samedi">Samedi</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label
                  htmlFor="startTime"
                  className="flex items-center"
                >
                  <Clock className="h-4 w-4 mr-2 text-gray-500" />
                  Heure de début
                </Label>
                <input
                  type="time"
                  id="startTime"
                  value={newCourse.startTime}
                  onChange={(e) =>
                    setNewCourse({
                      ...newCourse,
                      startTime: e.target.value,
                    })
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>
              <div className="space-y-2">
                <Label
                  htmlFor="endTime"
                  className="flex items-center"
                >
                  <Clock className="h-4 w-4 mr-2 text-gray-500" />
                  Heure de fin
                </Label>
                <input
                  type="time"
                  id="endTime"
                  value={newCourse.endTime}
                  onChange={(e) =>
                    setNewCourse({
                      ...newCourse,
                      endTime: e.target.value,
                    })
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="location"
                className="flex items-center"
              >
                <MapPin className="h-4 w-4 mr-2 text-gray-500" />
                Salle
              </Label>
              <Input
                id="location"
                placeholder="Ex: A201, B12, Amphi 1"
                value={newCourse.location}
                onChange={(e) =>
                  setNewCourse({
                    ...newCourse,
                    location: e.target.value,
                  })
                }
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label
                  htmlFor="yearLevel"
                  className="flex items-center"
                >
                  <GraduationCap className="h-4 w-4 mr-2 text-gray-500" />
                  Niveau <span className="text-red-500 ml-1">*</span>
                </Label>
                <select
                  id="yearLevel"
                  value={newCourse.yearLevel}
                  onChange={(e) =>
                    setNewCourse({
                      ...newCourse,
                      yearLevel: e.target.value,
                    })
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="1">1ère</option>
                  <option value="2">2ème</option>
                  <option value="3">3ème</option>
                  <option value="4">4ème</option>
                  <option value="5">5ème</option>
                </select>
              </div>
              
              <div className="space-y-2">
                <Label
                  htmlFor="schoolYear"
                  className="flex items-center"
                >
                  <Calendar className="h-4 w-4 mr-2 text-gray-500" />
                  Année <span className="text-red-500 ml-1">*</span>
                </Label>
                <select
                  id="schoolYear"
                  value={newCourse.schoolYear}
                  onChange={(e) =>
                    setNewCourse({
                      ...newCourse,
                      schoolYear: e.target.value,
                    })
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="2023-2024">2023-2024</option>
                  <option value="2024-2025">2024-2025</option>
                  <option value="2025-2026">2025-2026</option>
                  <option value="2026-2027">2026-2027</option>
                </select>
              </div>
              
              <div className="space-y-2">
                <Label
                  htmlFor="group"
                  className="flex items-center"
                >
                  <Users className="h-4 w-4 mr-2 text-gray-500" />
                  Groupe <span className="text-red-500 ml-1">*</span>
                </Label>
                <select
                  id="group"
                  value={newCourse.group}
                  onChange={(e) =>
                    setNewCourse({
                      ...newCourse,
                      group: e.target.value,
                    })
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="G1">G1</option>
                  <option value="G2">G2</option>
                  <option value="G3">G3</option>
                  <option value="G4">G4</option>
                  <option value="G5">G5</option>
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                  <option value="D">D</option>
                </select>
              </div>
              
              <div className="space-y-2">
                <Label
                  htmlFor="filiere"
                  className="flex items-center"
                >
                  <BookMarked className="h-4 w-4 mr-2 text-gray-500" />
                  Filière <span className="text-red-500 ml-1">*</span>
                </Label>
                <select
                  id="filiere"
                  value={newCourse.filiere}
                  onChange={(e) =>
                    setNewCourse({
                      ...newCourse,
                      filiere: e.target.value,
                    })
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="Informatique">Informatique</option>
                  <option value="Génie Civil">Génie Civil</option>
                  <option value="Électronique">Électronique</option>
                  <option value="Mécanique">Mécanique</option>
                  <option value="Télécommunications">Télécommunications</option>
                  <option value="Gestion">Gestion</option>
                  <option value="Architecture">Architecture</option>
                </select>
              </div>
            </div>

            {/* Mode de démarrage géré automatiquement (supprimé sur demande) */}
            
            <div className="text-xs text-[#6B7280] bg-[#F9FAFB] p-2 rounded-md">
              ⚠️ <strong>Important:</strong> Les étudiants ne verront que les cours de leur niveau, année scolaire, groupe ET filière.
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsAddDialogOpen(false)}
            >
              Annuler
            </Button>
            <Button
              onClick={handleAddCourse}
              disabled={!newCourse.name || isLoading}
              className="bg-[#2563EB] hover:bg-[#1E40AF]"
            >
              <Plus className="h-4 w-4 mr-2" />
              {isLoading ? "Création..." : "Créer le cours"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
