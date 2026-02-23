import { useState, useEffect } from "react";
import { ArrowLeft, Search, BookOpen, Clock, MapPin, Calendar, AlertTriangle, Loader2 } from "lucide-react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import { Alert, AlertDescription } from "./ui/alert";

interface Course {
  id: string;
  courseName: string;
  professorName: string;
  professorId: string;
  schedule?: string;
  room?: string;
  startTime?: string;
  endTime?: string;
  yearLevel?: string;
  schoolYear?: string;
  group?: string;
  // Nouveau champ pour l'état de la session
  sessionStatus?: "active" | "inactive" | "loading" | "error";
  sessionMessage?: string;
}

interface CourseSelectionProps {
  onBack: () => void;
  onSelectCourse: (courseId: string, courseName: string, professorId: string) => void;
  studentId: string;
}

export function CourseSelection({
  onBack,
  onSelectCourse,
  studentId,
}: CourseSelectionProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [studentYearLevel, setStudentYearLevel] = useState<string>("");

  // Fonction pour obtenir le nom du jour actuel en français (mise à jour pour abréviation)
  const getCurrentDayName = () => {
    const days = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"]; // Abbreviated day names
    const date = new Date();
    return days[date.getDay()];
  };

  useEffect(() => {
    const fetchStudentAndCourses = async () => {
      try {
        const response = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/courses/student/${studentId}`,
          {
            headers: {
              Authorization: `Bearer ${publicAnonKey}`,
            },
          }
        );

        if (response.ok) {
          const data = await response.json();
          
          if (data.warning) {
            console.warn(`⚠️ ${data.warning}`);
          }
          
          if (data.student && data.student.yearLevel) {
            setStudentYearLevel(data.student.yearLevel);
          }

          console.log(`✅ Cours filtrés pour l'étudiant ${studentId}:`, data.courses?.length || 0);
          const currentDay = getCurrentDayName();
          const coursesForToday = (data.courses || []).filter((course: Course) => {
            return course.schedule && course.schedule.includes(currentDay);
          });
          
          // Initialiser le statut de session pour chaque cours
          const coursesWithSessionStatus: Course[] = coursesForToday.map((course: Course) => ({
            ...course,
            sessionStatus: "loading", // Initialiser à loading
            sessionMessage: "Vérification de la session..."
          }));
          setCourses(coursesWithSessionStatus);
          
          // Charger l'état de la session pour chaque cours
          await fetchSessionStatusForCourses(coursesWithSessionStatus);

        } else {
          const errorData = await response.json();
          console.error("Erreur lors de la récupération des cours:", errorData);
        }
      } catch (error) {
        console.error("Error fetching student courses:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStudentAndCourses();
  }, [studentId]);

  const fetchSessionStatusForCourses = async (coursesToUpdate: Course[]) => {
    const updatedCourses = await Promise.all(coursesToUpdate.map(async (course: Course): Promise<Course> => {
      try {
        const response = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/session/course/${course.id}/active`,
          {
            headers: {
              Authorization: `Bearer ${publicAnonKey}`,
            },
          }
        );

        if (response.ok) {
          const data = await response.json();
          console.log(`DEBUG CourseSelection - Session status for course ${course.courseName} (ID: ${course.id}):`, JSON.stringify(data, null, 2));

          // Détecter si nous sommes en mode développement HTTP
          const isDevelopmentHttpMode = window.location.protocol === 'http:' && import.meta.env.DEV;

          if (data.hasActiveSession && data.session && data.session.professorLatitude !== null && data.session.professorLongitude !== null) {
            console.log(`DEBUG CourseSelection - Session active et GPS professeur valide pour ${course.courseName}`);
            return { ...course, sessionStatus: "active", sessionMessage: "Session active" };
          } else if (isDevelopmentHttpMode && data.diagnostic && data.diagnostic.activeSessionsWithoutGPS > 0) {
            // En mode dev HTTP, si le backend signale une session active sans GPS, on la considère comme active pour la validation
            console.log(`DEBUG CourseSelection - Mode dev HTTP: Session active sans GPS pour ${course.courseName}. Considérée comme active.`);
            return { ...course, sessionStatus: "active", sessionMessage: "Session active (mode dev HTTP sans GPS professeur)" };
          } else if (data.hasActiveSession && data.diagnostic && data.diagnostic.activeSessionsWithoutGPS > 0) {
            console.log(`DEBUG CourseSelection - Session active mais GPS professeur non valide pour ${course.courseName}`);
            return { ...course, sessionStatus: "inactive", sessionMessage: "Session active mais GPS professeur non valide. Contactez le professeur." };
          } else {
            console.log(`DEBUG CourseSelection - Aucune session active ou GPS professeur manquant pour ${course.courseName}`);
            return { ...course, sessionStatus: "inactive", sessionMessage: "Le professeur n'a pas démarré de session" };
          }
        } else {
          console.error(`DEBUG CourseSelection - Erreur HTTP ${response.status} lors de la vérification de session pour ${course.courseName}`);
          return { ...course, sessionStatus: "error", sessionMessage: "Erreur de vérification de session" };
        }
      } catch (error) {
        console.error(`DEBUG CourseSelection - Erreur réseau lors de la vérification de session pour ${course.courseName}:`, error);
        return { ...course, sessionStatus: "error", sessionMessage: "Erreur réseau" };
      }
    }));
    setCourses(updatedCourses);
  };

  const filteredCourses = courses.filter((course) =>
    course.courseName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    course.professorName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getCurrentTime = () => {
    const now = new Date();
    return now.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getCurrentDate = () => {
    const now = new Date();
    return now.toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col max-w-[100vw] overflow-x-hidden">
      {/* Header - Mobile optimized */}
      <div className="bg-white border-b border-gray-200 p-3 sm:p-4 sticky top-0 z-40">
        <div className="flex items-center justify-between mb-3 sm:mb-4 max-w-2xl mx-auto">
          <button
            onClick={onBack}
            className="flex items-center text-[#6B7280] hover:text-[#1F2937] flex-shrink-0"
          >
            <ArrowLeft className="h-5 w-5 mr-2" />
            <span className="hidden sm:inline">Retour</span>
          </button>
          <h2 className="text-[#1F2937] text-sm sm:text-base truncate px-2">Marquer présence</h2>
          <div className="w-12 sm:w-20 flex-shrink-0" />
        </div>

        {/* Date & Time - Mobile optimized */}
        <div className="text-center mb-3 sm:mb-4 max-w-2xl mx-auto">
          <p className="text-[#1F2937] text-xs sm:text-sm truncate">{getCurrentDate()}</p>
          <p className="text-[#2563EB] text-xl sm:text-2xl">{getCurrentTime()}</p>
          {studentYearLevel && (
            <p className="text-[#6B7280] text-xs sm:text-sm mt-1 sm:mt-2">
              Vous êtes en {studentYearLevel === "1" && "1ère"}
              {studentYearLevel === "2" && "2ème"}
              {studentYearLevel === "3" && "3ème"}
              {studentYearLevel === "4" && "4ème"}
              {studentYearLevel === "5" && "5ème"} année
            </p>
          )}
        </div>

        {/* Search - Mobile optimized */}
        <div className="relative max-w-2xl mx-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[#6B7280]" />
          <Input
            type="text"
            placeholder="Rechercher un cours..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-12 rounded-lg text-base"
          />
        </div>
      </div>

      {/* Content - Mobile optimized */}
      <div className="flex-1 overflow-auto p-3 sm:p-4">
        <div className="space-y-3 sm:space-y-4 max-w-2xl mx-auto">
          {loading ? (
            <Card className="p-6 sm:p-8 rounded-xl text-center">
              <p className="text-[#6B7280] text-sm sm:text-base">Chargement des cours...</p>
            </Card>
          ) : filteredCourses.length === 0 ? (
            <Card className="p-6 sm:p-8 rounded-xl text-center">
              <BookOpen className="h-10 w-10 sm:h-12 sm:w-12 text-[#6B7280] mx-auto mb-3" />
              <h3 className="text-[#1F2937] mb-2 text-sm sm:text-base">
                {searchQuery ? "Aucun cours trouvé" : "Aucun cours disponible"}
              </h3>
              <p className="text-[#6B7280] text-xs sm:text-sm">
                {searchQuery
                  ? "Essayez une autre recherche"
                  : studentYearLevel 
                    ? `Aucun cours n'a été créé pour votre niveau (${studentYearLevel === "1" ? "1ère" : studentYearLevel === "2" ? "2ème" : studentYearLevel === "3" ? "3ème" : studentYearLevel === "4" ? "4ème" : "5ème"} année). Contactez votre professeur.`
                    : "Les professeurs n'ont pas encore créé de cours. Consultez l'initialisateur de données."}
              </p>
            </Card>
          ) : (
            <>
              <div className="flex items-center justify-between mb-2">
                <p className="text-[#6B7280] text-xs sm:text-sm">
                  {filteredCourses.length} cours disponible
                  {filteredCourses.length > 1 ? "s" : ""}
                </p>
              </div>

              {filteredCourses.map((course) => (
                <Card
                  key={course.id}
                  className="p-3 sm:p-4 rounded-xl hover:bg-gray-50 active:bg-gray-100 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-[#1F2937] mb-1 text-sm sm:text-base truncate">
                        {course.courseName}
                      </h3>
                      <p className="text-[#6B7280] text-xs sm:text-sm truncate">
                        Prof. {course.professorName || "Non assigné"}
                      </p>
                    </div>
                    <div className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 bg-[#2563EB]/10 rounded-full flex-shrink-0 ml-2">
                      <BookOpen className="h-5 w-5 sm:h-6 sm:w-6 text-[#2563EB]" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm">
                    {course.yearLevel && (
                      <div className="flex items-center gap-2 text-[#6B7280]">
                        <span className="truncate">Année: {course.yearLevel}</span>
                      </div>
                    )}
                    {course.schoolYear && (
                      <div className="flex items-center gap-2 text-[#6B7280]">
                        <span className="truncate">Année Scolaire: {course.schoolYear}</span>
                      </div>
                    )}
                    {course.group && (
                      <div className="flex items-center gap-2 text-[#6B7280]">
                        <span className="truncate">Groupe: {course.group}</span>
                      </div>
                    )}
                    {course.schedule && (
                      <div className="flex items-center gap-2 text-[#6B7280]">
                        <Calendar className="h-4 w-4 flex-shrink-0" />
                        <span className="truncate">{course.schedule}</span>
                      </div>
                    )}
                    {course.startTime && course.endTime && (
                      <div className="flex items-center gap-2 text-[#6B7280]">
                        <Clock className="h-4 w-4 flex-shrink-0" />
                        <span className="truncate">
                          {course.startTime} - {course.endTime}
                        </span>
                      </div>
                    )}
                    {course.room && (
                      <div className="flex items-center gap-2 text-[#6B7280]">
                        <MapPin className="h-4 w-4 flex-shrink-0" />
                        <span className="truncate">{course.room}</span>
                      </div>
                    )}
                  </div>

                  {course.sessionStatus === "loading" && (
                    <Button className="w-full mt-3 h-10 sm:h-12 bg-[#6B7280] rounded-lg text-sm sm:text-base" disabled>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      {course.sessionMessage}
                    </Button>
                  )}
                  {course.sessionStatus === "active" && (
                    <Button
                      className="w-full mt-3 h-10 sm:h-12 bg-[#2563EB] hover:bg-[#1E40AF] rounded-lg text-sm sm:text-base"
                      onClick={() => onSelectCourse(course.id, course.courseName, course.professorId)}
                    >
                      Sélectionner ce cours
                    </Button>
                  )}
                  {(course.sessionStatus === "inactive" || course.sessionStatus === "error") && (
                    <>
                      <Button className="w-full mt-3 h-10 sm:h-12 bg-[#EF4444] hover:bg-[#DC2626] rounded-lg text-sm sm:text-base" disabled>
                        Session inactive
                      </Button>
                      <Alert className="mt-2 bg-[#FEE2E2]/10 border-[#EF4444]/30">
                        <AlertTriangle className="h-4 w-4 text-[#EF4444]" />
                        <AlertDescription className="text-[#991B1B] text-xs sm:text-sm">
                          {course.sessionMessage || "Le professeur n'a pas démarré de session ou sa géolocalisation n'est pas active."}
                        </AlertDescription>
                      </Alert>
                    </>
                  )}
                </Card>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
