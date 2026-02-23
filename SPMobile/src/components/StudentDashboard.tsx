import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import {
  Home,
  BarChart3,
  History,
  User,
  Camera,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
// import { NotificationCenter } from "./NotificationCenter"; // Will need to be adapted for RN

// Placeholder types for now
interface UserType {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatar: string;
  role: string;
}

interface AttendanceRecord {
  id: string;
  date: Date;
  status: "present" | "late" | "absent";
  courseName: string;
  checkInTime?: string;
}

// Placeholder for calculateAttendanceStats
const calculateAttendanceStats = (records: AttendanceRecord[]) => {
  const totalRecords = records.length;
  const presentRecords = records.filter(r => r.status === "present").length;
  const lateRecords = records.filter(r => r.status === "late").length;

  const attendanceRate = totalRecords > 0 ? Math.round((presentRecords / totalRecords) * 100) : 0;
  const punctualityRate = (presentRecords + lateRecords) > 0 ? Math.round((presentRecords / (presentRecords + lateRecords)) * 100) : 0;

  return { attendanceRate, punctualityRate };
};


interface StudentDashboardProps {
  user: UserType;
  attendanceRecords: AttendanceRecord[];
  currentPage: string; // This will be managed by navigation state in RN
}

export function StudentDashboard({
  user,
  attendanceRecords,
  currentPage,
}: StudentDashboardProps) {
  const navigation = useNavigation();
  const stats = calculateAttendanceStats(attendanceRecords);
  const todayRecords = attendanceRecords.filter((r) => {
    const today = new Date();
    return r.date.toDateString() === today.toDateString();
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

  // Check if student is in an active class
  const isInActiveClass = todayRecords.some(
    (r) => r.status === "present",
  );
  const activeCourseName = isInActiveClass
    ? todayRecords[0]?.courseName
    : "";

  const handleNavigate = (page: string) => {
    navigation.navigate(page as never); // Type assertion for now
  };

  return (
    <View className="flex-1 bg-[#F9FAFB]">
      {/* Header - Mobile optimized */}
      <View className="bg-white border-b border-gray-200 p-3 sticky top-0 z-40">
        <View className="flex-row items-center gap-2 max-w-2xl mx-auto">
          {/* Avatar */}
          <View className="h-10 w-10 flex-shrink-0 rounded-full overflow-hidden bg-gray-200 items-center justify-center">
            {user.avatar ? (
              <Text className="text-white">{user.firstName[0]}{user.lastName[0]}</Text>
            ) : (
              <Text className="text-gray-600">{user.firstName[0]}{user.lastName[0]}</Text>
            )}
          </View>
          <View className="flex-1 min-w-0">
            <Text className="text-[#1F2937] text-sm truncate">
              {user.firstName} {user.lastName}
            </Text>
            <Text className="text-[#6B7280] text-xs truncate">
              {user.email}
            </Text>
          </View>
          <View className="flex-shrink-0">
            {/* <NotificationCenter userId={user.id} userRole="student" /> */}
            <Text>🔔</Text> {/* Placeholder for NotificationCenter */}
          </View>
        </View>
      </View>

      {/* Content - Mobile optimized with bottom nav padding */}
      <View className="flex-1 p-3 pb-20">
        <View className="space-y-3 max-w-2xl mx-auto w-full">
          {/* Today's Presence Card - Mobile optimized */}
          <View className="p-4 bg-gradient-to-br from-[#2563EB] to-[#1E40AF] text-white rounded-xl">
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-white text-sm">Présence du jour</Text>
              <Camera className="h-5 w-5 text-white" />
            </View>
            <View className="space-y-2">
              <View className="flex-row items-center justify-between">
                <Text className="text-white text-xs">Cours enregistrés</Text>
                <Text className="text-white text-xl">
                  {todayRecords.length}
                </Text>
              </View>
              <View className="h-2 bg-white/20 rounded-full overflow-hidden">
                <View
                  className="h-full bg-white rounded-full"
                  style={{
                    width: `${(todayRecords.length / 4) * 100}%`,
                  }}
                />
              </View>
            </View>
          </View>

          {/* Statistics Grid - Mobile optimized */}
          <View className="flex-row flex-wrap justify-between gap-3">
            <View className="p-3 rounded-xl bg-white flex-1">
              <View className="flex-row items-center gap-2 mb-2">
                <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                <Text className="text-[#6B7280] text-xs">
                  Assiduité
                </Text>
              </View>
              <Text className="text-[#1F2937] text-xl">
                {stats.attendanceRate}%
              </Text>
              <Text className="text-[#6B7280] text-[10px] mt-1">
                Ce mois
              </Text>
            </View>

            <View className="p-3 rounded-xl bg-white flex-1">
              <View className="flex-row items-center gap-2 mb-2">
                <Clock className="h-4 w-4 text-[#2563EB]" />
                <Text className="text-[#6B7280] text-xs">
                  Ponctualité
                </Text>
              </View>
              <Text className="text-[#1F2937] text-xl">
                {stats.punctualityRate}%
              </Text>
              <Text className="text-[#6B7280] text-[10px] mt-1">
                Ce mois
              </Text>
            </View>
          </View>

          {/* Recent Attendance */}
          <View className="p-4 rounded-xl bg-white">
            <Text className="text-[#1F2937] mb-4">
              Présences récentes
            </Text>
            <View className="space-y-3">
              {attendanceRecords.slice(0, 5).map((record) => (
                <View
                  key={record.id}
                  className="flex-row items-center justify-between p-3 bg-[#F9FAFB] rounded-lg"
                >
                  <View className="flex-row items-center gap-3">
                    {getStatusIcon(record.status)}
                    <View>
                      <Text className="text-[#1F2937] text-sm">
                        {record.courseName}
                      </Text>
                      <Text className="text-[#6B7280] text-xs">
                        {record.date.toLocaleDateString(
                          "fr-FR",
                          { day: "numeric", month: "short" },
                        )}
                        {record.checkInTime &&
                          ` • ${record.checkInTime}`}
                      </Text>
                    </View>
                  </View>
                  <View
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${getStatusColor(record.status)}`}
                  >
                    <Text className={getStatusColor(record.status)}>
                      {getStatusText(record.status)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>
      </View>

      {/* Bottom Navigation - Mobile optimized */}
      <View className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-3 z-50">
        <View className="flex-row justify-around items-center max-w-2xl mx-auto">
          <TouchableOpacity
            onPress={() => handleNavigate("StudentDashboard")}
            className={`flex-col items-center gap-0.5 flex-1 ${currentPage === "dashboard" ? "text-[#2563EB]" : "text-[#6B7280]"}`}
          >
            <Home className="h-5 w-5" />
            <Text className="text-[10px]">Accueil</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleNavigate("AttendanceCamera")}
            className={`flex-col items-center gap-0.5 flex-1 ${currentPage === "attendance" ? "text-[#2563EB]" : "text-[#6B7280]"}`}
          >
            <Camera className="h-5 w-5" />
            <Text className="text-[10px]">Présence</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleNavigate("AttendanceHistory")}
            className={`flex-col items-center gap-0.5 flex-1 ${currentPage === "history" ? "text-[#2563EB]" : "text-[#6B7280]"}`}
          >
            <History className="h-5 w-5" />
            <Text className="text-[10px]">Historique</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleNavigate("StudentStatistics")}
            className={`flex-col items-center gap-0.5 flex-1 ${currentPage === "statistics" ? "text-[#2563EB]" : "text-[#6B7280]"}`}
          >
            <BarChart3 className="h-5 w-5" />
            <Text className="text-[10px]">Stats</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleNavigate("StudentProfile")}
            className={`flex-col items-center gap-0.5 flex-1 ${currentPage === "profile" ? "text-[#2563EB]" : "text-[#6B7280]"}`}
          >
            <User className="h-5 w-5" />
            <Text className="text-[10px]">Profil</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
