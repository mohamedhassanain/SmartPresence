import { useState, useEffect, useRef } from "react";
import {
  Users,
  Smartphone,
  CheckCircle,
  AlertTriangle,
  Shield,
  Activity,
  Bell,
  UserX,
  UserCheck,
} from "lucide-react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { toast } from "sonner@2.0.3";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import { notifyProfessorPhoneUsage } from "../lib/notifications";

interface ClassMonitoringProps {
  courseId: string;
  sessionId: string;
  professorId: string;
  courseName: string;
  demoMode?: boolean;
}

interface Student {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  isPresent: boolean;
  usingPhone: boolean;
  phoneAllowed: boolean;
  lastActivity?: string;
}

export function ClassMonitoring({
  courseId,
  sessionId,
  professorId,
  courseName,
  demoMode = false,
}: ClassMonitoringProps) {
  const [presentStudents, setPresentStudents] = useState<Student[]>([]);
  const [absentStudents, setAbsentStudents] = useState<Student[]>([]);
  const [totalEnrolled, setTotalEnrolled] = useState(0);
  const [loading, setLoading] = useState(true);
  const [notifiedStudents, setNotifiedStudents] = useState<Set<string>>(
    new Set()
  );
  const prevPresentStudentsRef = useRef<Student[]>([]);

  // Détection des changements et notifications
  useEffect(() => {
    if (
      presentStudents.length === 0 ||
      prevPresentStudentsRef.current.length === 0
    ) {
      prevPresentStudentsRef.current = presentStudents;
      return;
    }

    // Détecter les nouveaux étudiants utilisant le téléphone sans autorisation
    presentStudents.forEach((student) => {
      const isUsingPhoneUnauthorized =
        student.usingPhone && !student.phoneAllowed;
      const wasNotifiedBefore = notifiedStudents.has(student.id);

      if (isUsingPhoneUnauthorized && !wasNotifiedBefore && !demoMode) {
        // Notification sonner (toast) pour feedback immédiat
        toast.error(`${student.name} utilise son téléphone`, {
          description: `Détecté dans ${courseName}`,
          duration: 10000,
          action: {
            label: "Autoriser",
            onClick: () => allowPhone(student.id),
          },
        });

        // Notification serveur pour historique
        notifyProfessorPhoneUsage(
          professorId,
          student.name,
          student.email,
          courseName,
          courseId,
          sessionId
        );

        // Marquer comme notifié
        setNotifiedStudents((prev) => new Set(prev).add(student.id));

        console.log(
          `🚨 ALERTE: ${student.name} utilise son téléphone sans autorisation`
        );
      }

      // Si l'étudiant arrête d'utiliser ou est autorisé, retirer de la liste
      if (
        (!student.usingPhone || student.phoneAllowed) &&
        wasNotifiedBefore
      ) {
        setNotifiedStudents((prev) => {
          const newSet = new Set(prev);
          newSet.delete(student.id);
          return newSet;
        });
      }
    });

    prevPresentStudentsRef.current = presentStudents;
  }, [
    presentStudents,
    notifiedStudents,
    professorId,
    courseName,
    courseId,
    sessionId,
    demoMode,
  ]);

  useEffect(() => {
    if (!demoMode) {
      fetchStudents();
      const interval = setInterval(fetchStudents, 5000); // Actualiser toutes les 5s
      return () => clearInterval(interval);
    }
  }, [sessionId, demoMode]);

  const fetchStudents = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/session/students/${sessionId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setPresentStudents(data.present || []);
        setAbsentStudents(data.absent || []);
        setTotalEnrolled(data.total || 0);
      }
    } catch (error) {
      console.error("Erreur chargement étudiants:", error);
    } finally {
      setLoading(false);
    }
  };

  const allowPhone = async (studentId: string) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/session/allow-phone`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            sessionId,
            studentId,
          }),
        }
      );

      if (response.ok) {
        toast.success("Téléphone autorisé");
        // Actualiser la liste
        fetchStudents();
      }
    } catch (error) {
      console.error("Erreur autorisation téléphone:", error);
    }
  };

  // Statistiques
  const stats = {
    total: totalEnrolled,
    present: presentStudents.length,
    absent: absentStudents.length,
    usingPhone: presentStudents.filter((s) => s.usingPhone && !s.phoneAllowed)
      .length,
    allowed: presentStudents.filter((s) => s.phoneAllowed).length,
  };

  if (loading) {
    return (
      <Card className="p-6 text-center">
        <Activity className="h-8 w-8 animate-spin mx-auto text-[#2563EB]" />
        <p className="mt-2 text-sm text-[#6B7280]">Chargement...</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Alerte globale si utilisation téléphone non autorisée */}
      {stats.usingPhone > 0 && !demoMode && (
        <Card className="p-4 bg-[#EF4444]/10 border-[#EF4444] animate-pulse">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Bell className="h-6 w-6 text-[#EF4444]" />
              <span className="absolute -top-1 -right-1 h-4 w-4 bg-[#EF4444] rounded-full flex items-center justify-center text-white text-xs">
                {stats.usingPhone}
              </span>
            </div>
            <div className="flex-1">
              <p className="text-sm">
                <strong className="text-[#EF4444]">
                  {stats.usingPhone} étudiant
                  {stats.usingPhone > 1 ? "s" : ""} utilise
                  {stats.usingPhone > 1 ? "nt" : ""} leur téléphone
                </strong>
              </p>
              <p className="text-xs text-[#6B7280]">
                Vous avez été notifié • Cliquez sur "Autoriser" si nécessaire
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Statistiques */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Card className="p-3 sm:p-4">
          <div className="flex items-center gap-2 mb-1">
            <Users className="h-4 w-4 text-[#2563EB]" />
            <span className="text-xs text-[#6B7280]">Inscrits</span>
          </div>
          <p className="text-xl sm:text-2xl">{stats.total}</p>
        </Card>

        <Card className="p-3 sm:p-4">
          <div className="flex items-center gap-2 mb-1">
            <UserCheck className="h-4 w-4 text-[#10B981]" />
            <span className="text-xs text-[#6B7280]">Présents</span>
          </div>
          <p className="text-xl sm:text-2xl text-[#10B981]">
            {stats.present}
          </p>
        </Card>

        <Card className="p-3 sm:p-4">
          <div className="flex items-center gap-2 mb-1">
            <UserX className="h-4 w-4 text-[#F59E0B]" />
            <span className="text-xs text-[#6B7280]">Absents</span>
          </div>
          <p className="text-xl sm:text-2xl text-[#F59E0B]">{stats.absent}</p>
        </Card>

        <Card className="p-3 sm:p-4">
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle className="h-4 w-4 text-[#EF4444]" />
            <span className="text-xs text-[#6B7280]">Téléphone</span>
          </div>
          <p className="text-xl sm:text-2xl text-[#EF4444]">
            {stats.usingPhone}
          </p>
        </Card>

        <Card className="p-3 sm:p-4">
          <div className="flex items-center gap-2 mb-1">
            <Shield className="h-4 w-4 text-[#10B981]" />
            <span className="text-xs text-[#6B7280]">Autorisés</span>
          </div>
          <p className="text-xl sm:text-2xl text-[#10B981]">{stats.allowed}</p>
        </Card>
      </div>

      {/* Liste des étudiants avec onglets */}
      <Card className="p-4">
        <Tabs defaultValue="present" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="present">
              <UserCheck className="h-4 w-4 mr-2" />
              Présents ({stats.present})
            </TabsTrigger>
            <TabsTrigger value="absent">
              <UserX className="h-4 w-4 mr-2" />
              Absents ({stats.absent})
            </TabsTrigger>
          </TabsList>

          {/* Onglet Présents */}
          <TabsContent value="present" className="mt-4">
            {presentStudents.length === 0 ? (
              <div className="text-center py-8">
                <UserX className="h-12 w-12 mx-auto mb-3 text-[#6B7280] opacity-50" />
                <p className="text-sm text-[#6B7280]">
                  Aucun étudiant présent pour le moment
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {presentStudents.map((student) => (
                  <Card
                    key={student.id}
                    className="p-3 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="h-10 w-10 rounded-full bg-[#10B981]/10 flex items-center justify-center flex-shrink-0">
                          <CheckCircle className="h-5 w-5 text-[#10B981]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm truncate">{student.name}</p>
                          <p className="text-xs text-[#6B7280] truncate">
                            {student.email}
                          </p>
                        </div>
                      </div>

                      {/* Badges et actions */}
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {student.usingPhone && (
                          <div className="flex items-center gap-2">
                            {student.phoneAllowed ? (
                              <Badge
                                variant="outline"
                                className="border-[#10B981] text-[#10B981]"
                              >
                                <Shield className="h-3 w-3 mr-1" />
                                Autorisé
                              </Badge>
                            ) : (
                              <>
                                <Badge
                                  variant="outline"
                                  className="border-[#EF4444] text-[#EF4444]"
                                >
                                  <Smartphone className="h-3 w-3 mr-1" />
                                  Téléphone
                                </Badge>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => allowPhone(student.id)}
                                  className="border-[#10B981] text-[#10B981] hover:bg-[#10B981]/10"
                                >
                                  Autoriser
                                </Button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Onglet Absents */}
          <TabsContent value="absent" className="mt-4">
            {absentStudents.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle className="h-12 w-12 mx-auto mb-3 text-[#10B981] opacity-50" />
                <p className="text-sm text-[#10B981]">
                  Tous les étudiants sont présents ! 🎉
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {absentStudents.map((student) => (
                  <Card
                    key={student.id}
                    className="p-3 bg-[#F59E0B]/5 border-[#F59E0B]/20"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-[#F59E0B]/10 flex items-center justify-center flex-shrink-0">
                        <UserX className="h-5 w-5 text-[#F59E0B]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm truncate">{student.name}</p>
                        <p className="text-xs text-[#6B7280] truncate">
                          {student.email}
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className="border-[#F59E0B] text-[#F59E0B] flex-shrink-0"
                      >
                        Absent
                      </Badge>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
}
