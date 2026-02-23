import { useState, useEffect, useRef } from "react";
import {
  Smartphone,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Alert, AlertDescription } from "./ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { projectId, publicAnonKey } from "../utils/supabase/info";

interface PhoneUsageDetectorProps {
  studentId: string;
  studentName: string;
  courseId: string;
  courseName: string;
  sessionId: string;
  professorId: string;
  isInClass: boolean;
}

export function PhoneUsageDetector({
  studentId,
  studentName,
  courseId,
  courseName,
  sessionId,
  professorId,
  isInClass,
}: PhoneUsageDetectorProps) {
  const [hasPermission, setHasPermission] = useState(false);
  const [usageDuration, setUsageDuration] = useState(0);
  const [showWarning, setShowWarning] = useState(false);
  const [showPermissionDialog, setShowPermissionDialog] = useState(false);
  const [permissionReason, setPermissionReason] = useState("");
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);
  
  const detectionIntervalRef = useRef<number | null>(null);
  const durationIntervalRef = useRef<number | null>(null);
  const lastNotificationRef = useRef<number>(0);

  // Vérifier si l'étudiant a une autorisation
  useEffect(() => {
    if (!isInClass) return;

    const checkPermission = async () => {
      try {
        const response = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/phone-permission/${studentId}/${courseId}`,
          {
            headers: {
              Authorization: `Bearer ${publicAnonKey}`,
            },
          }
        );

        if (response.ok) {
          const data = await response.json();
          setHasPermission(data.hasPermission);
        }
      } catch (error) {
        console.error("Error checking permission:", error);
      }
    };

    checkPermission();
    // Vérifier toutes les 30 secondes si l'autorisation a été accordée
    const permissionInterval = setInterval(checkPermission, 30000);

    return () => clearInterval(permissionInterval);
  }, [isInClass, studentId, courseId]);

  // Détecter l'utilisation du téléphone
  useEffect(() => {
    if (!isInClass || hasPermission) {
      // Réinitialiser si pas en classe ou si autorisé
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
        durationIntervalRef.current = null;
      }
      setUsageDuration(0);
      return;
    }

    // Démarrer le compteur de durée
    durationIntervalRef.current = window.setInterval(() => {
      setUsageDuration((prev) => prev + 1);
    }, 1000);

    // Détecter l'utilisation active (visibilité, événements tactiles, etc.)
    const checkPhoneUsage = () => {
      const isActivelyUsing = document.visibilityState === "visible";

      if (isActivelyUsing) {
        // Afficher l'avertissement après 30 secondes d'utilisation
        if (usageDuration >= 30 && !showWarning) {
          setShowWarning(true);
        }

        // Envoyer une notification au professeur toutes les 2 minutes
        const now = Date.now();
        if (usageDuration > 0 && usageDuration % 120 === 0 && now - lastNotificationRef.current > 110000) {
          sendDetectionToServer();
          lastNotificationRef.current = now;
        }
      }
    };

    detectionIntervalRef.current = window.setInterval(checkPhoneUsage, 5000);

    return () => {
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
      }
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }
    };
  }, [isInClass, hasPermission, usageDuration, showWarning]);

  const sendDetectionToServer = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/phone-usage-detection`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            studentId,
            studentName,
            courseId,
            courseName,
            sessionId,
            professorId,
            duration: usageDuration,
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        if (data.hasPermission) {
          setHasPermission(true);
          setShowWarning(false);
        }
        console.log("Phone usage detection recorded");
      }
    } catch (error) {
      console.error("Error sending phone usage detection:", error);
    }
  };

  const handleRequestPermission = async () => {
    if (!permissionReason.trim()) return;

    setIsRequestingPermission(true);

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/phone-permission`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            studentId,
            studentName,
            courseId,
            courseName,
            duration: 30, // 30 minutes par défaut
            reason: permissionReason,
            professorId,
            sessionId,
          }),
        }
      );

      if (response.ok) {
        // Créer aussi une notification pour le professeur
        await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/notification`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${publicAnonKey}`,
            },
            body: JSON.stringify({
              userId: professorId,
              type: "permission_request",
              title: "📱 Demande d'autorisation téléphone",
              message: `${studentName} demande l'autorisation d'utiliser son téléphone: ${permissionReason}`,
              metadata: {
                studentId,
                studentName,
                courseId,
                courseName,
                sessionId,
                reason: permissionReason,
              },
            }),
          }
        );

        setShowPermissionDialog(false);
        setShowWarning(false);
        setPermissionReason("");
        
        // Afficher un message de confirmation
        alert("Demande envoyée au professeur");
      }
    } catch (error) {
      console.error("Error requesting permission:", error);
      alert("Erreur lors de l'envoi de la demande");
    } finally {
      setIsRequestingPermission(false);
    }
  };

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}min ${secs}s`;
  };

  if (!isInClass) return null;

  return (
    <>
      {/* Active Permission Indicator */}
      {hasPermission && (
        <Card className="mb-4 p-3 rounded-lg bg-[#10B981]/10 border-[#10B981]/30">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#10B981] flex-shrink-0" />
            <span className="text-[#047857] text-sm">
              ✓ Autorisation accordée pour utiliser votre téléphone
            </span>
          </div>
        </Card>
      )}

      {/* Usage Duration Indicator (for debug - can be removed) */}
      {!hasPermission && usageDuration > 0 && (
        <Card className="mb-4 p-3 rounded-lg bg-[#F59E0B]/10 border-[#F59E0B]/30">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#F59E0B] flex-shrink-0" />
            <span className="text-[#92400E] text-sm">
              Utilisation détectée: {formatDuration(usageDuration)}
            </span>
          </div>
        </Card>
      )}

      {/* Warning Dialog */}
      <Dialog open={showWarning} onOpenChange={setShowWarning}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#F59E0B]">
              <AlertTriangle className="h-5 w-5" />
              Utilisation du téléphone détectée
            </DialogTitle>
            <DialogDescription>
              Nous avons détecté que vous utilisez votre téléphone pendant le
              cours "{courseName}".
            </DialogDescription>
          </DialogHeader>

          <Card className="p-4 rounded-xl bg-[#F59E0B]/10 border-[#F59E0B]/30">
            <div className="flex items-start gap-3">
              <Smartphone className="h-5 w-5 text-[#F59E0B] flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="text-[#92400E] mb-2">
                  L'utilisation non autorisée du téléphone peut :
                </p>
                <ul className="space-y-1 text-[#6B7280]">
                  <li>• Perturber le cours</li>
                  <li>• Affecter votre présence</li>
                  <li>• Être signalée au professeur</li>
                </ul>
                <p className="text-[#92400E] mt-3">
                  Durée d'utilisation: {formatDuration(usageDuration)}
                </p>
              </div>
            </div>
          </Card>

          {usageDuration >= 120 && (
            <Alert className="bg-[#EF4444]/10 border-[#EF4444]/30">
              <AlertTriangle className="h-4 w-4 text-[#EF4444]" />
              <AlertDescription className="text-[#991B1B]">
                Attention : Votre professeur a été notifié de cette utilisation.
              </AlertDescription>
            </Alert>
          )}

          <DialogFooter className="flex-col sm:flex-col gap-2">
            <Button
              onClick={() => {
                setShowWarning(false);
              }}
              className="w-full bg-[#2563EB] hover:bg-[#1E40AF] rounded-lg"
            >
              J'ai compris
            </Button>
            <Button
              onClick={() => {
                setShowWarning(false);
                setShowPermissionDialog(true);
              }}
              variant="outline"
              className="w-full rounded-lg"
            >
              Demander une autorisation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Permission Request Dialog */}
      <Dialog
        open={showPermissionDialog}
        onOpenChange={setShowPermissionDialog}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Demande d'autorisation</DialogTitle>
            <DialogDescription>
              Expliquez pourquoi vous devez utiliser votre téléphone pendant le
              cours.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="text-sm text-[#6B7280] mb-2 block">
                Raison de la demande *
              </label>
              <textarea
                value={permissionReason}
                onChange={(e) => setPermissionReason(e.target.value)}
                placeholder="Ex: Urgence familiale, problème de santé, etc."
                className="w-full min-h-[100px] p-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent resize-none"
              />
            </div>

            <Alert className="bg-[#60A5FA]/10 border-[#60A5FA]/30">
              <AlertDescription className="text-[#1E40AF] text-sm">
                Votre professeur recevra une notification et pourra approuver ou
                refuser votre demande.
              </AlertDescription>
            </Alert>
          </div>

          <DialogFooter>
            <Button
              onClick={() => setShowPermissionDialog(false)}
              variant="outline"
              className="rounded-lg"
              disabled={isRequestingPermission}
            >
              Annuler
            </Button>
            <Button
              onClick={handleRequestPermission}
              disabled={!permissionReason.trim() || isRequestingPermission}
              className="bg-[#2563EB] hover:bg-[#1E40AF] rounded-lg"
            >
              {isRequestingPermission ? "Envoi..." : "Envoyer la demande"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
