import { useState, useEffect, useRef } from "react";
import { ArrowLeft, Play, Pause, RotateCcw } from "lucide-react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Switch } from "./ui/switch";
import { toast } from "sonner";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import type { NotificationType } from "../types";

interface NotificationLog {
  id: string;
  timestamp: string;
  type: NotificationType;
  userId: string;
  title: string;
  success: boolean;
}

export function AutoNotificationTester() {
  const [studentId, setStudentId] = useState("");
  const [professorId, setProfessorId] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [interval, setInterval] = useState(10); // secondes
  const [logs, setLogs] = useState<NotificationLog[]>([]);
  const [totalSent, setTotalSent] = useState(0);
  const [totalSuccess, setTotalSuccess] = useState(0);
  const [totalFailed, setTotalFailed] = useState(0);

  // Options de notifications à envoyer
  const [enablePhoneDetection, setEnablePhoneDetection] = useState(true);
  const [enablePermissionRequests, setEnablePermissionRequests] = useState(true);
  const [enableSessionUpdates, setEnableSessionUpdates] = useState(true);
  const [enableAttendance, setEnableAttendance] = useState(true);

  const intervalRef = useRef<number | null>(null);
  const notificationCounter = useRef(0);

  const notificationTemplates = [
    {
      type: "phone_usage_detected" as NotificationType,
      enabled: () => enablePhoneDetection,
      userId: () => professorId,
      getTitle: () => "📱 Utilisation du téléphone détectée",
      getMessage: () => {
        const students = ["Ahmed Benali", "Fatima Zahra", "Omar Idrissi", "Salma Tahiri"];
        const student = students[Math.floor(Math.random() * students.length)];
        const duration = Math.floor(Math.random() * 5) + 1;
        return `${student} utilise son téléphone sans autorisation depuis ${duration}min`;
      },
    },
    {
      type: "permission_request" as NotificationType,
      enabled: () => enablePermissionRequests,
      userId: () => professorId,
      getTitle: () => "📱 Demande d'autorisation téléphone",
      getMessage: () => {
        const students = ["Ahmed Benali", "Fatima Zahra", "Omar Idrissi", "Salma Tahiri"];
        const reasons = ["Urgence familiale", "Problème de santé", "Appel important", "Contact parent"];
        const student = students[Math.floor(Math.random() * students.length)];
        const reason = reasons[Math.floor(Math.random() * reasons.length)];
        return `${student} demande l'autorisation d'utiliser son téléphone: ${reason}`;
      },
    },
    {
      type: "session_started" as NotificationType,
      enabled: () => enableSessionUpdates,
      userId: () => studentId,
      getTitle: () => "🎓 Session démarrée",
      getMessage: () => {
        const courses = ["Mathématiques", "Physique", "Informatique", "Anglais"];
        const course = courses[Math.floor(Math.random() * courses.length)];
        return `La session de ${course} a commencé. Marquez votre présence maintenant !`;
      },
    },
    {
      type: "session_ended" as NotificationType,
      enabled: () => enableSessionUpdates,
      userId: () => studentId,
      getTitle: () => "✅ Session terminée",
      getMessage: () => {
        const courses = ["Mathématiques", "Physique", "Informatique", "Anglais"];
        const course = courses[Math.floor(Math.random() * courses.length)];
        return `La session de ${course} est terminée.`;
      },
    },
    {
      type: "attendance_recorded" as NotificationType,
      enabled: () => enableAttendance,
      userId: () => studentId,
      getTitle: () => "✅ Présence confirmée",
      getMessage: () => {
        const courses = ["Mathématiques", "Physique", "Informatique", "Anglais"];
        const course = courses[Math.floor(Math.random() * courses.length)];
        return `Votre présence au cours de ${course} a été enregistrée avec succès.`;
      },
    },
    {
      type: "permission_approved" as NotificationType,
      enabled: () => enablePermissionRequests,
      userId: () => studentId,
      getTitle: () => "✅ Autorisation accordée",
      getMessage: () => {
        const courses = ["Mathématiques", "Physique", "Informatique", "Anglais"];
        const course = courses[Math.floor(Math.random() * courses.length)];
        return `Votre professeur vous a autorisé à utiliser votre téléphone pendant le cours de ${course}`;
      },
    },
    {
      type: "permission_denied" as NotificationType,
      enabled: () => enablePermissionRequests,
      userId: () => studentId,
      getTitle: () => "❌ Autorisation refusée",
      getMessage: () => {
        const courses = ["Mathématiques", "Physique", "Informatique", "Anglais"];
        const course = courses[Math.floor(Math.random() * courses.length)];
        return `Votre demande d'autorisation pour le cours de ${course} a été refusée.`;
      },
    },
    {
      type: "warning" as NotificationType,
      enabled: () => true,
      userId: () => Math.random() > 0.5 ? studentId : professorId,
      getTitle: () => "⚠️ Avertissement",
      getMessage: () => {
        const warnings = [
          "Assiduité en baisse détectée",
          "Retards fréquents constatés",
          "Absence non justifiée",
          "Comportement suspect détecté",
        ];
        return warnings[Math.floor(Math.random() * warnings.length)];
      },
    },
    {
      type: "alert" as NotificationType,
      enabled: () => true,
      userId: () => Math.random() > 0.5 ? studentId : professorId,
      getTitle: () => "🚨 Alerte",
      getMessage: () => {
        const alerts = [
          "Tentative de fraude détectée",
          "Géolocalisation hors zone",
          "Échec de reconnaissance faciale",
          "Activité suspecte sur le compte",
        ];
        return alerts[Math.floor(Math.random() * alerts.length)];
      },
    },
  ];

  const sendRandomNotification = async () => {
    // Filtrer les templates actifs
    const activeTemplates = notificationTemplates.filter((t) => t.enabled());

    if (activeTemplates.length === 0) {
      console.log("No active notification templates");
      return;
    }

    // Choisir un template aléatoire
    const template = activeTemplates[Math.floor(Math.random() * activeTemplates.length)];
    const userId = template.userId();

    if (!userId) {
      console.log("No userId for template:", template.type);
      return;
    }

    const title = template.getTitle();
    const message = template.getMessage();

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/notification`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            userId,
            type: template.type,
            title,
            message,
            metadata: {
              autoTest: true,
              testNumber: notificationCounter.current++,
            },
          }),
        }
      );

      const success = response.ok;

      // Ajouter au log
      const log: NotificationLog = {
        id: `log_${Date.now()}_${Math.random()}`,
        timestamp: new Date().toLocaleTimeString("fr-FR"),
        type: template.type,
        userId,
        title,
        success,
      };

      setLogs((prev) => [log, ...prev].slice(0, 50)); // Garder les 50 derniers
      setTotalSent((prev) => prev + 1);

      if (success) {
        setTotalSuccess((prev) => prev + 1);
        console.log("✅ Notification envoyée:", title);
      } else {
        setTotalFailed((prev) => prev + 1);
        console.error("❌ Échec d'envoi:", title);
      }
    } catch (error) {
      console.error("Error sending notification:", error);
      setTotalFailed((prev) => prev + 1);

      const log: NotificationLog = {
        id: `log_${Date.now()}_${Math.random()}`,
        timestamp: new Date().toLocaleTimeString("fr-FR"),
        type: template.type,
        userId,
        title,
        success: false,
      };

      setLogs((prev) => [log, ...prev].slice(0, 50));
      setTotalSent((prev) => prev + 1);
    }
  };

  const startAutoSend = () => {
    if (!studentId && !professorId) {
      toast.error("Veuillez entrer au moins un ID utilisateur");
      return;
    }

    setIsRunning(true);
    toast.success(`Envoi automatique démarré (toutes les ${interval}s)`);

    // Envoyer immédiatement la première
    sendRandomNotification();

    // Puis continuer à intervalles réguliers
    intervalRef.current = window.setInterval(() => {
      sendRandomNotification();
    }, interval * 1000);
  };

  const stopAutoSend = () => {
    setIsRunning(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    toast.info("Envoi automatique arrêté");
  };

  const resetStats = () => {
    setLogs([]);
    setTotalSent(0);
    setTotalSuccess(0);
    setTotalFailed(0);
    notificationCounter.current = 0;
    toast.info("Statistiques réinitialisées");
  };

  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const getTypeColor = (type: NotificationType) => {
    switch (type) {
      case "alert":
        return "bg-[#EF4444]/10 text-[#EF4444]";
      case "warning":
        return "bg-[#F59E0B]/10 text-[#F59E0B]";
      case "session_started":
      case "session_ended":
      case "attendance_recorded":
        return "bg-[#2563EB]/10 text-[#2563EB]";
      case "permission_approved":
        return "bg-[#10B981]/10 text-[#10B981]";
      case "permission_denied":
        return "bg-[#EF4444]/10 text-[#EF4444]";
      case "phone_usage_detected":
      case "permission_request":
        return "bg-[#F59E0B]/10 text-[#F59E0B]";
      default:
        return "bg-[#6B7280]/10 text-[#6B7280]";
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <Card className="p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl text-[#1F2937]">
                🔔 Test Automatique de Notifications
              </h1>
              <p className="text-[#6B7280] text-sm mt-1">
                Envoie automatiquement des notifications de test à intervalles réguliers
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => window.history.back()}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Retour
            </Button>
          </div>

          {/* Statistiques */}
          <div className="grid grid-cols-3 gap-4 mt-6">
            <Card className="p-4 bg-[#60A5FA]/10">
              <p className="text-[#6B7280] text-sm">Total envoyées</p>
              <p className="text-3xl text-[#2563EB] mt-1">{totalSent}</p>
            </Card>
            <Card className="p-4 bg-[#10B981]/10">
              <p className="text-[#6B7280] text-sm">Succès</p>
              <p className="text-3xl text-[#10B981] mt-1">{totalSuccess}</p>
            </Card>
            <Card className="p-4 bg-[#EF4444]/10">
              <p className="text-[#6B7280] text-sm">Échecs</p>
              <p className="text-3xl text-[#EF4444] mt-1">{totalFailed}</p>
            </Card>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Configuration */}
          <Card className="p-6">
            <h2 className="text-lg text-[#1F2937] mb-4">⚙️ Configuration</h2>

            <div className="space-y-4">
              {/* IDs Utilisateurs */}
              <div>
                <Label htmlFor="studentId">ID Étudiant</Label>
                <Input
                  id="studentId"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="ex: student_xxx"
                  className="mt-1"
                  disabled={isRunning}
                />
              </div>

              <div>
                <Label htmlFor="professorId">ID Professeur</Label>
                <Input
                  id="professorId"
                  value={professorId}
                  onChange={(e) => setProfessorId(e.target.value)}
                  placeholder="ex: prof_xxx"
                  className="mt-1"
                  disabled={isRunning}
                />
              </div>

              {/* Intervalle */}
              <div>
                <Label htmlFor="interval">
                  Intervalle (secondes) : {interval}s
                </Label>
                <input
                  id="interval"
                  type="range"
                  min="5"
                  max="60"
                  step="5"
                  value={interval}
                  onChange={(e) => setInterval(Number(e.target.value))}
                  className="w-full mt-2"
                  disabled={isRunning}
                />
              </div>

              {/* Types de notifications */}
              <div className="border-t border-[#E5E7EB] pt-4">
                <Label className="mb-3 block">Types de notifications</Label>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[#6B7280]">
                      Détection téléphone
                    </span>
                    <Switch
                      checked={enablePhoneDetection}
                      onCheckedChange={setEnablePhoneDetection}
                      disabled={isRunning}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[#6B7280]">
                      Demandes de permission
                    </span>
                    <Switch
                      checked={enablePermissionRequests}
                      onCheckedChange={setEnablePermissionRequests}
                      disabled={isRunning}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[#6B7280]">
                      Sessions (début/fin)
                    </span>
                    <Switch
                      checked={enableSessionUpdates}
                      onCheckedChange={setEnableSessionUpdates}
                      disabled={isRunning}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[#6B7280]">
                      Présences
                    </span>
                    <Switch
                      checked={enableAttendance}
                      onCheckedChange={setEnableAttendance}
                      disabled={isRunning}
                    />
                  </div>
                </div>
              </div>

              {/* Contrôles */}
              <div className="flex gap-2 pt-4">
                {!isRunning ? (
                  <Button
                    onClick={startAutoSend}
                    className="flex-1 bg-[#10B981] hover:bg-[#059669] gap-2"
                  >
                    <Play className="h-4 w-4" />
                    Démarrer
                  </Button>
                ) : (
                  <Button
                    onClick={stopAutoSend}
                    className="flex-1 bg-[#EF4444] hover:bg-[#DC2626] gap-2"
                  >
                    <Pause className="h-4 w-4" />
                    Arrêter
                  </Button>
                )}
                <Button
                  onClick={resetStats}
                  variant="outline"
                  className="gap-2"
                  disabled={isRunning}
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset
                </Button>
              </div>

              {isRunning && (
                <div className="bg-[#10B981]/10 border border-[#10B981]/30 rounded-lg p-3 text-center">
                  <p className="text-[#047857] text-sm">
                    🔄 Envoi automatique en cours...
                  </p>
                  <p className="text-[#6B7280] text-xs mt-1">
                    Prochaine notification dans ~{interval}s
                  </p>
                </div>
              )}
            </div>
          </Card>

          {/* Logs */}
          <Card className="p-6">
            <h2 className="text-lg text-[#1F2937] mb-4">📜 Journal d'envoi</h2>

            <div className="space-y-2 max-h-[600px] overflow-y-auto">
              {logs.length === 0 ? (
                <div className="text-center text-[#6B7280] py-8">
                  Aucune notification envoyée pour le moment
                </div>
              ) : (
                logs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start gap-3 p-3 bg-[#F9FAFB] rounded-lg border border-[#E5E7EB]"
                  >
                    <div
                      className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${
                        log.success ? "bg-[#10B981]" : "bg-[#EF4444]"
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge className={getTypeColor(log.type)}>
                          {log.type}
                        </Badge>
                        <span className="text-xs text-[#6B7280]">
                          {log.timestamp}
                        </span>
                      </div>
                      <p className="text-sm text-[#1F2937] truncate">
                        {log.title}
                      </p>
                      <p className="text-xs text-[#6B7280] truncate">
                        → {log.userId}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        {/* Instructions */}
        <Card className="p-6 mt-6">
          <h3 className="text-[#1F2937] mb-3">📖 Comment utiliser</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-[#6B7280]">
            <div>
              <p className="text-[#1F2937] mb-2">1️⃣ Configuration</p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>Entrez au moins un ID utilisateur (étudiant ou prof)</li>
                <li>Ajustez l'intervalle d'envoi (5-60 secondes)</li>
                <li>Activez/désactivez les types de notifications</li>
              </ul>
            </div>
            <div>
              <p className="text-[#1F2937] mb-2">2️⃣ Test</p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>Cliquez sur "Démarrer" pour lancer l'envoi automatique</li>
                <li>Les notifications sont envoyées aléatoirement</li>
                <li>Consultez le journal pour voir les envois</li>
                <li>Vérifiez dans le dashboard de l'utilisateur</li>
              </ul>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
