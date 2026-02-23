import { useState, useEffect } from "react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Alert, AlertDescription } from "./ui/alert";
import { 
  RefreshCw, 
  Plus, 
  Trash2, 
  MapPin, 
  Clock, 
  Users, 
  CheckCircle,
  AlertCircle,
  Loader2
} from "lucide-react";
import { projectId, publicAnonKey } from "../utils/supabase/info";

interface SessionDebuggerProps {
  professorId: string;
  professorName: string;
  courses: any[];
}

export function SessionDebugger({ professorId, professorName, courses }: SessionDebuggerProps) {
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error", text: string } | null>(null);

  // Récupérer toutes les sessions
  const fetchAllSessions = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/sessions`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log("📊 All sessions:", data);
        setSessions(data.sessions || []);
        setMessage({
          type: "success",
          text: `✅ ${data.total || 0} sessions trouvées (${data.active || 0} actives)`
        });
      } else {
        setMessage({
          type: "error",
          text: "❌ Erreur lors de la récupération des sessions"
        });
      }
    } catch (error) {
      console.error("Error fetching sessions:", error);
      setMessage({
        type: "error",
        text: `❌ Erreur: ${error}`
      });
    } finally {
      setLoading(false);
    }
  };

  // Créer une session de test
  const createTestSession = async () => {
    if (courses.length === 0) {
      setMessage({
        type: "error",
        text: "❌ Aucun cours disponible. Créez d'abord un cours."
      });
      return;
    }

    setCreating(true);
    setMessage(null);

    try {
      // Utiliser le premier cours disponible
      const course = courses[0];
      
      // Position GPS de test (Paris - Tour Eiffel)
      const testLocation = {
        latitude: 48.8584,
        longitude: 2.2945
      };

      console.log("🚀 Creating test session:", {
        courseId: course.id,
        courseName: course.name,
        professorId,
        professorName,
        ...testLocation
      });

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/session`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            courseId: course.id,
            courseName: course.name,
            professorId,
            professorName,
            professorLatitude: testLocation.latitude,
            professorLongitude: testLocation.longitude,
            totalStudents: 30,
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log("✅ Session created:", data.session);
        setMessage({
          type: "success",
          text: `✅ Session créée pour "${course.name}"`
        });
        await fetchAllSessions();
      } else {
        const errorData = await response.json();
        setMessage({
          type: "error",
          text: `❌ Erreur: ${errorData.error}`
        });
      }
    } catch (error) {
      console.error("Error creating test session:", error);
      setMessage({
        type: "error",
        text: `❌ Erreur: ${error}`
      });
    } finally {
      setCreating(false);
    }
  };

  // Supprimer une session
  const deleteSession = async (sessionId: string) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/session/${sessionId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (response.ok) {
        setMessage({
          type: "success",
          text: "✅ Session supprimée"
        });
        await fetchAllSessions();
      } else {
        setMessage({
          type: "error",
          text: "❌ Erreur lors de la suppression"
        });
      }
    } catch (error) {
      console.error("Error deleting session:", error);
      setMessage({
        type: "error",
        text: `❌ Erreur: ${error}`
      });
    }
  };

  // Charger les sessions au montage
  useEffect(() => {
    fetchAllSessions();
  }, []);

  return (
    <div className="min-h-screen bg-[#F9FAFB] p-4">
      <Card className="p-6 max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-[#1F2937] text-xl mb-1">🔧 Débogueur de Sessions</h2>
            <p className="text-[#6B7280] text-sm">
              Outil de test pour créer et gérer les sessions
            </p>
          </div>
          <Button
            onClick={fetchAllSessions}
            variant="outline"
            size="sm"
            disabled={loading}
            className="rounded-lg"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
          </Button>
        </div>

        {/* Message de statut */}
        {message && (
          <Alert className={`mb-4 ${message.type === "success" ? "bg-[#ECFDF5]" : "bg-[#FEE2E2]"}`}>
            <AlertDescription className="text-sm">
              {message.text}
            </AlertDescription>
          </Alert>
        )}

        {/* Bouton créer session de test */}
        <div className="mb-6">
          <Button
            onClick={createTestSession}
            disabled={creating || courses.length === 0}
            className="w-full bg-[#2563EB] hover:bg-[#1E40AF] rounded-lg"
          >
            {creating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Création en cours...
              </>
            ) : (
              <>
                <Plus className="h-4 w-4 mr-2" />
                Créer une Session de Test
              </>
            )}
          </Button>
          {courses.length === 0 && (
            <p className="text-[#EF4444] text-xs mt-2 text-center">
              Créez d'abord un cours dans "Gestion des Cours"
            </p>
          )}
        </div>

        {/* Liste des sessions */}
        <div className="space-y-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-[#1F2937]">
              Sessions ({sessions.length})
            </h3>
            <div className="flex gap-2">
              <Badge variant="outline" className="bg-[#ECFDF5] text-[#10B981] border-[#10B981]/30">
                {sessions.filter(s => s.isActive).length} Actives
              </Badge>
              <Badge variant="outline" className="bg-[#F3F4F6] text-[#6B7280] border-[#6B7280]/30">
                {sessions.filter(s => !s.isActive).length} Terminées
              </Badge>
            </div>
          </div>

          {sessions.length === 0 ? (
            <div className="text-center py-8 text-[#6B7280]">
              <AlertCircle className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>Aucune session trouvée</p>
              <p className="text-xs mt-1">Créez une session de test ci-dessus</p>
            </div>
          ) : (
            sessions.map((session) => (
              <Card key={session.id} className="p-4 border-l-4" style={{
                borderLeftColor: session.isActive ? "#10B981" : "#6B7280"
              }}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h4 className="text-[#1F2937]">{session.courseName}</h4>
                      <Badge 
                        variant="outline"
                        className={session.isActive 
                          ? "bg-[#ECFDF5] text-[#10B981] border-[#10B981]/30" 
                          : "bg-[#F3F4F6] text-[#6B7280] border-[#6B7280]/30"
                        }
                      >
                        {session.isActive ? "Active" : "Terminée"}
                      </Badge>
                    </div>

                    <div className="space-y-1 text-sm text-[#6B7280]">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        {session.professorName}
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        {new Date(session.startTime).toLocaleString("fr-FR")}
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4" />
                        GPS: ({session.professorLatitude?.toFixed(4)}, {session.professorLongitude?.toFixed(4)})
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4" />
                        {session.presentCount || 0} / {session.totalStudents || 0} présents
                      </div>
                    </div>
                  </div>

                  <Button
                    onClick={() => deleteSession(session.id)}
                    variant="ghost"
                    size="sm"
                    className="text-[#EF4444] hover:bg-[#FEE2E2] rounded-lg"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <div className="mt-3 pt-3 border-t border-gray-200">
                  <p className="text-xs text-[#6B7280] font-mono break-all">
                    ID: {session.id}
                  </p>
                  <p className="text-xs text-[#6B7280] font-mono break-all">
                    Course ID: {session.courseId}
                  </p>
                </div>
              </Card>
            ))
          )}
        </div>

        {/* Instructions */}
        <div className="mt-6 p-4 bg-[#EFF6FF] rounded-lg border border-[#2563EB]/20">
          <h4 className="text-[#1F2937] text-sm mb-2">💡 Comment utiliser</h4>
          <ol className="text-[#6B7280] text-xs space-y-1 list-decimal list-inside">
            <li>Créez une session de test avec le bouton ci-dessus</li>
            <li>Retournez au dashboard professeur</li>
            <li>Cliquez sur "Surveiller" dans la session active</li>
            <li>L'écran de surveillance devrait s'afficher correctement</li>
          </ol>
        </div>
      </Card>
    </div>
  );
}
