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
} from "lucide-react";
import { Card } from "./ui/card";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "./ui/avatar";
import { Badge } from "./ui/badge";
import {
  type User as UserType,
  type AttendanceRecord,
} from "../types";
import { calculateAttendanceStats } from "../lib/mockData";
import { NotificationCenter } from "./NotificationCenter";

interface StudentDashboardProps {
  user: UserType;
  attendanceRecords: AttendanceRecord[];
  onNavigate: (
    page:
      | "dashboard"
      | "attendance"
      | "history"
      | "statistics"
      | "profile",
  ) => void;
  currentPage: string;
}

export function StudentDashboard({
  user,
  attendanceRecords,
  onNavigate,
  currentPage,
}: StudentDashboardProps) {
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

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col max-w-[100vw] overflow-x-hidden">
      {/* Header - Mobile optimized */}
      <div className="bg-white border-b border-gray-200 p-3 sm:p-4 sticky top-0 z-40">
        <div className="flex items-center gap-2 sm:gap-3 max-w-2xl mx-auto">
          <Avatar className="h-10 w-10 sm:h-12 sm:w-12 flex-shrink-0">
            <AvatarImage
              src={user.avatar}
              alt={user.firstName}
            />
            <AvatarFallback>
              {user.firstName[0]}
              {user.lastName[0]}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <h2 className="text-[#1F2937] truncate text-sm sm:text-base">
              {user.firstName} {user.lastName}
            </h2>
            <p className="text-[#6B7280] text-xs sm:text-sm truncate">
              {user.email}
            </p>
          </div>
          <div className="flex-shrink-0">
            <NotificationCenter userId={user.id} userRole="student" />
          </div>
        </div>
      </div>

      {/* Content - Mobile optimized with bottom nav padding */}
      <div className="flex-1 overflow-auto p-3 sm:p-4 pb-20 sm:pb-24">
        <div className="space-y-3 sm:space-y-4 max-w-2xl mx-auto w-full">
          {/* Today's Presence Card - Mobile optimized */}
          <Card className="p-4 sm:p-6 bg-gradient-to-br from-[#2563EB] to-[#1E40AF] text-white rounded-xl border-0">
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <h3 className="text-sm sm:text-base">Présence du jour</h3>
              <Camera className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs sm:text-sm">Cours enregistrés</span>
                <span className="text-xl sm:text-2xl">
                  {todayRecords.length}
                </span>
              </div>
              <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-white rounded-full"
                  style={{
                    width: `${(todayRecords.length / 4) * 100}%`,
                  }}
                />
              </div>
            </div>
          </Card>

          {/* Statistics Grid - Mobile optimized */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <Card className="p-3 sm:p-4 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5 text-[#10B981]" />
                <span className="text-[#6B7280] text-xs sm:text-sm">
                  Assiduité
                </span>
              </div>
              <p className="text-[#1F2937] text-xl sm:text-2xl">
                {stats.attendanceRate}%
              </p>
              <p className="text-[#6B7280] text-[10px] sm:text-xs mt-1">
                Ce mois
              </p>
            </Card>

            <Card className="p-3 sm:p-4 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-[#2563EB]" />
                <span className="text-[#6B7280] text-xs sm:text-sm">
                  Ponctualité
                </span>
              </div>
              <p className="text-[#1F2937] text-xl sm:text-2xl">
                {stats.punctualityRate}%
              </p>
              <p className="text-[#6B7280] text-[10px] sm:text-xs mt-1">
                Ce mois
              </p>
            </Card>
          </div>

          {/* Recent Attendance */}
          <Card className="p-4 rounded-xl">
            <h3 className="text-[#1F2937] mb-4">
              Présences récentes
            </h3>
            <div className="space-y-3">
              {attendanceRecords.slice(0, 5).map((record) => (
                <div
                  key={record.id}
                  className="flex items-center justify-between p-3 bg-[#F9FAFB] rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    {getStatusIcon(record.status)}
                    <div>
                      <p className="text-[#1F2937] text-sm">
                        {record.courseName}
                      </p>
                      <p className="text-[#6B7280] text-xs">
                        {record.date.toLocaleDateString(
                          "fr-FR",
                          { day: "numeric", month: "short" },
                        )}
                        {record.checkInTime &&
                          ` • ${record.checkInTime}`}
                      </p>
                    </div>
                  </div>
                  <Badge
                    className={getStatusColor(record.status)}
                  >
                    {getStatusText(record.status)}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Bottom Navigation - Mobile optimized */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-3 safe-area-bottom z-50">
        <div className="flex justify-around items-center max-w-2xl mx-auto">
          <button
            onClick={() => onNavigate("dashboard")}
            className={`flex flex-col items-center gap-0.5 flex-1 ${currentPage === "dashboard" ? "text-[#2563EB]" : "text-[#6B7280]"}`}
          >
            <Home className="h-5 w-5" />
            <span className="text-[10px]">Accueil</span>
          </button>
          <button
            onClick={() => onNavigate("attendance")}
            className={`flex flex-col items-center gap-0.5 flex-1 ${currentPage === "attendance" ? "text-[#2563EB]" : "text-[#6B7280]"}`}
          >
            <Camera className="h-5 w-5" />
            <span className="text-[10px]">Présence</span>
          </button>
          <button
            onClick={() => onNavigate("history")}
            className={`flex flex-col items-center gap-0.5 flex-1 ${currentPage === "history" ? "text-[#2563EB]" : "text-[#6B7280]"}`}
          >
            <History className="h-5 w-5" />
            <span className="text-[10px]">Historique</span>
          </button>
          <button
            onClick={() => onNavigate("statistics")}
            className={`flex flex-col items-center gap-0.5 flex-1 ${currentPage === "statistics" ? "text-[#2563EB]" : "text-[#6B7280]"}`}
          >
            <BarChart3 className="h-5 w-5" />
            <span className="text-[10px]">Stats</span>
          </button>
          <button
            onClick={() => onNavigate("profile")}
            className={`flex flex-col items-center gap-0.5 flex-1 ${currentPage === "profile" ? "text-[#2563EB]" : "text-[#6B7280]"}`}
          >
            <User className="h-5 w-5" />
            <span className="text-[10px]">Profil</span>
          </button>
        </div>
      </div>
    </div>
  );
}