import { useState, useEffect } from "react";
import {
  Users,
  Smartphone,
  AlertTriangle,
  Shield,
  Activity,
  Clock,
  BookOpen,
  Bell,
  Eye,
  ChevronRight,
} from "lucide-react";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import { useNavigate } from "react-router-dom";

interface SessionStats {
  sessionId: string;
  courseId: string;
  courseName: string;
  professorId: string;
  professorName: string;
  startTime: string;
  stats: {
    totalPresent: number;
    usingPhone: number;
    phoneAllowed: number;
  };
}

export function GlobalClassMonitoring() {
  const [sessions, setSessions] = useState<SessionStats[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchActiveSessions();
    const interval = setInterval(fetchActiveSessions, 5000); // Refresh every 5s
    return () => clearInterval(interval);
  }, []);

  const fetchActiveSessions = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/sessions/active/all`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setSessions(data.sessions || []);
      }
    } catch (error) {
      console.error("Erreur chargement sessions actives:", error);
    } finally {
      setLoading(false);
    }
  };

  // Calculer les statistiques globales
  const globalStats = sessions.reduce(
    (acc, session) => ({
      totalCourses: acc.totalCourses + 1,
      totalStudents: acc.totalStudents + session.stats.totalPresent,
      totalUsingPhone: acc.totalUsingPhone + session.stats.usingPhone,
      totalAllowed: acc.totalAllowed + session.stats.phoneAllowed,
    }),
    {
      totalCourses: 0,
      totalStudents: 0,
      totalUsingPhone: 0,
      totalAllowed: 0,
    }
  );

  const formatTime = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getSessionDuration = (startTime: string) => {
    const start = new Date(startTime);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - start.getTime()) / 60000);
    
    if (diffMinutes < 60) {
      return `${diffMinutes} min`;
    }
    const hours = Math.floor(diffMinutes / 60);
    const minutes = diffMinutes % 60;
    return `${hours}h ${minutes}m`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] flex flex-col max-w-[100vw] overflow-x-hidden">
        <header className="bg-white border-b p-3 sm:p-4 sticky top-0 z-40">
          <div className="flex items-center gap-2 sm:gap-3 max-w-7xl mx-auto">
            <BookOpen className="h-5 w-5 sm:h-6 sm:w-6 text-[#2563EB]" />
            <h1 className="text-lg sm:text-xl">Surveillance Globale</h1>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-3 sm:p-4">
          <div className="max-w-7xl mx-auto">
            <Card className="p-6 text-center">
              <Activity className="h-8 w-8 animate-spin mx-auto text-[#2563EB]" />
              <p className="mt-2 text-sm text-[#6B7280]">
                Chargement des sessions actives...
              </p>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col max-w-[100vw] overflow-x-hidden">
      {/* Header */}
      <header className="bg-white border-b p-3 sm:p-4 sticky top-0 z-40">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center gap-2 sm:gap-3">
            <BookOpen className="h-5 w-5 sm:h-6 sm:w-6 text-[#2563EB]" />
            <h1 className="text-lg sm:text-xl">Surveillance Globale</h1>
          </div>

          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="border-[#2563EB] text-[#2563EB]"
            >
              <Activity className="h-3 w-3 mr-1 animate-pulse" />
              En direct
            </Badge>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-auto p-3 sm:p-4 pb-6">
        <div className="space-y-4 max-w-7xl mx-auto">
          {/* Alerte globale si utilisation téléphone */}
          {globalStats.totalUsingPhone > 0 && (
            <Card className="p-4 bg-[#EF4444]/10 border-[#EF4444] animate-pulse">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Bell className="h-6 w-6 text-[#EF4444]" />
                  <span className="absolute -top-1 -right-1 h-5 w-5 bg-[#EF4444] rounded-full flex items-center justify-center text-white text-xs">
                    {globalStats.totalUsingPhone}
                  </span>
                </div>
                <div className="flex-1">
                  <p className="text-sm">
                    <strong className="text-[#EF4444]">
                      {globalStats.totalUsingPhone} étudiant
                      {globalStats.totalUsingPhone > 1 ? "s" : ""} utilise
                      {globalStats.totalUsingPhone > 1 ? "nt" : ""} leur
                      téléphone sans autorisation
                    </strong>
                  </p>
                  <p className="text-xs text-[#6B7280]">
                    Cliquez sur un cours pour voir les détails et autoriser si
                    nécessaire
                  </p>
                </div>
              </div>
            </Card>
          )}

          {/* Statistiques globales */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Card className="p-3 sm:p-4">
              <div className="flex items-center gap-2 mb-1">
                <BookOpen className="h-4 w-4 text-[#2563EB]" />
                <span className="text-xs text-[#6B7280]">Cours actifs</span>
              </div>
              <p className="text-xl sm:text-2xl">{globalStats.totalCourses}</p>
            </Card>

            <Card className="p-3 sm:p-4">
              <div className="flex items-center gap-2 mb-1">
                <Users className="h-4 w-4 text-[#10B981]" />
                <span className="text-xs text-[#6B7280]">Étudiants</span>
              </div>
              <p className="text-xl sm:text-2xl text-[#10B981]">
                {globalStats.totalStudents}
              </p>
            </Card>

            <Card className="p-3 sm:p-4">
              <div className="flex items-center gap-2 mb-1">
                <AlertTriangle className="h-4 w-4 text-[#EF4444]" />
                <span className="text-xs text-[#6B7280]">Téléphone</span>
              </div>
              <p className="text-xl sm:text-2xl text-[#EF4444]">
                {globalStats.totalUsingPhone}
              </p>
            </Card>

            <Card className="p-3 sm:p-4">
              <div className="flex items-center gap-2 mb-1">
                <Shield className="h-4 w-4 text-[#10B981]" />
                <span className="text-xs text-[#6B7280]">Autorisés</span>
              </div>
              <p className="text-xl sm:text-2xl text-[#10B981]">
                {globalStats.totalAllowed}
              </p>
            </Card>
          </div>

          {/* Liste des cours actifs */}
          <Card className="p-4">
            <h2 className="text-lg mb-4">
              Cours en session ({sessions.length})
            </h2>

            {sessions.length === 0 ? (
              <div className="text-center py-12">
                <BookOpen className="h-16 w-16 mx-auto mb-4 text-[#6B7280] opacity-50" />
                <h3 className="text-lg mb-2">Aucun cours actif</h3>
                <p className="text-[#6B7280] mb-4">
                  Aucune session de cours n'est actuellement démarrée
                </p>
                <Button
                  onClick={() => navigate("/professor-dashboard")}
                  className="bg-[#2563EB] hover:bg-[#1D4ED8]"
                >
                  Retour au dashboard
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {sessions.map((session) => (
                  <Card
                    key={session.sessionId}
                    className="p-4 hover:shadow-md transition-all cursor-pointer border-l-4"
                    style={{
                      borderLeftColor:
                        session.stats.usingPhone > 0 ? "#EF4444" : "#10B981",
                    }}
                    onClick={() =>
                      navigate(
                        `/class-monitoring/${session.professorId}/${session.courseId}`
                      )
                    }
                  >
                    <div className="flex items-start justify-between gap-4">
                      {/* Informations du cours */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-base sm:text-lg truncate">
                            {session.courseName}
                          </h3>
                          {session.stats.usingPhone > 0 && (
                            <Badge
                              variant="outline"
                              className="border-[#EF4444] text-[#EF4444] flex-shrink-0"
                            >
                              <Bell className="h-3 w-3 mr-1" />
                              Alerte
                            </Badge>
                          )}
                        </div>

                        <p className="text-xs sm:text-sm text-[#6B7280] mb-3">
                          {session.professorName}
                        </p>

                        {/* Statistiques du cours */}
                        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                          <div className="flex items-center gap-1.5">
                            <Clock className="h-4 w-4 text-[#6B7280]" />
                            <span className="text-xs sm:text-sm text-[#6B7280]">
                              {formatTime(session.startTime)} •{" "}
                              {getSessionDuration(session.startTime)}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <Users className="h-4 w-4 text-[#10B981]" />
                            <span className="text-xs sm:text-sm">
                              {session.stats.totalPresent} présent
                              {session.stats.totalPresent > 1 ? "s" : ""}
                            </span>
                          </div>

                          {session.stats.usingPhone > 0 && (
                            <div className="flex items-center gap-1.5">
                              <Smartphone className="h-4 w-4 text-[#EF4444]" />
                              <span className="text-xs sm:text-sm text-[#EF4444]">
                                {session.stats.usingPhone} téléphone
                                {session.stats.usingPhone > 1 ? "s" : ""}
                              </span>
                            </div>
                          )}

                          {session.stats.phoneAllowed > 0 && (
                            <div className="flex items-center gap-1.5">
                              <Shield className="h-4 w-4 text-[#10B981]" />
                              <span className="text-xs sm:text-sm text-[#10B981]">
                                {session.stats.phoneAllowed} autorisé
                                {session.stats.phoneAllowed > 1 ? "s" : ""}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Bouton voir détails */}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="flex-shrink-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(
                            `/class-monitoring/${session.professorId}/${session.courseId}`
                          );
                        }}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        <span className="hidden sm:inline">Surveiller</span>
                        <ChevronRight className="h-4 w-4 sm:ml-1" />
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
}
