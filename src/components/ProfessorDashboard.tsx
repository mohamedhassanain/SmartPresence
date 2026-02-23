import { Home, Users, Settings, BookOpen, AlertCircle, TrendingUp, Eye, User } from "lucide-react";

import { Card } from "./ui/card";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "./ui/avatar";
import { Badge } from "./ui/badge";
import {
  type User as UserType,
  type Course,
  type ClassSession,
} from "../types";
import { NotificationCenter } from "./NotificationCenter";
import { useState, useEffect } from "react";

interface ProfessorDashboardProps {
  user: UserType;
  courses: Course[];
  sessions: ClassSession[];
  onNavigate: (
    page:
      | "dashboard"
      | "classes"
      | "monitoring"
      | "monitoring-courses"
      | "global-monitoring"
      | "permissions"
      | "reports"
      | "settings"
      | "profile",
  ) => void;
  onStartMonitoring?: (courseId: string, sessionId: string) => void;
  currentPage: string;
}

export function ProfessorDashboard({
  user,
  courses,
  sessions,
  onNavigate,
  onStartMonitoring,
  currentPage,
}: ProfessorDashboardProps) {
  const [unreadAlerts, setUnreadAlerts] = useState<number | null>(null);

  useEffect(() => {
    console.log("DEBUG ProfessorDashboard: Component mounted or updated.");
  }, []);

  // Debug: log unread alerts changes to help trace sync issues
  useEffect(() => {
    console.debug?.("ProfessorDashboard: unreadAlerts=", unreadAlerts);
  }, [unreadAlerts]);

  let alertsStatusText = "";
  if (unreadAlerts === null) {
    alertsStatusText = "Chargement...";
  } else if (unreadAlerts > 0) {
    alertsStatusText = "En attente";
  } else {
    alertsStatusText = "Aucune alerte";
  }
  const totalStudents = courses.reduce(
    (acc, c) => acc + (c.studentCount || 0),
    0,
  );
  const avgAttendance =
    sessions.length > 0
      ? Math.round(
          (sessions.reduce(
            (acc, s) => {
              const attendance = s.totalStudents > 0 ? s.presentCount / s.totalStudents : 0;
              return acc + attendance;
            },
            0,
          ) /
            sessions.length) *
            100,
        ) || 0
      : 0;

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col max-w-[100vw] overflow-x-hidden w-full h-full">
      {/* Header - Mobile optimized */}
      <div className="bg-white border-b border-gray-200 p-3 sm:p-4 sticky top-0 z-40">
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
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
            <div className="min-w-0 flex-1">
              <h2 className="text-[#1F2937] truncate text-sm sm:text-base">
                Prof. {user.lastName}
              </h2>
              <p className="text-[#6B7280] text-xs sm:text-sm truncate">
                {user.email}
              </p>
            </div>
          </div>
          <div className="flex-shrink-0">
            <NotificationCenter userId={user.id} userRole="professor" onUnreadChange={setUnreadAlerts} />
          </div>
        </div>
      </div>

      {/* Content - Mobile optimized with bottom nav padding */}
      <div className="flex-1 overflow-auto p-3 sm:p-4 pb-20 sm:pb-24">
        <div className="space-y-3 sm:space-y-4 max-w-2xl mx-auto w-full">


          {/* Stats Grid - Mobile optimized */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <Card className="p-3 sm:p-4 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <BookOpen className="h-4 w-4 sm:h-5 sm:w-5 text-[#2563EB]" />
                <span className="text-[#6B7280] text-xs sm:text-sm">
                  Classes
                </span>
              </div>
              <p className="text-[#1F2937] text-xl sm:text-2xl">
                {courses.length}
              </p>
              <p className="text-[#6B7280] text-[10px] sm:text-xs mt-1">
                Cours actifs
              </p>
            </Card>

            <Card className="p-3 sm:p-4 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <Users className="h-4 w-4 sm:h-5 sm:w-5 text-[#10B981]" />
                <span className="text-[#6B7280] text-xs sm:text-sm">
                  Étudiants
                </span>
              </div>
              <p className="text-[#1F2937] text-xl sm:text-2xl">
                {totalStudents}
              </p>
              <p className="text-[#6B7280] text-[10px] sm:text-xs mt-1">
                Au total
              </p>
            </Card>

            <Card className="p-3 sm:p-4 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-[#F59E0B]" />
                <span className="text-[#6B7280] text-xs sm:text-sm">
                  Présence moyenne
                </span>
              </div>
              <p className="text-[#1F2937] text-xl sm:text-2xl">
                {avgAttendance}%
              </p>
              <p className="text-[#6B7280] text-[10px] sm:text-xs mt-1">
                Ce mois
              </p>
            </Card>

            <Card className="p-3 sm:p-4 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 text-[#EF4444]" />
                <span className="text-[#6B7280] text-xs sm:text-sm">
                  Alertes
                </span>
              </div>
              <p className="text-[#1F2937] text-xl sm:text-2xl">
                {unreadAlerts ?? "-"}
              </p>
              <p className="text-[#6B7280] text-[10px] sm:text-xs mt-1">
                {alertsStatusText}
              </p>
            </Card>
          </div>

          {/* Classes List */}
          <Card className="p-4 rounded-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[#1F2937]">Mes classes</h3>
              <button
                onClick={() => onNavigate("classes")}
                className="text-[#2563EB] text-sm hover:underline"
              >
                Voir tout
              </button>
            </div>
            <div className="space-y-3">
              {courses.map((course) => (
                <button
                  key={course.id}
                  type="button"
                  className="w-full text-left flex items-center justify-between p-3 bg-[#F9FAFB] rounded-lg hover:bg-gray-100 cursor-pointer transition-colors"
                  onClick={() => onNavigate("classes")}
                >
                  <div className="flex-1">
                    <h4 className="text-[#1F2937]">
                      {course.name}
                    </h4>
                    <p className="text-[#6B7280] text-sm">
                      {course.schedule}
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge className="bg-[#2563EB]/10 text-[#2563EB]">
                      {course.studentCount} étudiants
                    </Badge>
                  </div>
                </button>
              ))}
            </div>
          </Card>

          {/* Quick Actions */}
          <Card className="p-4 rounded-xl">
            <h3 className="text-[#1F2937] mb-4">
              Accès rapides
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => onNavigate("monitoring-courses")}
                className="p-4 bg-gradient-to-r from-[#2563EB] to-[#1E40AF] text-white rounded-lg hover:shadow-lg transition-all text-left"
              >
                <Eye className="h-6 w-6 mb-2" />
                <p className="text-sm font-medium">
                  Surveillance
                </p>
                <p className="text-xs opacity-90 mt-1">
                  Sessions actives
                </p>
              </button>

              <button
                onClick={() => onNavigate("reports")}
                className="p-4 bg-[#F9FAFB] rounded-lg hover:bg-gray-100 transition-colors text-left"
              >
                <TrendingUp className="h-6 w-6 text-[#10B981] mb-2" />
                <p className="text-[#1F2937] text-sm">
                  Rapports
                </p>
              </button>
              <button
                onClick={() => onNavigate("settings")}
                className="p-4 bg-[#F9FAFB] rounded-lg hover:bg-gray-100 transition-colors text-left"
              >
                <Settings className="h-6 w-6 text-[#6B7280] mb-2" />
                <p className="text-[#1F2937] text-sm">
                  Paramètres
                </p>
              </button>
            </div>
          </Card>
        </div>
      </div>

      {/* Bottom Navigation */}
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
            onClick={() => onNavigate("classes")}
            className={`flex flex-col items-center gap-0.5 flex-1 ${currentPage === "classes" ? "text-[#2563EB]" : "text-[#6B7280]"}`}
          >
            <BookOpen className="h-5 w-5" />
            <span className="text-[10px]">Classes</span>
          </button>
          <button
            onClick={() => onNavigate("monitoring-courses")}
            className={`flex flex-col items-center gap-0.5 flex-1 ${currentPage === "monitoring" || currentPage === "monitoring-courses" || currentPage === "global-monitoring" ? "text-[#2563EB]" : "text-[#6B7280]"}`}
          >
            <Eye className="h-5 w-5" />
            <span className="text-[10px]">Surveillance</span>
          </button>
          <button
            onClick={() => onNavigate("reports")}
            className={`flex flex-col items-center gap-0.5 flex-1 ${currentPage === "reports" ? "text-[#2563EB]" : "text-[#6B7280]"}`}
          >
            <TrendingUp className="h-5 w-5" />
            <span className="text-[10px]">Rapports</span>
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
