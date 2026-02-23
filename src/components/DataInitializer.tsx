import { useState } from "react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { projectId, publicAnonKey } from "../utils/supabase/info";

export function DataInitializer() {
  const [usersStatus, setUsersStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [attendanceStatus, setAttendanceStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [usersMessage, setUsersMessage] = useState("");
  const [attendanceMessage, setAttendanceMessage] = useState("");

  const initializeUsers = async () => {
    setUsersStatus("loading");
    setUsersMessage("");

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/init-demo-users`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      const data = await response.json();

      if (response.ok) {
        setUsersStatus("success");
        setUsersMessage(data.message || "Utilisateurs démo créés avec succès");
      } else {
        setUsersStatus("error");
        setUsersMessage(data.error || "Erreur lors de la création des utilisateurs");
      }
    } catch (error) {
      setUsersStatus("error");
      setUsersMessage("Erreur réseau lors de l'initialisation");
      console.error("Error initializing users:", error);
    }
  };

  const initializeAttendance = async () => {
    setAttendanceStatus("loading");
    setAttendanceMessage("");

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/init-demo-attendance`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      const data = await response.json();

      if (response.ok) {
        setAttendanceStatus("success");
        setAttendanceMessage(data.message || "Données de présence créées avec succès");
      } else {
        setAttendanceStatus("error");
        setAttendanceMessage(data.error || "Erreur lors de la création des présences");
      }
    } catch (error) {
      setAttendanceStatus("error");
      setAttendanceMessage("Erreur réseau lors de l'initialisation");
      console.error("Error initializing attendance:", error);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "loading":
        return <Loader2 className="h-5 w-5 text-[#2563EB] animate-spin" />;
      case "success":
        return <CheckCircle2 className="h-5 w-5 text-[#10B981]" />;
      case "error":
        return <AlertCircle className="h-5 w-5 text-[#EF4444]" />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] p-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl text-[#1F2937] mb-2">
            Initialisation des Données
          </h1>
          <p className="text-[#6B7280]">
            Créez des données de démonstration pour tester l'application
          </p>
        </div>

        {/* Instructions */}
        <Card className="p-6 bg-[#EFF6FF] border-[#2563EB] border-l-4">
          <h3 className="text-[#1F2937] mb-3">📋 Instructions</h3>
          <ol className="space-y-2 text-[#6B7280] text-sm">
            <li>
              <strong>1. Utilisateurs Démo</strong> - Créez des comptes étudiants et
              professeurs de démonstration
            </li>
            <li>
              <strong>2. Cours</strong> - Connectez-vous en tant que professeur et
              créez des cours via l'interface
            </li>
            <li>
              <strong>3. Présences</strong> - Générez automatiquement des
              enregistrements de présence
            </li>
          </ol>
        </Card>

        {/* Step 1: Initialize Users */}
        <Card className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <h3 className="text-[#1F2937] mb-2 flex items-center gap-2">
                Étape 1 : Utilisateurs Démo
                {getStatusIcon(usersStatus)}
              </h3>
              <p className="text-[#6B7280] text-sm mb-3">
                Créer 4 étudiants et 2 professeurs de démonstration
              </p>
              {usersMessage && (
                <p
                  className={`text-sm mb-3 ${
                    usersStatus === "success"
                      ? "text-[#10B981]"
                      : usersStatus === "error"
                        ? "text-[#EF4444]"
                        : "text-[#6B7280]"
                  }`}
                >
                  {usersMessage}
                </p>
              )}
            </div>
          </div>
          <Button
            onClick={initializeUsers}
            disabled={usersStatus === "loading"}
            className="bg-[#2563EB] hover:bg-[#1E40AF] text-white"
          >
            {usersStatus === "loading" ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Création en cours...
              </>
            ) : (
              "Créer les utilisateurs"
            )}
          </Button>

          {usersStatus === "success" && (
            <div className="mt-4 p-4 bg-[#F0FDF4] rounded-lg border border-[#10B981]/20">
              <p className="text-[#10B981] text-sm mb-2">
                ✅ Utilisateurs créés avec succès
              </p>
              <div className="text-xs text-[#6B7280] space-y-1">
                <p>
                  <strong>Étudiants:</strong> marie.dupont@ecole.fr (PIN: 1234),
                  pierre.bernard@ecole.fr (PIN: 5678)
                </p>
                <p>
                  <strong>Professeurs:</strong> jean.martin@ecole.fr,
                  claire.dubois@ecole.fr
                </p>
                <p className="mt-2">
                  Mot de passe par défaut: Student123! / Prof123!
                </p>
              </div>
            </div>
          )}
        </Card>

        {/* Step 2: Create Courses */}
        <Card className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <h3 className="text-[#1F2937] mb-2">Étape 2 : Créer des Cours</h3>
              <p className="text-[#6B7280] text-sm mb-3">
                Connectez-vous en tant que professeur et créez des cours via
                l'interface de gestion des cours
              </p>
            </div>
          </div>
          <div className="space-y-3">
            <div className="p-3 bg-[#F9FAFB] rounded-lg">
              <p className="text-[#1F2937] text-sm mb-1">
                1. Déconnectez-vous et connectez-vous en tant que professeur
              </p>
              <p className="text-[#6B7280] text-xs">
                jean.martin@ecole.fr / Prof123!
              </p>
            </div>
            <div className="p-3 bg-[#F9FAFB] rounded-lg">
              <p className="text-[#1F2937] text-sm mb-1">
                2. Allez dans "Mes Cours" depuis le dashboard professeur
              </p>
            </div>
            <div className="p-3 bg-[#F9FAFB] rounded-lg">
              <p className="text-[#1F2937] text-sm mb-1">
                3. Créez 2-3 cours (ex: Mathématiques, Physique, Informatique)
              </p>
            </div>
          </div>
        </Card>

        {/* Step 3: Initialize Attendance */}
        <Card className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <h3 className="text-[#1F2937] mb-2 flex items-center gap-2">
                Étape 3 : Présences de Démonstration
                {getStatusIcon(attendanceStatus)}
              </h3>
              <p className="text-[#6B7280] text-sm mb-3">
                Générer automatiquement 15-20 enregistrements de présence par
                étudiant sur les 30 derniers jours
              </p>
              {attendanceMessage && (
                <p
                  className={`text-sm mb-3 ${
                    attendanceStatus === "success"
                      ? "text-[#10B981]"
                      : attendanceStatus === "error"
                        ? "text-[#EF4444]"
                        : "text-[#6B7280]"
                  }`}
                >
                  {attendanceMessage}
                </p>
              )}
            </div>
          </div>
          <Button
            onClick={initializeAttendance}
            disabled={attendanceStatus === "loading" || usersStatus !== "success"}
            className="bg-[#10B981] hover:bg-[#059669] text-white"
          >
            {attendanceStatus === "loading" ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Génération en cours...
              </>
            ) : (
              "Générer les présences"
            )}
          </Button>

          {attendanceStatus === "error" && attendanceMessage.includes("courses") && (
            <div className="mt-4 p-4 bg-[#FEF2F2] rounded-lg border border-[#EF4444]/20">
              <p className="text-[#EF4444] text-sm mb-2">
                ⚠️ Vous devez d'abord créer des cours (Étape 2)
              </p>
            </div>
          )}

          {attendanceStatus === "success" && (
            <div className="mt-4 p-4 bg-[#F0FDF4] rounded-lg border border-[#10B981]/20">
              <p className="text-[#10B981] text-sm mb-2">
                ✅ Données de présence générées avec succès
              </p>
              <p className="text-xs text-[#6B7280]">
                Vous pouvez maintenant vous connecter en tant qu'étudiant et voir
                l'historique de présence
              </p>
            </div>
          )}
        </Card>

        {/* Success Message */}
        {usersStatus === "success" && attendanceStatus === "success" && (
          <Card className="p-6 bg-[#F0FDF4] border-[#10B981] border-l-4">
            <h3 className="text-[#10B981] mb-3">
              🎉 Initialisation Complète !
            </h3>
            <p className="text-[#6B7280] text-sm mb-4">
              Toutes les données de démonstration ont été créées avec succès. Vous
              pouvez maintenant :
            </p>
            <ul className="space-y-2 text-[#6B7280] text-sm">
              <li>
                ✅ Se connecter en tant qu'étudiant et voir l'historique de
                présence
              </li>
              <li>✅ Toutes les matières apparaissent dans le filtre</li>
              <li>✅ Les statistiques sont calculées automatiquement</li>
            </ul>
          </Card>
        )}

        {/* Navigation */}
        <div className="flex gap-4">
          <Button
            onClick={() => (window.location.href = "/")}
            variant="outline"
            className="flex-1"
          >
            Retour à l'accueil
          </Button>
          <Button
            onClick={() => (window.location.href = "/admin")}
            variant="outline"
            className="flex-1"
          >
            Interface Admin
          </Button>
        </div>
      </div>
    </div>
  );
}
