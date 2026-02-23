import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from "react-native";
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
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import { type Course, type Session } from "../types/types"; // Assuming Session type is available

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
  const navigation = useNavigation();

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
      <View className="flex-1 bg-[#F9FAFB] items-center justify-center">
        <View className="text-center">
          <ActivityIndicator size="large" color="#2563EB" className="mb-4" />
          <Text className="text-[#6B7280]">Chargement des sessions actives...</Text>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-[#F9FAFB]">
      {/* Header */}
      <View className="bg-white border-b p-3 sticky top-0 z-40">
        <View className="flex-row items-center justify-between max-w-7xl mx-auto">
          <View className="flex-row items-center gap-2">
            <BookOpen className="h-5 w-5 text-[#2563EB]" />
            <Text className="text-lg font-semibold">Surveillance Globale</Text>
          </View>

          <View className="flex-row items-center gap-2">
            <Text className="border border-[#2563EB] text-[#2563EB] px-2.5 py-0.5 rounded-full text-xs font-semibold">
              <Activity className="h-3 w-3 mr-1 animate-pulse" />
              En direct
            </Text>
          </View>
        </View>
      </View>

      <ScrollView className="flex-1 p-3 pb-6">
        <View className="space-y-4 max-w-7xl mx-auto w-full">
          {/* Alerte globale si utilisation téléphone */}
          {globalStats.totalUsingPhone > 0 && (
            <View className="p-4 bg-[#EF4444]/10 border border-[#EF4444] rounded-xl">
              <View className="flex-row items-center gap-3">
                <View className="relative">
                  <Bell className="h-6 w-6 text-[#EF4444]" />
                  <Text className="absolute -top-1 -right-1 h-5 w-5 bg-[#EF4444] rounded-full flex items-center justify-center text-white text-xs">
                    {globalStats.totalUsingPhone}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text className="text-sm">
                    <Text className="font-bold text-[#EF4444]">
                      {globalStats.totalUsingPhone} étudiant
                      {globalStats.totalUsingPhone > 1 ? "s" : ""} utilise
                      {globalStats.totalUsingPhone > 1 ? "nt" : ""} leur
                      téléphone sans autorisation
                    </Text>
                  </Text>
                  <Text className="text-xs text-[#6B7280]">
                    Cliquez sur un cours pour voir les détails et autoriser si
                    nécessaire
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Statistiques globales */}
          <View className="flex-row flex-wrap justify-between gap-3">
            <View className="p-3 rounded-xl bg-white flex-1 shadow-sm">
              <View className="flex-row items-center gap-2 mb-1">
                <BookOpen className="h-4 w-4 text-[#2563EB]" />
                <Text className="text-xs text-[#6B7280]">Cours actifs</Text>
              </View>
              <Text className="text-xl font-bold">{globalStats.totalCourses}</Text>
            </View>

            <View className="p-3 rounded-xl bg-white flex-1 shadow-sm">
              <View className="flex-row items-center gap-2 mb-1">
                <Users className="h-4 w-4 text-[#10B981]" />
                <Text className="text-xs text-[#6B7280]">Étudiants</Text>
              </View>
              <Text className="text-xl font-bold text-[#10B981]">
                {globalStats.totalStudents}
              </Text>
            </View>

            <View className="p-3 rounded-xl bg-white flex-1 shadow-sm">
              <View className="flex-row items-center gap-2 mb-1">
                <AlertTriangle className="h-4 w-4 text-[#EF4444]" />
                <Text className="text-xs text-[#6B7280]">Téléphone</Text>
              </View>
              <Text className="text-xl font-bold text-[#EF4444]">
                {globalStats.totalUsingPhone}
              </Text>
            </View>

            <View className="p-3 rounded-xl bg-white flex-1 shadow-sm">
              <View className="flex-row items-center gap-2 mb-1">
                <Shield className="h-4 w-4 text-[#10B981]" />
                <Text className="text-xs text-[#6B7280]">Autorisés</Text>
              </View>
              <Text className="text-xl font-bold text-[#10B981]">
                {globalStats.totalAllowed}
              </Text>
            </View>
          </View>

          {/* Liste des cours actifs */}
          <View className="p-4 rounded-xl bg-white shadow-sm">
            <Text className="text-lg font-semibold mb-4">
              Cours en session ({sessions.length})
            </Text>

            {sessions.length === 0 ? (
              <View className="text-center py-12 items-center">
                <BookOpen className="h-16 w-16 text-[#6B7280] opacity-50 mx-auto mb-4" />
                <Text className="text-lg mb-2 text-[#1F2937] font-semibold">Aucun cours actif</Text>
                <Text className="text-[#6B7280] mb-4">
                  Aucune session de cours n'est actuellement démarrée
                </Text>
                <TouchableOpacity
                  onPress={() => navigation.navigate("ProfessorDashboard" as never)}
                  className="bg-[#2563EB] rounded-lg h-10 flex items-center justify-center px-4"
                >
                  <Text className="text-white text-base font-medium">Retour au dashboard</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View className="space-y-3">
                {sessions.map((session) => (
                  <TouchableOpacity
                    key={session.sessionId}
                    className="p-4 rounded-xl shadow-sm border-l-4 bg-white"
                    style={{
                      borderLeftColor:
                        session.stats.usingPhone > 0 ? "#EF4444" : "#10B981",
                    }}
                    onPress={() =>
                      navigation.navigate(
                        "ClassMonitoringPage" as never, // Correct route name
                        { professorId: session.professorId, courseId: session.courseId } as never
                      )
                    }
                  >
                    <View className="flex-row items-start justify-between gap-4">
                      {/* Informations du cours */}
                      <View className="flex-1 min-w-0">
                        <View className="flex-row items-center gap-2 mb-2">
                          <Text className="text-base font-semibold truncate">
                            {session.courseName}
                          </Text>
                          {session.stats.usingPhone > 0 && (
                            <Text className="border border-[#EF4444] text-[#EF4444] px-2.5 py-0.5 rounded-full text-xs font-semibold flex-shrink-0">
                              <Bell className="h-3 w-3 mr-1" />
                              Alerte
                            </Text>
                          )}
                        </View>

                        <Text className="text-xs text-[#6B7280] mb-3">
                          {session.professorName}
                        </Text>

                        {/* Statistiques du cours */}
                        <View className="flex-row flex-wrap items-center gap-3">
                          <View className="flex-row items-center gap-1.5">
                            <Clock className="h-4 w-4 text-[#6B7280]" />
                            <Text className="text-xs text-[#6B7280]">
                              {formatTime(session.startTime)} •{" "}
                              {getSessionDuration(session.startTime)}
                            </Text>
                          </View>

                          <View className="flex-row items-center gap-1.5">
                            <Users className="h-4 w-4 text-[#10B981]" />
                            <Text className="text-xs">
                              {session.stats.totalPresent} présent
                              {session.stats.totalPresent > 1 ? "s" : ""}
                            </Text>
                          </View>

                          {session.stats.usingPhone > 0 && (
                            <View className="flex-row items-center gap-1.5">
                              <Smartphone className="h-4 w-4 text-[#EF4444]" />
                              <Text className="text-xs text-[#EF4444]">
                                {session.stats.usingPhone} téléphone
                                {session.stats.usingPhone > 1 ? "s" : ""}
                              </Text>
                            </View>
                          )}

                          {session.stats.phoneAllowed > 0 && (
                            <View className="flex-row items-center gap-1.5">
                              <Shield className="h-4 w-4 text-[#10B981]" />
                              <Text className="text-xs text-[#10B981]">
                                {session.stats.phoneAllowed} autorisé
                                {session.stats.phoneAllowed > 1 ? "s" : ""}
                              </Text>
                            </View>
                          )}
                        </View>
                      </View>

                      {/* Bouton voir détails */}
                      <TouchableOpacity
                        className="flex-shrink-0 p-2"
                        onPress={() =>
                          navigation.navigate(
                            "ClassMonitoringPage" as never, // Correct route name
                            { professorId: session.professorId, courseId: session.courseId } as never
                          )
                        }
                      >
                        <Eye className="h-4 w-4 mr-1 text-[#6B7280]" />
                        <Text className="text-[#6B7280] text-xs">Surveiller</Text>
                        <ChevronRight className="h-4 w-4 text-[#6B7280]" />
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
