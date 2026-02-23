import { useState, useEffect } from "react";
import {
  ArrowLeft,
  BookOpen,
  Users,
  Calendar,
  ChevronRight,
  Search,
} from "lucide-react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { projectId, publicAnonKey } from "../utils/supabase/info";

interface Course {
  id: string;
  name: string;
  schedule: string;
  studentCount: number;
  yearLevel: string;
  schoolYear: string;
  group: string;
  filiere: string;
}

interface CourseSelectionForMonitoringProps {
  professorId: string;
  onBack: () => void;
  onSelectCourse: (courseId: string, courseName: string) => void;
}

export function CourseSelectionForMonitoring({
  professorId,
  onBack,
  onSelectCourse,
}: CourseSelectionForMonitoringProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchCourses();
  }, [professorId]);

  const fetchCourses = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/courses/professor/${professorId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setCourses(data.courses || []);
      }
    } catch (error) {
      console.error("Erreur récupération cours:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredCourses = courses.filter((course) =>
    course.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
          <div className="flex-1">
            <h1 className="text-[#1F2937]">
              Sélectionner un cours
            </h1>
            <p className="text-xs text-[#6B7280]">
              Choisissez le cours à surveiller
            </p>
          </div>
        </div>
      </header>

      {/* Contenu */}
      <main className="flex-1 overflow-auto p-3 sm:p-4 pb-20">
        <div className="space-y-3 sm:space-y-4 max-w-4xl mx-auto">
          {/* Barre de recherche */}
          <Card className="p-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280]" />
              <Input
                type="text"
                placeholder="Rechercher un cours..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </Card>

          {/* Liste des cours */}
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#2563EB] mx-auto mb-4" />
              <p className="text-[#6B7280]">Chargement des cours...</p>
            </div>
          ) : filteredCourses.length === 0 ? (
            <Card className="p-8 text-center">
              <BookOpen className="h-12 w-12 text-[#6B7280] mx-auto mb-3 opacity-50" />
              <p className="text-[#6B7280]">
                {searchTerm
                  ? "Aucun cours trouvé"
                  : "Vous n'avez pas encore de cours"}
              </p>
            </Card>
          ) : (
            <div className="space-y-2">
              {filteredCourses.map((course) => (
                <Card
                  key={course.id}
                  className="p-4 hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => onSelectCourse(course.id, course.name)}
                >
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-[#2563EB] to-[#1E40AF] flex items-center justify-center text-white flex-shrink-0">
                      <BookOpen className="h-6 w-6" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="text-[#1F2937] truncate">
                        {course.name}
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-[#6B7280] mt-1">
                        <Calendar className="h-3 w-3" />
                        <span>{course.schedule}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Badge className="bg-[#2563EB]/10 text-[#2563EB]">
                        <Users className="h-3 w-3 mr-1" />
                        {course.studentCount}
                      </Badge>
                      <ChevronRight className="h-5 w-5 text-[#6B7280]" />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
