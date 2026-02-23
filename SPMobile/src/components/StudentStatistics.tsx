import React from "react";
import { View, Text, TouchableOpacity, ActivityIndicator } from "react-native";
import { ArrowLeft, TrendingUp, CheckCircle2, XCircle, AlertCircle, Clock } from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";

import { type AttendanceRecord } from "../types/types"; // Updated import path
import { calculateAttendanceStats, generateMockClassStats } from "../lib/mockData"; // Using mockData for stats for now
// import { calculateClassStats, processWeeklyAttendance } from "../lib/dataProcessing"; // Will need to be adapted or replaced

interface StudentStatisticsProps {
  attendanceRecords: AttendanceRecord[];
}

export function StudentStatistics({
  attendanceRecords,
}: StudentStatisticsProps) {
  const navigation = useNavigation();
  const stats = calculateAttendanceStats(attendanceRecords);

  // Placeholder for class stats and weekly data
  const { classAverage, studentRanking } = generateMockClassStats(stats.attendanceRate);
  const weeklyData = [
    { day: 'Lun', present: 4, late: 1, absent: 0 },
    { day: 'Mar', present: 5, late: 0, absent: 0 },
    { day: 'Mer', present: 3, late: 2, absent: 0 },
    { day: 'Jeu', present: 4, late: 0, absent: 1 },
    { day: 'Ven', present: 5, late: 0, absent: 0 },
  ];

  const pieData = [
    { name: "Présent", value: stats.present, color: "#10B981" },
    { name: "Retard", value: stats.late, color: "#F59E0B" },
    { name: "Absent", value: stats.absent, color: "#EF4444" },
  ];

  const avgDuration =
    attendanceRecords
      .filter((r) => r.duration)
      .reduce((acc, r) => acc + (r.duration || 0), 0) /
      (attendanceRecords.filter((r) => r.duration).length || 1); // Avoid division by zero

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
          <Text className="text-[#1F2937] text-lg font-semibold">Statistiques</Text>
          <View className="w-20" /> {/* Spacer */}
        </View>
      </View>

      {/* Content */}
      <View className="flex-1 p-4">
        <View className="space-y-4 max-w-2xl mx-auto w-full">
          {/* Key Metrics */}
          <View className="flex-row flex-wrap justify-between gap-4">
            <View className="flex-1 p-4 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#1E40AF]">
              <Text className="text-white/80 text-sm mb-1">
                Taux de présence
              </Text>
              <Text className="text-white text-3xl font-bold">
                {stats.attendanceRate}%
              </Text>
              <View className="flex-row items-center gap-1 mt-2">
                <TrendingUp className="h-4 w-4 text-white" />
                <Text className="text-white text-sm">+5% ce mois</Text>
              </View>
            </View>

            <View className="flex-1 p-4 rounded-xl bg-gradient-to-br from-[#10B981] to-[#059669]">
              <Text className="text-white/80 text-sm mb-1">
                Ponctualité
              </Text>
              <Text className="text-white text-3xl font-bold">
                {stats.punctualityRate}%
              </Text>
              <View className="flex-row items-center gap-1 mt-2">
                <TrendingUp className="h-4 w-4 text-white" />
                <Text className="text-white text-sm">+3% ce mois</Text>
              </View>
            </View>
          </View>

          {/* Pie Chart - Répartition (Placeholder) */}
          <View className="p-4 rounded-xl bg-white shadow-sm">
            <Text className="text-[#1F2937] text-lg font-semibold mb-4">
              Répartition des présences
            </Text>
            <View className="h-48 items-center justify-center bg-gray-100 rounded-md">
              <Text className="text-gray-500">Graphique de répartition (Placeholder)</Text>
              {/* In a real app, integrate a React Native charting library like react-native-chart-kit */}
              {pieData.map((data, index) => (
                <Text key={index} style={{ color: data.color }}>
                  {data.name}: {data.value}
                </Text>
              ))}
            </View>
          </View>

          {/* Bar Chart - Weekly (Placeholder) */}
          <View className="p-4 rounded-xl bg-white shadow-sm">
            <Text className="text-[#1F2937] text-lg font-semibold mb-4">
              Présence hebdomadaire
            </Text>
            <View className="h-48 items-center justify-center bg-gray-100 rounded-md">
              <Text className="text-gray-500">Graphique hebdomadaire (Placeholder)</Text>
              {/* In a real app, integrate a React Native charting library */}
              {weeklyData.map((data, index) => (
                <Text key={index}>
                  {data.day}: P:{data.present} L:{data.late} A:{data.absent}
                </Text>
              ))}
            </View>
          </View>

          {/* Additional Stats */}
          <View className="p-4 rounded-xl bg-white shadow-sm">
            <Text className="text-[#1F2937] text-lg font-semibold mb-4">
              Informations complémentaires
            </Text>
            <View className="space-y-4">
              <View className="flex-row items-center justify-between pb-3 border-b border-gray-200">
                <Text className="text-[#6B7280] text-base">
                  Temps moyen par cours
                </Text>
                <Text className="text-[#1F2937] text-base font-semibold">
                  {Math.round(avgDuration)} min
                </Text>
              </View>
              <View className="flex-row items-center justify-between pb-3 border-b border-gray-200">
                <Text className="text-[#6B7280] text-base">
                  Total de cours
                </Text>
                <Text className="text-[#1F2937] text-base font-semibold">
                  {stats.total}
                </Text>
              </View>
              <View className="flex-row items-center justify-between pb-3 border-b border-gray-200">
                <Text className="text-[#6B7280] text-base">
                  Moyenne de la classe
                </Text>
                <Text className="text-[#1F2937] text-base font-semibold">
                  {classAverage}%
                </Text>
              </View>
              <View className="flex-row items-center justify-between">
                <Text className="text-[#6B7280] text-base">
                  Votre classement
                </Text>
                <Text className="text-[#10B981] text-base font-semibold">
                  {studentRanking}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}
