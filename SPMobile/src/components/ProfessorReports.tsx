import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Alert,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import {
  ArrowLeft,
  Download,
  Calendar,
  TrendingUp,
  TrendingDown,
  Users,
  Award,
  Loader2,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import { projectId, publicAnonKey } from "../utils/supabase/info";

// Placeholder for data processing functions
// import { calculateClassStats, processWeeklyAttendance } from "../lib/dataProcessing";

interface ProfessorReportsProps {
  professorId: string;
}

export function ProfessorReports({
  professorId,
}: ProfessorReportsProps) {
  const navigation = useNavigation();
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
        const phoneDetectionsResponse = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/phone-usage-detections`,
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
        Alert.alert("Erreur", "Erreur lors du chargement des données de rapport.");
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

    const presentRecords = records.filter((r) => r.status === "present").length;
    const lateRecords = records.filter((r) => r.status === "late").length;
    const totalRecords = records.length;
    const averageAttendance = Math.round(((presentRecords + lateRecords) / totalRecords) * 100);

    const punctuality = presentRecords + lateRecords > 0 
      ? Math.round((presentRecords / (presentRecords + lateRecords)) * 100)
      : 0;

    const uniqueStudents = new Set(records.map((r) => r.studentId));
    const totalStudents = uniqueStudents.size;

    const absentRecords = records.filter((r) => r.status === "absent").length;
    const alertRate = Math.round((absentRecords / totalRecords) * 100);

    const totalSessions = courses.length;
    const totalHours = totalSessions * 2; // Estimation 2h par cours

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
      <View className="flex-1 bg-[#F9FAFB] items-center justify-center">
        <View className="text-center">
          <ActivityIndicator size="large" color="#2563EB" className="mb-4" />
          <Text className="text-[#6B7280]">Chargement des rapports...</Text>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-[#F9FAFB]">
      {/* Header */}
      <View className="bg-white border-b border-gray-200 p-4">
        <View className="flex-row items-center justify-between">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="flex-row items-center"
          >
            <ArrowLeft className="h-5 w-5 mr-2 text-[#6B7280]" />
            <Text className="text-[#6B7280] text-base">Retour</Text>
          </TouchableOpacity>
          <Text className="text-[#1F2937] text-lg font-semibold">Rapports</Text>
          <TouchableOpacity onPress={() => Alert.alert("Exporter", "Fonctionnalité d'exportation à implémenter")} className="p-2">
            <Download className="h-5 w-5 text-[#6B7280]" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Content */}
      <ScrollView className="flex-1 p-4">
        {attendanceRecords.length === 0 ? (
          <View className="max-w-2xl mx-auto w-full">
            <View className="p-8 rounded-xl bg-white shadow-sm items-center">
              <Calendar className="h-12 w-12 text-[#6B7280] mx-auto mb-3 opacity-50" />
              <Text className="text-[#1F2937] text-lg font-semibold mb-2">
                Aucune donnée de présence
              </Text>
              <Text className="text-[#6B7280] text-sm text-center">
                Les rapports seront disponibles une fois que les étudiants auront commencé à marquer leur présence dans vos cours.
              </Text>
            </View>
          </View>
        ) : (
          <View className="space-y-4 max-w-2xl mx-auto w-full">
          {/* Period Selector */}
          <View className="p-4 rounded-xl bg-white shadow-sm">
            <View className="flex-row items-center gap-3">
              <Calendar className="h-5 w-5 text-[#6B7280]" />
              <Picker
                selectedValue="month" // Default value
                onValueChange={(itemValue) => console.log("Period selected:", itemValue)}
                style={{ flex: 1, height: 50 }}
              >
                <Picker.Item label="Cette semaine" value="week" />
                <Picker.Item label="Ce mois" value="month" />
                <Picker.Item label="Ce trimestre" value="quarter" />
                <Picker.Item label="Cette année" value="year" />
                <Picker.Item label="Personnalisé" value="custom" />
              </Picker>
              <TouchableOpacity onPress={() => Alert.alert("Exporter", "Fonctionnalité d'exportation à implémenter")} className="bg-[#2563EB] rounded-lg h-10 flex items-center justify-center px-4">
                <Download className="h-4 w-4 mr-2 text-white" />
                <Text className="text-white text-sm font-medium">Exporter</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Key Metrics */}
          <View className="flex-row flex-wrap justify-between gap-3">
            <View className="p-4 rounded-xl bg-white flex-1 shadow-sm">
              <View className="flex-row items-center justify-between mb-2">
                <Text className="text-[#6B7280] text-sm">
                  Présence moyenne
                </Text>
                {metrics.averageAttendance >= 80 ? (
                  <TrendingUp className="h-4 w-4 text-[#10B981]" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-[#EF4444]" />
                )}
              </View>
              <Text className="text-[#1F2937] text-2xl font-bold mb-1">
                {metrics.averageAttendance}%
              </Text>
              <Text className="text-[#6B7280] text-sm">
                {attendanceRecords.length} présences
              </Text>
            </View>

            <View className="p-4 rounded-xl bg-white flex-1 shadow-sm">
              <View className="flex-row items-center justify-between mb-2">
                <Text className="text-[#6B7280] text-sm">
                  Ponctualité
                </Text>
                {metrics.punctuality >= 75 ? (
                  <TrendingUp className="h-4 w-4 text-[#10B981]" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-[#EF4444]" />
                )}
              </View>
              <Text className="text-[#1F2937] text-2xl font-bold mb-1">
                {metrics.punctuality}%
              </Text>
              <Text className="text-[#6B7280] text-sm">
                À l'heure
              </Text>
            </View>

            <View className="p-4 rounded-xl bg-white flex-1 shadow-sm">
              <View className="flex-row items-center justify-between mb-2">
                <Text className="text-[#6B7280] text-sm">
                  Total étudiants
                </Text>
                <Users className="h-4 w-4 text-[#2563EB]" />
              </View>
              <Text className="text-[#1F2937] text-2xl font-bold mb-1">
                {metrics.totalStudents}
              </Text>
              <Text className="text-[#6B7280] text-sm">
                {courses.length} cours
              </Text>
            </View>

            <View className="p-4 rounded-xl bg-white flex-1 shadow-sm">
              <View className="flex-row items-center justify-between mb-2">
                <Text className="text-[#6B7280] text-sm">
                  Taux d'absence
                </Text>
                {metrics.alertRate <= 15 ? (
                  <TrendingDown className="h-4 w-4 text-[#10B981]" />
                ) : (
                  <TrendingUp className="h-4 w-4 text-[#EF4444]" />
                )}
              </View>
              <Text className="text-[#1F2937] text-2xl font-bold mb-1">
                {metrics.alertRate}%
              </Text>
              <Text className="text-[#6B7280] text-sm">
                Absences
              </Text>
            </View>
          </View>

          {/* Trends Chart (Placeholder) */}
          <View className="p-4 rounded-xl bg-white shadow-sm">
            <Text className="text-[#1F2937] text-lg font-semibold mb-4">
              Évolution mensuelle
            </Text>
            {weeklyTrendData.length === 0 || weeklyTrendData.every(w => w.attendance === 0) ? (
              <View className="h-[250px] flex items-center justify-center">
                <Text className="text-[#6B7280] text-sm">Pas encore de données d'évolution</Text>
              </View>
            ) : (
              <View className="h-[250px] flex items-center justify-center bg-gray-100 rounded-md">
                <Text className="text-gray-500">Graphique d'évolution (Placeholder)</Text>
                {weeklyTrendData.map((data, index) => (
                  <Text key={index}>
                    {data.week}: Att:{data.attendance}% Punc:{data.punctuality}%
                  </Text>
                ))}
              </View>
            )}
          </View>

          {/* Course Comparison (Placeholder) */}
          <View className="p-4 rounded-xl bg-white shadow-sm">
            <Text className="text-[#1F2937] text-lg font-semibold mb-4">
              Comparaison par cours
            </Text>
            {courseComparisonData.length === 0 ? (
              <View className="h-[250px] flex items-center justify-center">
                <Text className="text-[#6B7280] text-sm">Créez des cours pour voir les statistiques</Text>
              </View>
            ) : (
              <View className="h-[250px] flex items-center justify-center bg-gray-100 rounded-md">
                <Text className="text-gray-500">Graphique de comparaison (Placeholder)</Text>
                {courseComparisonData.map((data, index) => (
                  <Text key={index}>
                    {data.course}: Att:{data.attendance}%
                  </Text>
                ))}
              </View>
            )}
          </View>

          {/* Distribution Chart (Placeholder) */}
          <View className="p-4 rounded-xl bg-white shadow-sm">
            <Text className="text-[#1F2937] text-lg font-semibold mb-4">
              Distribution des étudiants
            </Text>
            {attendanceDistribution.every(d => d.value === 0) ? (
              <View className="h-[250px] flex items-center justify-center">
                <Text className="text-[#6B7280] text-sm">Aucune donnée de distribution disponible</Text>
              </View>
            ) : (
              <View className="h-[250px] flex items-center justify-center bg-gray-100 rounded-md">
                <Text className="text-gray-500">Graphique de distribution (Placeholder)</Text>
                <View className="flex-row flex-wrap justify-center gap-2 mt-4">
                  {attendanceDistribution.map((item) => (
                    <View
                      key={item.name}
                      className="flex-row items-center gap-2"
                    >
                      <View
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <Text className="text-[#6B7280] text-sm">
                        {item.name}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </View>

          {/* Top Students */}
          <View className="p-4 rounded-xl bg-white shadow-sm">
            <View className="flex-row items-center gap-2 mb-4">
              <Award className="h-5 w-5 text-[#F59E0B]" />
              <Text className="text-[#1F2937] text-lg font-semibold">
                Top 5 étudiants
              </Text>
            </View>
            {topStudents.length === 0 ? (
              <View className="py-4 items-center">
                <Text className="text-[#6B7280] text-sm">
                  Aucun étudiant n'a encore marqué de présence
                </Text>
              </View>
            ) : (
              <View className="space-y-2">
                {topStudents.map((student) => (
                  <View
                    key={student.rank}
                    className="flex-row items-center justify-between p-3 bg-[#F9FAFB] rounded-lg"
                  >
                    <View className="flex-row items-center gap-3">
                      <View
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
                        <Text className="text-sm">
                          {student.rank}
                        </Text>
                      </View>
                      <Text className="text-[#1F2937] text-base">
                        {student.name}
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-2">
                      <Text className="text-[#10B981] text-base">
                        {student.attendance}%
                      </Text>
                      <TrendingUp className="h-4 w-4 text-[#10B981]" />
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Summary */}
          <View className="p-4 rounded-xl bg-white shadow-sm border border-[#2563EB]/20">
            <Text className="text-[#1F2937] text-lg font-semibold mb-3">
              Résumé de la période
            </Text>
            <View className="space-y-2 text-sm">
              <View className="flex-row items-center justify-between">
                <Text className="text-[#6B7280]">
                  Cours créés
                </Text>
                <Text className="text-[#1F2937] text-base">{metrics.totalSessions}</Text>
              </View>
              <View className="flex-row items-center justify-between">
                <Text className="text-[#6B7280]">
                  Présences enregistrées
                </Text>
                <Text className="text-[#1F2937] text-base">{attendanceRecords.length}</Text>
              </View>
              <View className="flex-row items-center justify-between">
                <Text className="text-[#6B7280]">
                  Alertes téléphone
                </Text>
                <Text className={metrics.phoneAlerts > 0 ? "text-[#EF4444] text-base" : "text-[#1F2937] text-base"}>
                  {metrics.phoneAlerts}
                </Text>
              </View>
              <View className="flex-row items-center justify-between">
                <Text className="text-[#6B7280]">
                  Autorisations accordées
                </Text>
                <Text className="text-[#10B981] text-base">{metrics.approvedPermissions}</Text>
              </View>
            </View>
          </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
