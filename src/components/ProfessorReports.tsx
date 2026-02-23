import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Download,
  Calendar,
  TrendingUp,
  TrendingDown,
  Users,
  Award,
  Loader2,
} from "lucide-react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { projectId, publicAnonKey } from "../utils/supabase/info";

interface ProfessorReportsProps {
  onBack: () => void;
  professorId: string;
}

export function ProfessorReports({
  onBack,
  professorId,
}: ProfessorReportsProps) {
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);
  const [phoneDetections, setPhoneDetections] = useState<any[]>([]);
  const [phonePermissions, setPhonePermissions] = useState<any[]>([]);
  
  // Statistiques calculées
  const [weeklyTrendData, setWeeklyTrendData] = useState<any[]>([]);
  const [courseComparisonData, setCourseComparisonData] = useState<any[]>([]);
  const [attendanceDistribution, setAttendanceDistribution] = useState<any[]>([]);
  const [topStudents, setTopStudents] = useState<any[]>([]);
  const [metrics, setMetrics] = useState({
    averageAttendance: 0,
    punctuality: 0,
    totalStudents: 0,
    alertRate: 0,
    totalSessions: 0,
    totalHours: 0,
    phoneAlerts: 0,
    approvedPermissions: 0,
  });

  useEffect(() => {
    const fetchAllData = async () => {
      try {
        setLoading(true);

        // 1. Récupérer les cours du professeur
        const coursesResponse = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/courses/professor/${professorId}`,
          {
            headers: {
              Authorization: `Bearer ${publicAnonKey}`,
            },
          }
        );

        let fetchedCourses: any[] = [];
        if (coursesResponse.ok) {
          const coursesData = await coursesResponse.json();
          fetchedCourses = coursesData.courses || [];
          setCourses(fetchedCourses);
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

        let fetchedStudents: any[] = [];
        if (studentsResponse.ok) {
          const studentsData = await studentsResponse.json();
          fetchedStudents = studentsData.users || [];
          setStudents(fetchedStudents);
        }

        // 3. Récupérer toutes les présences pour les étudiants
        const allAttendanceRecords: any[] = [];
        for (const student of fetchedStudents) {
          if (!student.id) {
            console.warn("Skipping attendance fetch for student with undefined ID:", student);
            continue;
          }
          const attendanceResponse = await fetch(
            `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/attendance/${student.id}`,
            {
              headers: {
                Authorization: `Bearer ${publicAnonKey}`,
              },
            }
          );

          if (attendanceResponse.ok) {
            const attendanceData = await attendanceResponse.json();
            const records = attendanceData.attendanceRecords || [];
            // Filtrer pour ne garder que les cours du professeur
            const professorRecords = records.filter((r: any) =>
              fetchedCourses.some((c) => c.id === r.courseId)
            );
            allAttendanceRecords.push(...professorRecords);
          }
        }
        setAttendanceRecords(allAttendanceRecords);

        // 4. Récupérer les détections de téléphone
        // Supposons que le endpoint attend un professorId pour filtrer les détections
        const phoneDetectionsResponse = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/phone-usage-detections/professor/${professorId}`,
          {
            headers: {
              Authorization: `Bearer ${publicAnonKey}`,
            },
          }
        );

        let fetchedDetections: any[] = [];
        if (phoneDetectionsResponse.ok) {
          const detectionsData = await phoneDetectionsResponse.json();
          fetchedDetections = detectionsData.detections || [];
          // Filtrer pour les cours du professeur
          fetchedDetections = fetchedDetections.filter((d: any) =>
            fetchedCourses.some((c) => c.id === d.courseId)
          );
          setPhoneDetections(fetchedDetections);
        }

        // 5. Récupérer les permissions de téléphone
        const phonePermissionsResponse = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/phone-permissions`,
          {
            headers: {
              Authorization: `Bearer ${publicAnonKey}`,
            },
          }
        );

        let fetchedPermissions: any[] = [];
        if (phonePermissionsResponse.ok) {
          const permissionsData = await phonePermissionsResponse.json();
          fetchedPermissions = permissionsData.permissions || [];
          // Filtrer pour les cours du professeur
          fetchedPermissions = fetchedPermissions.filter((p: any) =>
            fetchedCourses.some((c) => c.id === p.courseId)
          );
          setPhonePermissions(fetchedPermissions);
        }

        // 6. Calculer les statistiques
        calculateStatistics(
          fetchedCourses,
          fetchedStudents,
          allAttendanceRecords,
          fetchedDetections,
          fetchedPermissions
        );
      } catch (error) {
        console.error("Error fetching reports data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, [professorId]);

  const calculateStatistics = (
    courses: any[],
    students: any[],
    records: any[],
    detections: any[],
    permissions: any[]
  ) => {
    if (records.length === 0) {
      // Pas de données
      setMetrics({
        averageAttendance: 0,
        punctuality: 0,
        totalStudents: 0,
        alertRate: 0,
        totalSessions: 0,
        totalHours: 0,
        phoneAlerts: detections.length,
        approvedPermissions: permissions.filter((p) => p.status === "approved").length,
      });
      return;
    }

    // Calcul de la présence moyenne
    const presentRecords = records.filter((r) => r.status === "present").length;
    const lateRecords = records.filter((r) => r.status === "late").length;
    const totalRecords = records.length;
    const averageAttendance = Math.round(((presentRecords + lateRecords) / totalRecords) * 100);

    // Calcul de la ponctualité (présents à l'heure / présents totaux)
    const punctuality = presentRecords + lateRecords > 0 
      ? Math.round((presentRecords / (presentRecords + lateRecords)) * 100)
      : 0;

    // Étudiants uniques
    const uniqueStudents = new Set(records.map((r) => r.studentId));
    const totalStudents = uniqueStudents.size;

    // Taux d'alerte (absents)
    const absentRecords = records.filter((r) => r.status === "absent").length;
    const alertRate = Math.round((absentRecords / totalRecords) * 100);

    // Sessions et heures
    const totalSessions = courses.length;
    const totalHours = totalSessions * 2; // Estimation 2h par cours

    // Phone data
    const phoneAlerts = detections.length;
    const approvedPermissions = permissions.filter((p) => p.status === "approved").length;

    setMetrics({
      averageAttendance,
      punctuality,
      totalStudents,
      alertRate,
      totalSessions,
      totalHours,
      phoneAlerts,
      approvedPermissions,
    });

    // Calculer les tendances hebdomadaires (4 dernières semaines)
    const weeksData = [];
    for (let i = 3; i >= 0; i--) {
      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - (i * 7 + 7));
      const weekEnd = new Date();
      weekEnd.setDate(weekEnd.getDate() - (i * 7));

      const weekRecords = records.filter((r) => {
        const recordDate = new Date(r.date);
        return recordDate >= weekStart && recordDate < weekEnd;
      });

      const weekPresent = weekRecords.filter((r) => r.status === "present").length;
      const weekLate = weekRecords.filter((r) => r.status === "late").length;
      const weekTotal = weekRecords.length;

      const weekAttendance = weekTotal > 0 ? Math.round(((weekPresent + weekLate) / weekTotal) * 100) : 0;
      const weekPunctuality = weekPresent + weekLate > 0 ? Math.round((weekPresent / (weekPresent + weekLate)) * 100) : 0;

      weeksData.push({
        week: `Sem ${4 - i}`,
        attendance: weekAttendance,
        punctuality: weekPunctuality,
      });
    }
    setWeeklyTrendData(weeksData);

    // Comparaison par cours
    const courseData = courses.map((course) => {
      const courseRecords = records.filter((r) => r.courseId === course.id);
      const coursePresent = courseRecords.filter((r) => r.status === "present" || r.status === "late").length;
      const courseTotal = courseRecords.length;
      const courseAttendance = courseTotal > 0 ? Math.round((coursePresent / courseTotal) * 100) : 0;

      return {
        course: course.name || "Sans nom",
        attendance: courseAttendance,
      };
    });
    setCourseComparisonData(courseData);

    // Distribution des étudiants par performance
    const studentPerformances = new Map<string, { present: number; total: number }>();
    records.forEach((r) => {
      const current = studentPerformances.get(r.studentId) || { present: 0, total: 0 };
      current.total += 1;
      if (r.status === "present" || r.status === "late") {
        current.present += 1;
      }
      studentPerformances.set(r.studentId, current);
    });

    let excellent = 0;
    let good = 0;
    let average = 0;
    let poor = 0;

    studentPerformances.forEach((perf) => {
      const rate = (perf.present / perf.total) * 100;
      if (rate > 90) excellent++;
      else if (rate >= 75) good++;
      else if (rate >= 60) average++;
      else poor++;
    });

    setAttendanceDistribution([
      { name: "Excellente (>90%)", value: excellent, color: "#10B981" },
      { name: "Bonne (75-90%)", value: good, color: "#60A5FA" },
      { name: "Moyenne (60-75%)", value: average, color: "#F59E0B" },
      { name: "Faible (<60%)", value: poor, color: "#EF4444" },
    ]);

    // Top 5 étudiants
    const studentStats = Array.from(studentPerformances.entries()).map(([studentId, perf]) => {
      const student = students.find((s) => s.id === studentId);
      const attendanceRate = Math.round((perf.present / perf.total) * 100);
      return {
        studentId,
        name: student ? `${student.firstName} ${student.lastName}` : "Étudiant inconnu",
        attendance: attendanceRate,
      };
    });

    const sortedStudents = studentStats
      .sort((a, b) => b.attendance - a.attendance)
      .slice(0, 5)
      .map((s, index) => ({
        rank: index + 1,
        name: s.name,
        attendance: s.attendance,
      }));

    setTopStudents(sortedStudents);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] flex flex-col pb-24">
        <div className="bg-white border-b border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <button
              onClick={onBack}
              className="flex items-center text-[#6B7280] hover:text-[#1F2937]"
            >
              <ArrowLeft className="h-5 w-5 mr-2" />
              Retour
            </button>
            <h2 className="text-[#1F2937]">Rapports</h2>
            <div className="w-10" />
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="h-12 w-12 text-[#2563EB] animate-spin mx-auto mb-4" />
            <p className="text-[#6B7280]">Chargement des rapports...</p>
          </div>
        </div>
      </div>
    );
  }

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
          <h2 className="text-[#1F2937]">Rapports</h2>
          <Button variant="ghost" size="sm">
            <Download className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-4">
        {attendanceRecords.length === 0 ? (
          <div className="max-w-2xl mx-auto">
            <Card className="p-8 rounded-xl text-center">
              <Calendar className="h-12 w-12 text-[#6B7280] mx-auto mb-3" />
              <h3 className="text-[#1F2937] mb-2">
                Aucune donnée de présence
              </h3>
              <p className="text-[#6B7280] text-sm">
                Les rapports seront disponibles une fois que les étudiants auront commencé à marquer leur présence dans vos cours.
              </p>
            </Card>
          </div>
        ) : (
          <div className="space-y-4 max-w-2xl mx-auto">
          {/* Period Selector */}
          <Card className="p-4 rounded-xl">
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-[#6B7280]" />
              <Select defaultValue="month">
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="Sélectionner la période" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="week">
                    Cette semaine
                  </SelectItem>
                  <SelectItem value="month">Ce mois</SelectItem>
                  <SelectItem value="quarter">
                    Ce trimestre
                  </SelectItem>
                  <SelectItem value="year">
                    Cette année
                  </SelectItem>
                  <SelectItem value="custom">
                    Personnalisé
                  </SelectItem>
                </SelectContent>
              </Select>
              <Button className="bg-[#2563EB] hover:bg-[#1E40AF] rounded-lg">
                <Download className="h-4 w-4 mr-2" />
                Exporter
              </Button>
            </div>
          </Card>

          {/* Key Metrics */}
          <div className="grid grid-cols-2 gap-3">
            <Card className="p-4 rounded-xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[#6B7280] text-sm">
                  Présence moyenne
                </span>
                {metrics.averageAttendance >= 80 ? (
                  <TrendingUp className="h-4 w-4 text-[#10B981]" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-[#EF4444]" />
                )}
              </div>
              <p className="text-[#1F2937] text-2xl mb-1">
                {metrics.averageAttendance}%
              </p>
              <p className="text-[#6B7280] text-sm">
                {attendanceRecords.length} présences
              </p>
            </Card>

            <Card className="p-4 rounded-xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[#6B7280] text-sm">
                  Ponctualité
                </span>
                {metrics.punctuality >= 75 ? (
                  <TrendingUp className="h-4 w-4 text-[#10B981]" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-[#EF4444]" />
                )}
              </div>
              <p className="text-[#1F2937] text-2xl mb-1">
                {metrics.punctuality}%
              </p>
              <p className="text-[#6B7280] text-sm">
                À l'heure
              </p>
            </Card>

            <Card className="p-4 rounded-xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[#6B7280] text-sm">
                  Total étudiants
                </span>
                <Users className="h-4 w-4 text-[#2563EB]" />
              </div>
              <p className="text-[#1F2937] text-2xl mb-1">
                {metrics.totalStudents}
              </p>
              <p className="text-[#6B7280] text-sm">
                {courses.length} cours
              </p>
            </Card>

            <Card className="p-4 rounded-xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[#6B7280] text-sm">
                  Taux d'absence
                </span>
                {metrics.alertRate <= 15 ? (
                  <TrendingDown className="h-4 w-4 text-[#10B981]" />
                ) : (
                  <TrendingUp className="h-4 w-4 text-[#EF4444]" />
                )}
              </div>
              <p className="text-[#1F2937] text-2xl mb-1">
                {metrics.alertRate}%
              </p>
              <p className="text-[#6B7280] text-sm">
                Absences
              </p>
            </Card>
          </div>

          {/* Trends Chart */}
          <Card className="p-4 rounded-xl">
            <h3 className="text-[#1F2937] mb-4">
              Évolution mensuelle
            </h3>
            {weeklyTrendData.length === 0 || weeklyTrendData.every(w => w.attendance === 0) ? (
              <div className="h-[250px] flex items-center justify-center">
                <p className="text-[#6B7280] text-sm">Pas encore de données d'évolution</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={weeklyTrendData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#E5E7EB"
                  />
                  <XAxis dataKey="week" stroke="#6B7280" />
                  <YAxis stroke="#6B7280" />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="attendance"
                    name="Présence %"
                    stroke="#2563EB"
                    strokeWidth={2}
                    dot={{ fill: "#2563EB", r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="punctuality"
                    name="Ponctualité %"
                    stroke="#10B981"
                    strokeWidth={2}
                    dot={{ fill: "#10B981", r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </Card>

          {/* Course Comparison */}
          <Card className="p-4 rounded-xl">
            <h3 className="text-[#1F2937] mb-4">
              Comparaison par cours
            </h3>
            {courseComparisonData.length === 0 ? (
              <div className="h-[250px] flex items-center justify-center">
                <p className="text-[#6B7280] text-sm">Créez des cours pour voir les statistiques</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={courseComparisonData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#E5E7EB"
                  />
                  <XAxis dataKey="course" stroke="#6B7280" />
                  <YAxis stroke="#6B7280" />
                  <Tooltip />
                  <Bar
                    dataKey="attendance"
                    name="Taux de présence %"
                    fill="#2563EB"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </Card>

          {/* Distribution Chart */}
          <Card className="p-4 rounded-xl">
            <h3 className="text-[#1F2937] mb-4">
              Distribution des étudiants
            </h3>
            {attendanceDistribution.every(d => d.value === 0) ? (
              <div className="h-[250px] flex items-center justify-center">
                <p className="text-[#6B7280] text-sm">Aucune donnée de distribution disponible</p>
              </div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={attendanceDistribution}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) =>
                        `${((percent || 0) * 100).toFixed(0)}%`
                      }
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {attendanceDistribution.map(
                        (entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.color}
                          />
                        ),
                      )}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="grid grid-cols-2 gap-2 mt-4">
                  {attendanceDistribution.map((item) => (
                    <div
                      key={item.name}
                      className="flex items-center gap-2"
                    >
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-[#6B7280] text-sm">
                        {item.name}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </Card>

          {/* Top Students */}
          <Card className="p-4 rounded-xl">
            <div className="flex items-center gap-2 mb-4">
              <Award className="h-5 w-5 text-[#F59E0B]" />
              <h3 className="text-[#1F2937]">
                Top 5 étudiants
              </h3>
            </div>
            {topStudents.length === 0 ? (
              <div className="text-center py-4">
                <p className="text-[#6B7280] text-sm">
                  Aucun étudiant n'a encore marqué de présence
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {topStudents.map((student) => (
                  <div
                    key={student.rank}
                    className="flex items-center justify-between p-3 bg-[#F9FAFB] rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`
                        w-8 h-8 rounded-full flex items-center justify-center
                        ${
                          student.rank === 1
                            ? "bg-[#F59E0B] text-white"
                            : student.rank === 2
                              ? "bg-[#6B7280] text-white"
                              : student.rank === 3
                                ? "bg-[#92400E] text-white"
                                : "bg-[#E5E7EB] text-[#6B7280]"
                        }
                      `}
                      >
                        <span className="text-sm">
                          {student.rank}
                        </span>
                      </div>
                      <span className="text-[#1F2937]">
                        {student.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[#10B981]">
                        {student.attendance}%
                      </span>
                      <TrendingUp className="h-4 w-4 text-[#10B981]" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Summary */}
          <Card className="p-4 rounded-xl bg-gradient-to-br from-[#2563EB]/5 to-[#60A5FA]/5 border-[#2563EB]/20">
            <h3 className="text-[#1F2937] mb-3">
              Résumé de la période
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#6B7280]">
                  Cours créés
                </span>
                <span className="text-[#1F2937]">{metrics.totalSessions}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6B7280]">
                  Présences enregistrées
                </span>
                <span className="text-[#1F2937]">{attendanceRecords.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6B7280]">
                  Alertes téléphone
                </span>
                <span className={metrics.phoneAlerts > 0 ? "text-[#EF4444]" : "text-[#1F2937]"}>
                  {metrics.phoneAlerts}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6B7280]">
                  Autorisations accordées
                </span>
                <span className="text-[#10B981]">{metrics.approvedPermissions}</span>
              </div>
            </div>
          </Card>
          </div>
        )}
      </div>
    </div>
  );
}
