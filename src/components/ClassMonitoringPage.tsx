import { useState, useEffect } from "react";
import { ArrowLeft, AlertTriangle } from "lucide-react";
import { Button } from "./ui/button";
import { SessionMonitoring } from "./SessionMonitoring";
import { projectId, publicAnonKey } from "../utils/supabase/info";

interface ClassMonitoringPageProps {
  courseId: string;
  professorId: string;
  onBack: () => void;
}

interface Course {
  id: string;
  name: string;
  professorId: string;
  schedule: string;
}

export function ClassMonitoringPage({
  courseId,
  professorId,
  onBack,
}: ClassMonitoringPageProps) {
  const [course, setCourse] = useState<Course | null>(null);
  const [activeSession, setActiveSession] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log("🎯 ClassMonitoringPage - Paramètres:", { courseId, professorId });
    fetchCourseData();
  }, [courseId, professorId]);

  const fetchCourseData = async () => {
    try {
      // Récupérer les informations du cours
      const courseResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/courses/professor/${professorId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (courseResponse.ok) {
        const coursesData = await courseResponse.json();
        console.log("📚 Courses récupérés:", coursesData.courses);
        console.log("🔍 Recherche cours avec ID:", courseId);
        
        const foundCourse = coursesData.courses?.find(
          (c: Course) => c.id === courseId
        );
        
        console.log("✅ Cours trouvé:", foundCourse);
        setCourse(foundCourse || null);
      } else {
        console.error("❌ Erreur récupération cours:", courseResponse.status);
      }

      // Vérifier s'il y a une session active
      const sessionResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/session/active/${courseId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (sessionResponse.ok) {
        const sessionData = await sessionResponse.json();
        setActiveSession(sessionData.session?.id || null);
      }
    } catch (error) {
      console.error("Erreur chargement données:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] flex items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 border-4 border-[#2563EB] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-[#6B7280]">Chargement...</p>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <AlertTriangle className="h-12 w-12 text-[#EF4444] mx-auto mb-4" />
          <h2 className="text-xl mb-2 text-[#1F2937]">Cours introuvable</h2>
          <p className="text-sm text-[#6B7280] mb-4">
            Le cours avec l'ID <code className="bg-gray-200 px-2 py-1 rounded">{courseId}</code> n'a pas été trouvé.
          </p>
          <p className="text-xs text-[#6B7280] mb-4">
            Vérifiez que le cours existe et que vous y avez accès.
          </p>
          <Button onClick={onBack} className="w-full sm:w-auto">
            Retour aux classes
          </Button>
        </div>
      </div>
    );
  }

  return (
    <SessionMonitoring
      courseId={courseId}
      courseName={course.name}
      professorId={professorId}
      onBack={onBack}
    />
  );
}
