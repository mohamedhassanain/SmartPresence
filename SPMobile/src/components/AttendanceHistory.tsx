import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import {
  ArrowLeft,
  Filter,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import { Picker } from "@react-native-picker/picker"; // For Select equivalent

import { type AttendanceRecord } from "../types/types"; // Updated import path
import { calculateAttendanceStats } from "../lib/mockData"; // Updated import path
import { projectId, publicAnonKey } from "../utils/supabase/info"; // Updated import path

interface AttendanceHistoryProps {
  attendanceRecords: AttendanceRecord[];
  studentId: string;
}

export function AttendanceHistory({
  attendanceRecords,
  studentId,
}: AttendanceHistoryProps) {
  const navigation = useNavigation();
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
          <Text className="text-[#1F2937] text-lg font-semibold">Historique</Text>
          <View className="w-20" /> {/* Spacer */}
        </View>
      </View>

      {/* Content */}
      <View className="flex-1 p-4">
        <View className="space-y-4 max-w-2xl mx-auto w-full">
          {/* Stats Summary */}
          <View className="p-4 rounded-xl bg-white shadow-sm">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-[#1F2937] text-base font-semibold">
                Assiduité globale
              </Text>
              <Text className="text-[#2563EB] text-2xl font-bold">
                {stats.attendanceRate}%
              </Text>
            </View>
            <View className="flex-row justify-around gap-4 text-center">
              <View className="flex-1 items-center">
                <View className="flex-row items-center justify-center gap-1 mb-1">
                  <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                  <Text className="text-[#6B7280] text-sm">
                    Présent
                  </Text>
                </View>
                <Text className="text-[#1F2937] text-xl font-bold">
                  {stats.present}
                </Text>
              </View>
              <View className="flex-1 items-center">
                <View className="flex-row items-center justify-center gap-1 mb-1">
                  <AlertCircle className="h-4 w-4 text-[#F59E0B]" />
                  <Text className="text-[#6B7280] text-sm">
                    Retard
                  </Text>
                </View>
                <Text className="text-[#1F2937] text-xl font-bold">
                  {stats.late}
                </Text>
              </View>
              <View className="flex-1 items-center">
                <View className="flex-row items-center justify-center gap-1 mb-1">
                  <XCircle className="h-4 w-4 text-[#EF4444]" />
                  <Text className="text-[#6B7280] text-sm">
                    Absent
                  </Text>
                </View>
                <Text className="text-[#1F2937] text-xl font-bold">
                  {stats.absent}
                </Text>
              </View>
            </View>
          </View>

          {/* Filters */}
          <View className="p-4 rounded-xl bg-white shadow-sm">
            <View className="flex-row items-center gap-3">
              <Filter className="h-5 w-5 text-[#6B7280]" />
              <Picker
                selectedValue={selectedCourse}
                onValueChange={(itemValue) => setSelectedCourse(itemValue)}
                style={{ flex: 1, height: 50 }} // Basic styling for Picker
              >
                <Picker.Item label={`Toutes les matières (${uniqueCourses.length})`} value="all" />
                {uniqueCourses.map((courseName) => (
                  <Picker.Item key={courseName} label={courseName} value={courseName} />
                ))}
                {uniqueCourses.length === 0 && (
                  <Picker.Item label="Aucune matière disponible" value="none" enabled={false} />
                )}
              </Picker>
              <Picker
                selectedValue={selectedPeriod}
                onValueChange={(itemValue) => setSelectedPeriod(itemValue)}
                style={{ flex: 1, height: 50 }} // Basic styling for Picker
              >
                <Picker.Item label="Cette semaine" value="week" />
                <Picker.Item label="Ce mois" value="month" />
                <Picker.Item label="Cette année" value="year" />
              </Picker>
            </View>
          </View>

          {/* Attendance List */}
          <View className="space-y-3">
            {uniqueCourses.length === 0 && attendanceRecords.length === 0 ? (
              <View className="p-6 rounded-xl bg-white shadow-sm items-center">
                <Text className="text-[#1F2937] mb-2 text-base font-semibold">
                  Aucune matière disponible
                </Text>
                <Text className="text-[#6B7280] text-sm text-center">
                  Les professeurs n'ont pas encore créé de cours. Consultez l'initialisateur de données pour créer des cours de démonstration.
                </Text>
              </View>
            ) : periodFilteredRecords.length === 0 ? (
              <View className="p-6 rounded-xl bg-white shadow-sm items-center">
                <Text className="text-[#6B7280] text-base">
                  Aucun enregistrement de présence pour cette période
                </Text>
              </View>
            ) : (
              periodFilteredRecords.map((record) => (
              <View key={record.id} className="p-4 rounded-xl bg-white shadow-sm">
                <View className="flex-row items-start justify-between">
                  <View className="flex-row items-start gap-3 flex-1">
                    {getStatusIcon(record.status)}
                    <View className="flex-1">
                      <View className="flex-row items-center justify-between mb-1">
                        <Text className="text-[#1F2937] text-base font-semibold">
                          {record.courseName}
                        </Text>
                        <View
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${getStatusColor(
                            record.status,
                          )}`}
                        >
                          <Text className={getStatusColor(record.status)}>
                            {getStatusText(record.status)}
                          </Text>
                        </View>
                      </View>
                      <Text className="text-[#6B7280] text-sm">
                        {record.date.toLocaleDateString(
                          "fr-FR",
                          {
                            weekday: "long",
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          },
                        )}
                      </Text>
                      {record.checkInTime && (
                        <View className="flex-row items-center gap-4 mt-2">
                          <Text className="text-sm text-[#6B7280]">
                            Arrivée:{" "}
                            <Text className="text-[#1F2937] font-semibold">
                              {record.checkInTime}
                            </Text>
                          </Text>
                          {record.duration && (
                            <Text className="text-sm text-[#6B7280]">
                              Durée:{" "}
                              <Text className="text-[#1F2937] font-semibold">
                                {record.duration} min
                              </Text>
                            </Text>
                          )}
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              </View>
              ))
            )}
          </View>
        </View>
      </View>
    </View>
  );
}
