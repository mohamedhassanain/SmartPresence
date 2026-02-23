import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, Image } from "react-native";
import { Home, Users, Settings, BookOpen, AlertCircle, TrendingUp, Eye, User } from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";

import { type User as UserType, type Course, type Session as ClassSession } from "../types/types"; // Using Session as ClassSession
// import { NotificationCenter } from "./NotificationCenter"; // Will need to be adapted for RN

interface ProfessorDashboardProps {
  user: UserType;
  courses: Course[];
  sessions: ClassSession[];
}

export function ProfessorDashboard({
  user,
  courses,
  sessions,
}: ProfessorDashboardProps) {
  const navigation = useNavigation();
  const [unreadAlerts, setUnreadAlerts] = useState<number | null>(null);

  // Debug: log unread alerts changes to help trace sync issues
  useEffect(() => {
    console.debug?.("ProfessorDashboard: unreadAlerts=", unreadAlerts);
  }, [unreadAlerts]);

  let alertsStatusText = "";
  if (unreadAlerts === null) {
    alertsStatusText = "Chargement...";
  } else if (unreadAlerts && unreadAlerts > 0) {
    alertsStatusText = "En attente";
  } else {
    alertsStatusText = "Aucune alerte";
  }
  
  // Calculate total students from courses (assuming each course has a studentCount property)
  // For now, using a placeholder as `studentCount` is not in `types.ts`
  const totalStudents = courses.length > 0 ? courses.length * 30 : 0; // Placeholder: 30 students per course

  const avgAttendance =
    sessions.length > 0
      ? Math.round(
          (sessions.reduce(
            (acc, s) => {
              // Placeholder for totalStudents and presentCount in session
              const attendance = 1; // Simulate 100% attendance for now
              return acc + attendance;
            },
            0,
          ) /
            sessions.length) *
            100,
        ) || 0
      : 0;

  const handleNavigate = (page: string, params?: any) => {
    navigation.navigate(page as never, params as never);
  };

  return (
    <View className="flex-1 bg-[#F9FAFB]">
      {/* Header */}
      <View className="bg-white border-b border-gray-200 p-3 sticky top-0 z-40">
        <View className="flex-row items-center justify-between max-w-2xl mx-auto">
          <View className="flex-row items-center gap-2 min-w-0">
            <View className="h-10 w-10 flex-shrink-0 rounded-full overflow-hidden bg-gray-200 items-center justify-center">
              {user.avatar ? (
                <Image source={{ uri: user.avatar }} className="h-full w-full" />
              ) : (
                <Text className="text-gray-600">{user.firstName[0]}{user.lastName[0]}</Text>
              )}
            </View>
            <View className="min-w-0 flex-1">
              <Text className="text-[#1F2937] text-sm truncate">
                Prof. {user.lastName}
              </Text>
              <Text className="text-[#6B7280] text-xs truncate">
                {user.email}
              </Text>
            </View>
          </View>
          <View className="flex-shrink-0">
            {/* <NotificationCenter userId={user.id} userRole="professor" onUnreadChange={setUnreadAlerts} /> */}
            <Text>🔔 {unreadAlerts ?? ""}</Text> {/* Placeholder for NotificationCenter */}
          </View>
        </View>
      </View>

      {/* Content */}
      <View className="flex-1 p-3 pb-20">
        <View className="space-y-3 max-w-2xl mx-auto w-full">
          {/* Stats Grid */}
          <View className="flex-row flex-wrap justify-between gap-3">
            <View className="p-3 rounded-xl bg-white flex-1 shadow-sm">
              <View className="flex-row items-center gap-2 mb-2">
                <BookOpen className="h-4 w-4 text-[#2563EB]" />
                <Text className="text-[#6B7280] text-xs">
                  Classes
                </Text>
              </View>
              <Text className="text-[#1F2937] text-xl font-bold">
                {courses.length}
              </Text>
              <Text className="text-[#6B7280] text-[10px] mt-1">
                Cours actifs
              </Text>
            </View>

            <View className="p-3 rounded-xl bg-white flex-1 shadow-sm">
              <View className="flex-row items-center gap-2 mb-2">
                <Users className="h-4 w-4 text-[#10B981]" />
                <Text className="text-[#6B7280] text-xs">
                  Étudiants
                </Text>
              </View>
              <Text className="text-[#1F2937] text-xl font-bold">
                {totalStudents}
              </Text>
              <Text className="text-[#6B7280] text-[10px] mt-1">
                Au total
              </Text>
            </View>

            <View className="p-3 rounded-xl bg-white flex-1 shadow-sm">
              <View className="flex-row items-center gap-2 mb-2">
                <TrendingUp className="h-4 w-4 text-[#F59E0B]" />
                <Text className="text-[#6B7280] text-xs">
                  Présence moyenne
                </Text>
              </View>
              <Text className="text-[#1F2937] text-xl font-bold">
                {avgAttendance}%
              </Text>
              <Text className="text-[#6B7280] text-[10px] mt-1">
                Ce mois
              </Text>
            </View>

            <View className="p-3 rounded-xl bg-white flex-1 shadow-sm">
              <View className="flex-row items-center gap-2 mb-2">
                <AlertCircle className="h-4 w-4 text-[#EF4444]" />
                <Text className="text-[#6B7280] text-xs">
                  Alertes
                </Text>
              </View>
              <Text className="text-[#1F2937] text-xl font-bold">
                {unreadAlerts ?? "-"}
              </Text>
              <Text className="text-[#6B7280] text-[10px] mt-1">
                {alertsStatusText}
              </Text>
            </View>
          </View>

          {/* Classes List */}
          <View className="p-4 rounded-xl bg-white shadow-sm">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-[#1F2937] text-lg font-semibold">Mes classes</Text>
              <TouchableOpacity
                onPress={() => handleNavigate("ClassManagement")}
                className="p-2"
              >
                <Text className="text-[#2563EB] text-sm underline">
                  Voir tout
                </Text>
              </TouchableOpacity>
            </View>
            <View className="space-y-3">
              {courses.map((course) => (
                <TouchableOpacity
                  key={course.id}
                  className="w-full flex-row items-center justify-between p-3 bg-[#F9FAFB] rounded-lg"
                  onPress={() => handleNavigate("ClassManagement")}
                >
                  <View className="flex-1">
                    <Text className="text-[#1F2937] text-base font-semibold truncate">
                      {course.name}
                    </Text>
                    <Text className="text-[#6B7280] text-sm">
                      {course.schedule || "Pas d'horaire"}
                    </Text>
                  </View>
                  <View className="text-right">
                    <Text className="px-3 py-1 bg-[#2563EB]/10 text-[#2563EB] rounded-full text-sm font-semibold">
                      {/* {course.studentCount} étudiants */}
                      30 étudiants {/* Placeholder */}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Quick Actions */}
          <View className="p-4 rounded-xl bg-white shadow-sm">
            <Text className="text-[#1F2937] text-lg font-semibold mb-4">
              Accès rapides
            </Text>
            <View className="flex-row flex-wrap justify-between gap-3">
              <TouchableOpacity
                onPress={() => handleNavigate("CourseSelectionForMonitoring")}
                className="flex-1 p-4 bg-gradient-to-r from-[#2563EB] to-[#1E40AF] rounded-lg items-start"
              >
                <Eye className="h-6 w-6 mb-2 text-white" />
                <Text className="text-white text-sm font-medium">
                  Surveillance
                </Text>
                <Text className="text-white text-xs opacity-90 mt-1">
                  Sessions actives
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleNavigate("ProfessorReports")}
                className="flex-1 p-4 bg-[#F9FAFB] rounded-lg items-start shadow-sm"
              >
                <TrendingUp className="h-6 w-6 text-[#10B981] mb-2" />
                <Text className="text-[#1F2937] text-sm font-medium">
                  Rapports
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleNavigate("ProfessorSettings")}
                className="flex-1 p-4 bg-[#F9FAFB] rounded-lg items-start shadow-sm"
              >
                <Settings className="h-6 w-6 text-[#6B7280] mb-2" />
                <Text className="text-[#1F2937] text-sm font-medium">
                  Paramètres
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>

      {/* Bottom Navigation */}
      <View className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-3 z-50">
        <View className="flex-row justify-around items-center max-w-2xl mx-auto">
          <TouchableOpacity
            onPress={() => handleNavigate("ProfessorDashboard")}
            className={`flex-col items-center gap-0.5 flex-1 ${true ? "text-[#2563EB]" : "text-[#6B7280]"}`} // currentPage === "dashboard"
          >
            <Home className="h-5 w-5" />
            <Text className="text-[10px]">Accueil</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleNavigate("ClassManagement")}
            className={`flex-col items-center gap-0.5 flex-1 ${false ? "text-[#2563EB]" : "text-[#6B7280]"}`} // currentPage === "classes"
          >
            <BookOpen className="h-5 w-5" />
            <Text className="text-[10px]">Classes</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleNavigate("CourseSelectionForMonitoring")}
            className={`flex-col items-center gap-0.5 flex-1 ${false ? "text-[#2563EB]" : "text-[#6B7280]"}`} // currentPage === "monitoring" || currentPage === "monitoring-courses" || currentPage === "global-monitoring"
          >
            <Eye className="h-5 w-5" />
            <Text className="text-[10px]">Surveillance</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleNavigate("ProfessorReports")}
            className={`flex-col items-center gap-0.5 flex-1 ${false ? "text-[#2563EB]" : "text-[#6B7280]"}`} // currentPage === "reports"
          >
            <TrendingUp className="h-5 w-5" />
            <Text className="text-[10px]">Rapports</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleNavigate("ProfessorProfile")}
            className={`flex-col items-center gap-0.5 flex-1 ${false ? "text-[#2563EB]" : "text-[#6B7280]"}`} // currentPage === "profile"
          >
            <User className="h-5 w-5" />
            <Text className="text-[10px]">Profil</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
