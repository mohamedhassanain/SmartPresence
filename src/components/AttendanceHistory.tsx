import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Filter,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
} from "lucide-react";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { AttendanceRecord } from "../types";
import { calculateAttendanceStats } from "../lib/mockData";
import { projectId, publicAnonKey } from "../utils/supabase/info";

interface AttendanceHistoryProps {
  onBack: () => void;
  attendanceRecords: AttendanceRecord[];
  studentId: string;
}

export function AttendanceHistory({
  onBack,
  attendanceRecords,
  studentId,
}: AttendanceHistoryProps) {
  const stats = calculateAttendanceStats(attendanceRecords);
  const [selectedCourse, setSelectedCourse] = useState<string>("all");
  const [selectedPeriod, setSelectedPeriod] = useState<string>("month");
  const [allCourses, setAllCourses] = useState<any[]>([]);

  // Récupérer les cours filtrés pour cet étudiant (par niveau, groupe et année)
  useEffect(() => {
    const fetchCourses = async () => {
      if (!studentId) {
        console.log("⚠️ No studentId provided to AttendanceHistory");
        return;
      }

      try {
        console.log("📚 Fetching courses for student:", studentId);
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
          console.log("✅ Filtered courses loaded:", data.courses);
          setAllCourses(data.courses || []);
        } else {
          console.error("❌ Error fetching courses:", await response.text());
        }
      } catch (error) {
        console.error("❌ Error fetching courses:", error);
      }
    };

    fetchCourses();
  }, [studentId]);

  // Utiliser uniquement les cours filtrés pour l'étudiant (par niveau, groupe et année)
  // Les cours proviennent de l'API /courses/student/:studentId qui filtre automatiquement
  const allCoursesNames = allCourses.map((course) => course.courseName || course.name);
  
  // Cours des enregistrements (pour compatibilité avec les anciens enregistrements)
  const recordCourses = Array.from(
    new Set(attendanceRecords.map((record) => record.courseName))
  );
  
  // Ne montrer que les cours qui correspondent au niveau/groupe/année de l'étudiant
  // en utilisant les cours filtrés par l'API
  const uniqueCourses = Array.from(
    new Set([...allCoursesNames, ...recordCourses])
  ).filter(Boolean); // Enlever les valeurs nulles/undefined
  
  console.log("📋 Courses available in history:", uniqueCourses);

  // Filtrer les enregistrements par matière
  const filteredRecords = selectedCourse === "all" 
    ? attendanceRecords 
    : attendanceRecords.filter(record => record.courseName === selectedCourse);

  // Filtrer par période
  const periodFilteredRecords = filteredRecords.filter(record => {
    const now = new Date();
    const recordDate = new Date(record.date);
    
    switch (selectedPeriod) {
      case "week":
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return recordDate >= weekAgo;
      case "month":
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        return recordDate >= monthAgo;
      case "year":
        const yearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        return recordDate >= yearAgo;
      default:
        return true;
    }
  });

  const getStatusIcon = (
    status: AttendanceRecord["status"],
  ) => {
    switch (status) {
      case "present":
        return (
          <CheckCircle2 className="h-5 w-5 text-[#10B981]" />
        );
      case "late":
        return (
          <AlertCircle className="h-5 w-5 text-[#F59E0B]" />
        );
      case "absent":
        return <XCircle className="h-5 w-5 text-[#EF4444]" />;
      default:
        return <Clock className="h-5 w-5 text-[#2563EB]" />;
    }
  };

  const getStatusColor = (
    status: AttendanceRecord["status"],
  ) => {
    switch (status) {
      case "present":
        return "bg-[#10B981]/10 text-[#10B981]";
      case "late":
        return "bg-[#F59E0B]/10 text-[#F59E0B]";
      case "absent":
        return "bg-[#EF4444]/10 text-[#EF4444]";
      default:
        return "bg-[#2563EB]/10 text-[#2563EB]";
    }
  };

  const getStatusText = (
    status: AttendanceRecord["status"],
  ) => {
    switch (status) {
      case "present":
        return "Présent";
      case "late":
        return "Retard";
      case "absent":
        return "Absent";
      default:
        return "En cours";
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col pb-24">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <button
            onClick={onBack}
            className="flex items-center text-[#6B7280] hover:text-[#1F2937]"
          >
            <ArrowLeft className="h-5 w-5 mr-2" />
            Retour
          </button>
          <h2 className="text-[#1F2937]">Historique</h2>
          <div className="w-20" />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-4">
        <div className="space-y-4 max-w-2xl mx-auto">
          {/* Stats Summary */}
          <Card className="p-4 rounded-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[#1F2937]">
                Assiduité globale
              </h3>
              <span className="text-[#2563EB] text-2xl">
                {stats.attendanceRate}%
              </span>
            </div>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="flex items-center justify-center gap-1 mb-1">
                  <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                  <span className="text-[#6B7280] text-sm">
                    Présent
                  </span>
                </div>
                <p className="text-[#1F2937] text-xl">
                  {stats.present}
                </p>
              </div>
              <div>
                <div className="flex items-center justify-center gap-1 mb-1">
                  <AlertCircle className="h-4 w-4 text-[#F59E0B]" />
                  <span className="text-[#6B7280] text-sm">
                    Retard
                  </span>
                </div>
                <p className="text-[#1F2937] text-xl">
                  {stats.late}
                </p>
              </div>
              <div>
                <div className="flex items-center justify-center gap-1 mb-1">
                  <XCircle className="h-4 w-4 text-[#EF4444]" />
                  <span className="text-[#6B7280] text-sm">
                    Absent
                  </span>
                </div>
                <p className="text-[#1F2937] text-xl">
                  {stats.absent}
                </p>
              </div>
            </div>
          </Card>

          {/* Filters */}
          <Card className="p-4 rounded-xl">
            <div className="flex items-center gap-3">
              <Filter className="h-5 w-5 text-[#6B7280]" />
              <Select value={selectedCourse} onValueChange={setSelectedCourse}>
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="Filtrer par matière" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    Toutes les matières ({uniqueCourses.length})
                  </SelectItem>
                  {uniqueCourses.length === 0 ? (
                    <SelectItem value="none" disabled>
                      Aucune matière disponible
                    </SelectItem>
                  ) : (
                    uniqueCourses.map((courseName) => (
                      <SelectItem key={courseName} value={courseName}>
                        {courseName}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="Période" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="week">
                    Cette semaine
                  </SelectItem>
                  <SelectItem value="month">Ce mois</SelectItem>
                  <SelectItem value="year">
                    Cette année
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </Card>

          {/* Attendance List */}
          <div className="space-y-3">
            {uniqueCourses.length === 0 && attendanceRecords.length === 0 ? (
              <Card className="p-6 rounded-xl text-center">
                <p className="text-[#1F2937] mb-2">
                  Aucune matière disponible
                </p>
                <p className="text-[#6B7280] text-sm">
                  Les professeurs n'ont pas encore créé de cours. Consultez l'initialisateur de données pour créer des cours de démonstration.
                </p>
              </Card>
            ) : periodFilteredRecords.length === 0 ? (
              <Card className="p-6 rounded-xl text-center">
                <p className="text-[#6B7280]">
                  Aucun enregistrement de présence pour cette période
                </p>
              </Card>
            ) : (
              periodFilteredRecords.map((record) => (
              <Card key={record.id} className="p-4 rounded-xl">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1">
                    {getStatusIcon(record.status)}
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <h4 className="text-[#1F2937]">
                          {record.courseName}
                        </h4>
                        <Badge
                          className={getStatusColor(
                            record.status,
                          )}
                        >
                          {getStatusText(record.status)}
                        </Badge>
                      </div>
                      <p className="text-[#6B7280] text-sm">
                        {record.date.toLocaleDateString(
                          "fr-FR",
                          {
                            weekday: "long",
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          },
                        )}
                      </p>
                      {record.checkInTime && (
                        <div className="flex items-center gap-4 mt-2 text-sm">
                          <span className="text-[#6B7280]">
                            Arrivée:{" "}
                            <span className="text-[#1F2937]">
                              {record.checkInTime}
                            </span>
                          </span>
                          {record.duration && (
                            <span className="text-[#6B7280]">
                              Durée:{" "}
                              <span className="text-[#1F2937]">
                                {record.duration} min
                              </span>
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}