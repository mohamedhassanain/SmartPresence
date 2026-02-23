import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { toast } from "sonner";
import {
  createNotification,
  notifySessionStarted,
  notifySessionEnded,
  notifyAttendanceRecorded,
  notifyPermissionRequest,
  notifyPermissionApproved,
  notifyPermissionDenied,
  notifyPhoneUsageDetected,
  notifyAlert,
  notifyWarning,
  notifyInfo,
} from "../lib/notifications";
import type { NotificationType } from "../types";

export function NotificationTester() {
  const navigate = useNavigate();
  const [userId, setUserId] = useState("");
  const [notificationType, setNotificationType] = useState<NotificationType>("info");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSendNotification = async () => {
    if (!userId || !title || !message) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }

    try {
      setIsLoading(true);
      const success = await createNotification({
        userId,
        type: notificationType,
        title,
        message,
        metadata: {},
      });

      if (success) {
        toast.success("Notification envoyée avec succès");
        setTitle("");
        setMessage("");
      } else {
        toast.error("Erreur lors de l'envoi de la notification");
      }
    } catch (error) {
      console.error("Error sending notification:", error);
      toast.error("Erreur lors de l'envoi de la notification");
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickTest = async (type: string) => {
    if (!userId) {
      toast.error("Veuillez entrer un ID utilisateur");
      return;
    }

    setIsLoading(true);
    let success = false;

    try {
      switch (type) {
        case "session_started":
          success = await notifySessionStarted(
            userId,
            "Mathématiques Avancées",
            "course_123"
          );
          break;
        case "session_ended":
          success = await notifySessionEnded(
            userId,
            "Mathématiques Avancées",
            "course_123"
          );
          break;
        case "attendance":
          success = await notifyAttendanceRecorded(
            userId,
            "Mathématiques Avancées",
            "course_123"
          );
          break;
        case "permission_approved":
          success = await notifyPermissionApproved(
            userId,
            "Mathématiques Avancées",
            15
          );
          break;
        case "permission_denied":
          success = await notifyPermissionDenied(
            userId,
            "Mathématiques Avancées"
          );
          break;
        case "phone_detected":
          success = await notifyPhoneUsageDetected(
            userId,
            "Mathématiques Avancées",
            "course_123"
          );
          break;
        case "alert":
          success = await notifyAlert(
            userId,
            "Alerte importante",
            "Ceci est une notification d'alerte de test"
          );
          break;
        case "warning":
          success = await notifyWarning(
            userId,
            "Avertissement",
            "Ceci est une notification d'avertissement de test"
          );
          break;
        default:
          success = await notifyInfo(
            userId,
            "Information",
            "Ceci est une notification d'information de test"
          );
      }

      if (success) {
        toast.success("Notification de test envoyée");
      } else {
        toast.error("Erreur lors de l'envoi de la notification");
      }
    } catch (error) {
      console.error("Error sending test notification:", error);
      toast.error("Erreur lors de l'envoi de la notification");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB]">
      {/* Header */}
      <div className="bg-white border-b border-[#E5E7EB] p-4">
        <div className="flex items-center gap-3 max-w-2xl mx-auto">
          <button
            onClick={() => navigate("/")}
            className="p-2 hover:bg-[#F3F4F6] rounded-lg transition-colors"
          >
            <ArrowLeft className="h-6 w-6 text-[#1F2937]" />
          </button>
          <div>
            <h1 className="text-[#1F2937]">Testeur de Notifications</h1>
            <p className="text-[#6B7280] text-sm">Mode développement</p>
          </div>
        </div>
      </div>

      <div className="p-6 max-w-2xl mx-auto">
        <Card className="p-6">
          <div className="mb-6">
            <h2 className="text-xl text-[#1F2937] mb-2">
              Envoyer des notifications de test
            </h2>
            <p className="text-[#6B7280] text-sm">
              Utilisez cet outil pour tester le système de notifications
            </p>
          </div>

        <div className="space-y-6">
          {/* User ID */}
          <div>
            <Label htmlFor="userId" className="text-[#1F2937]">
              ID Utilisateur
            </Label>
            <Input
              id="userId"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="Entrez l'ID de l'utilisateur"
              className="mt-1"
            />
            <p className="text-xs text-[#6B7280] mt-1">
              L'ID de l'utilisateur qui recevra la notification
            </p>
          </div>

          {/* Quick Tests */}
          <div>
            <Label className="text-[#1F2937] mb-2 block">Tests Rapides</Label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleQuickTest("session_started")}
                disabled={isLoading}
                className="text-[#2563EB] border-[#2563EB]/30 hover:bg-[#2563EB]/10"
              >
                Session démarrée
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleQuickTest("session_ended")}
                disabled={isLoading}
                className="text-[#2563EB] border-[#2563EB]/30 hover:bg-[#2563EB]/10"
              >
                Session terminée
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleQuickTest("attendance")}
                disabled={isLoading}
                className="text-[#10B981] border-[#10B981]/30 hover:bg-[#10B981]/10"
              >
                Présence enregistrée
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleQuickTest("permission_approved")}
                disabled={isLoading}
                className="text-[#10B981] border-[#10B981]/30 hover:bg-[#10B981]/10"
              >
                Permission accordée
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleQuickTest("permission_denied")}
                disabled={isLoading}
                className="text-[#EF4444] border-[#EF4444]/30 hover:bg-[#EF4444]/10"
              >
                Permission refusée
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleQuickTest("phone_detected")}
                disabled={isLoading}
                className="text-[#EF4444] border-[#EF4444]/30 hover:bg-[#EF4444]/10"
              >
                Téléphone détecté
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleQuickTest("alert")}
                disabled={isLoading}
                className="text-[#EF4444] border-[#EF4444]/30 hover:bg-[#EF4444]/10"
              >
                Alerte
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleQuickTest("warning")}
                disabled={isLoading}
                className="text-[#F59E0B] border-[#F59E0B]/30 hover:bg-[#F59E0B]/10"
              >
                Avertissement
              </Button>
            </div>
          </div>

          <div className="border-t border-[#E5E7EB] pt-6">
            <h3 className="text-[#1F2937] mb-4">Notification Personnalisée</h3>

            {/* Notification Type */}
            <div className="mb-4">
              <Label htmlFor="type" className="text-[#1F2937]">
                Type de notification
              </Label>
              <Select
                value={notificationType}
                onValueChange={(value) => setNotificationType(value as NotificationType)}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="info">Information</SelectItem>
                  <SelectItem value="alert">Alerte</SelectItem>
                  <SelectItem value="warning">Avertissement</SelectItem>
                  <SelectItem value="session_started">Session démarrée</SelectItem>
                  <SelectItem value="session_ended">Session terminée</SelectItem>
                  <SelectItem value="attendance_recorded">Présence enregistrée</SelectItem>
                  <SelectItem value="permission_request">Demande de permission</SelectItem>
                  <SelectItem value="permission_approved">Permission accordée</SelectItem>
                  <SelectItem value="permission_denied">Permission refusée</SelectItem>
                  <SelectItem value="phone_usage_detected">Téléphone détecté</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Title */}
            <div className="mb-4">
              <Label htmlFor="title" className="text-[#1F2937]">
                Titre
              </Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Titre de la notification"
                className="mt-1"
              />
            </div>

            {/* Message */}
            <div className="mb-4">
              <Label htmlFor="message" className="text-[#1F2937]">
                Message
              </Label>
              <Textarea
                id="message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Message de la notification"
                className="mt-1"
                rows={3}
              />
            </div>

            <Button
              onClick={handleSendNotification}
              disabled={isLoading}
              className="w-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
            >
              {isLoading ? "Envoi en cours..." : "Envoyer la notification"}
            </Button>
          </div>
        </div>
      </Card>

      {/* Documentation rapide */}
      <Card className="p-6 mt-4">
        <h3 className="text-[#1F2937] mb-3">📖 Documentation rapide</h3>
        <div className="space-y-2 text-sm text-[#6B7280]">
          <p>
            <strong className="text-[#1F2937]">Comment tester :</strong>
          </p>
          <ol className="list-decimal list-inside space-y-1 ml-2">
            <li>Connectez-vous en tant qu'étudiant ou professeur</li>
            <li>Notez l'ID utilisateur (visible dans le profil/paramètres)</li>
            <li>Revenez ici et entrez cet ID</li>
            <li>Cliquez sur un bouton de test rapide ou créez une notification personnalisée</li>
            <li>Retournez dans le dashboard pour voir la notification</li>
          </ol>
          <p className="pt-2">
            <strong className="text-[#1F2937]">Astuce :</strong> Les notifications s'actualisent automatiquement toutes les 30 secondes.
          </p>
        </div>
      </Card>
    </div>
    </div>
  );
}
