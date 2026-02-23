import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Plus,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  User as UserIcon,
  Mail,
  Lock,
  Shield,
  LogOut,
  Copy,
  Eye,
  EyeOff,
  Download,
  Phone,
  GraduationCap,
  Calendar,
  Users,
  Search,
} from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card } from "./ui/card";
import { Alert, AlertDescription } from "./ui/alert";
import { Badge } from "./ui/badge";
import {
  SERVER_URL, // Import SERVER_URL from auth.ts
} from "../lib/auth";
import { projectId, publicAnonKey } from "../utils/supabase/info.tsx"; // Import directly from info.tsx
import { type User } from "../types";
import { del, getByPrefix, mdel } from "../kv_store"; // Importation des fonctions del, getByPrefix et mdel
interface UserData {
  email: string;
  password: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: "student" | "professor";
    avatar: string;
    yearLevel?: string; // Niveau scolaire (1, 2, 3, 4, 5)
  };
  pin?: string; // Code PIN de 4 chiffres (étudiants ET professeurs)
  // Champs étudiants
  anneeScolaire?: string;
  filiere?: string;
  telephoneEtudiant?: string;
  telephoneConseiller?: string;
  groupe?: string;
  niveau?: string; // Alias pour yearLevel
  // Champs professeurs
  telephoneProfesseur?: string;
  matieres?: string[];
}

interface UserManagementProps {
  onBack: () => void;
  adminUser?: User | null;
}

export function UserManagement({
  onBack,
  adminUser,
}: UserManagementProps) {
  const [activeTab, setActiveTab] = useState<
    "students" | "professors"
  >("students");
  const [users, setUsers] = useState<UserData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [showPasswords, setShowPasswords] = useState<{
    [key: string]: boolean;
  }>({});
  const [createdUserInfo, setCreatedUserInfo] =
    useState<UserData | null>(null);

  // États pour le filtrage
  const [filters, setFilters] = useState({
    nom: "", // Recherche par nom
    niveau: "",
    anneeScolaire: "",
    filiere: "",
    groupe: "",
  });

  // Form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    pin: "",
    // Champs étudiants
    niveau: "1", // Niveau scolaire par défaut: 1ère année
    anneeScolaire: "",
    filiere: "",
    telephoneEtudiant: "",
    telephoneConseiller: "",
    groupe: "",
    // Champs professeurs
    telephoneProfesseur: "",
    matieres: [] as string[],
  });
  
  // Pour gérer l'ajout de matières
  const [currentMatiere, setCurrentMatiere] = useState("");

  useEffect(() => {
    loadUsers();
  }, [activeTab]);

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(
        `${SERVER_URL}/users/${activeTab === "students" ? "student" : "professor"}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        },
      );

      if (response.ok) {
        const data = await response.json();
        console.log("Loaded users data:", data.users); // Re-add console log to inspect data
        setUsers(data.users || []);
      }
    } catch (error) {
      console.error("Error loading users:", error);
      setMessage({
        type: "error",
        text: "Erreur lors du chargement des utilisateurs",
      });
    }
    setIsLoading(false);
  };

  const initDemoUsers = async () => {
    setIsLoading(true);
    setMessage(null);

    try {
      const response = await fetch(
        `${SERVER_URL}/init-demo-users`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        },
      );

      const data = await response.json();

      if (response.ok) {
        setMessage({
          type: "success",
          text: `${data.created} utilisateurs créés, ${data.skipped} déjà existants`,
        });
        loadUsers();
      } else {
        setMessage({
          type: "error",
          text: data.error || "Erreur",
        });
      }
    } catch (error) {
      console.error("Error initializing demo users:", error);
      setMessage({
        type: "error",
        text: "Erreur lors de l'initialisation",
      });
    }

    setIsLoading(false);
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    try {
      const role =
        activeTab === "students" ? "student" : "professor";
      const payload = {
        email: formData.email,
        password: formData.password,
        firstName: formData.firstName,
        lastName: formData.lastName,
        role,
        pin: formData.pin, // PIN pour étudiants ET professeurs
        ...(role === "student" && { 
          niveau: formData.niveau,
          anneeScolaire: formData.anneeScolaire,
          filiere: formData.filiere,
          telephoneEtudiant: formData.telephoneEtudiant,
          telephoneConseiller: formData.telephoneConseiller,
          groupe: formData.groupe,
        }),
        ...(role === "professor" && {
          telephoneProfesseur: formData.telephoneProfesseur,
          matieres: formData.matieres,
        }),
      };

      const response = await fetch(`${SERVER_URL}/user`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${publicAnonKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage({
          type: "success",
          text: "Utilisateur créé avec succès",
        });

        // Stocker les informations du compte créé pour affichage
        const createdUser: UserData = {
          email: formData.email,
          password: formData.password,
          user: data.user,
          pin: formData.pin,
          ...(role === "student" && { 
            niveau: formData.niveau,
            anneeScolaire: formData.anneeScolaire,
            filiere: formData.filiere,
            telephoneEtudiant: formData.telephoneEtudiant,
            telephoneConseiller: formData.telephoneConseiller,
            groupe: formData.groupe,
          }),
          ...(role === "professor" && {
            telephoneProfesseur: formData.telephoneProfesseur,
            matieres: formData.matieres,
          }),
        };
        setCreatedUserInfo(createdUser);

        setShowAddForm(false);
        setFormData({
          email: "",
          password: "",
          firstName: "",
          lastName: "",
          pin: "",
          niveau: "1",
          anneeScolaire: "",
          filiere: "",
          telephoneEtudiant: "",
          telephoneConseiller: "",
          groupe: "",
          telephoneProfesseur: "",
          matieres: [],
        });
        setCurrentMatiere("");
        loadUsers();
      } else {
        setMessage({
          type: "error",
          text: data.error || "Erreur lors de la création",
        });
      }
    } catch (error) {
      console.error("Error adding user:", error);
      setMessage({
        type: "error",
        text: "Erreur lors de la création de l'utilisateur",
      });
    }
  };

  const handleDeleteUser = async (email: string, userId: string) => {
    if (
      !confirm(
        `Êtes-vous sûr de vouloir supprimer l'utilisateur ${email} et toutes ses activités ?`,
      )
    ) {
      return;
    }

    setMessage(null);

    try {
      const role =
        activeTab === "students" ? "student" : "professor";
      const response = await fetch(
        `${SERVER_URL}/user/${role}/${encodeURIComponent(email)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        },
      );

      if (response.ok) {
        // Supprimer également l'entrée principale du kv_store (par email)
        await del(email);

        // Supprimer toutes les activités associées à cet utilisateur dans le kv_store (par userId)
        // On suppose que les clés des activités sont préfixées par l'ID de l'utilisateur
        const activityKeys = await getByPrefix(userId + ":");
        if (activityKeys.length > 0) {
          await mdel(activityKeys.map((item: any) => item.key));
        }

        setMessage({
          type: "success",
          text: "Utilisateur et activités supprimés avec succès",
        });
        loadUsers();
      } else {
        const data = await response.json();
        setMessage({
          type: "error",
          text: data.error || "Erreur lors de la suppression",
        });
      }
    } catch (error) {
      console.error("Error deleting user:", error);
      setMessage({
        type: "error",
        text: "Erreur lors de la suppression",
      });
    }
  };

  const copyToClipboard = (text: string) => {
    // Utiliser directement la méthode fallback qui fonctionne partout
    // car l'API Clipboard peut être bloquée par des politiques de permissions
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.left = "-999999px";
    textArea.style.top = "-999999px";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
      const successful = document.execCommand('copy');
      if (successful) {
        setMessage({ type: "success", text: "Copié !" });
        setTimeout(() => setMessage(null), 2000);
      } else {
        setMessage({ 
          type: "error", 
          text: "Impossible de copier. Veuillez copier manuellement." 
        });
        setTimeout(() => setMessage(null), 3000);
      }
    } catch (err) {
      console.error('Copy failed:', err);
      setMessage({ 
        type: "error", 
        text: "Impossible de copier. Veuillez copier manuellement." 
      });
      setTimeout(() => setMessage(null), 3000);
    } finally {
      document.body.removeChild(textArea);
    }
  };

  const togglePasswordVisibility = (email: string) => {
    setShowPasswords((prev) => ({
      ...prev,
      [email]: !prev[email],
    }));
  };

  const exportUserCredentials = () => {
    const credentials = users.map((u) => {
      const base = {
        Nom: `${u.user.firstName} ${u.user.lastName}`,
        Prénom: u.user.firstName,
        Email: u.email,
        "Mot de passe": u.password || "(non disponible)",
        PIN: u.pin || "N/A",
        Rôle: u.user.role === "student" ? "Étudiant" : "Professeur",
      };

      if (u.user.role === "student") {
        return {
          ...base,
          "Année scolaire": u.anneeScolaire || "N/A",
          Filière: u.filiere || "N/A",
          "Téléphone étudiant": u.telephoneEtudiant || "N/A",
          "Téléphone conseiller": u.telephoneConseiller || "N/A",
          Groupe: u.groupe || "N/A",
        };
      }
      return base;
    });

    const csv = [
      Object.keys(credentials[0]).join(","),
      ...credentials.map((c) => Object.values(c).join(",")),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `comptes_${activeTab}_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
  };

  // Filtrer les utilisateurs selon les critères
  const filteredUsers = users.filter((userData) => {
    // Filtre par nom (pour tous les utilisateurs)
    const fullName = `${userData.user.firstName} ${userData.user.lastName}`.toLowerCase();
    const matchNom = !filters.nom || fullName.includes(filters.nom.toLowerCase());

    // Appliquer les autres filtres seulement aux étudiants
    if (activeTab !== "students") return matchNom;

    const matchNiveau = !filters.niveau || userData.niveau === filters.niveau || userData.user.yearLevel === filters.niveau;
    const matchAnneeScolaire = !filters.anneeScolaire || userData.anneeScolaire === filters.anneeScolaire;
    const matchFiliere = !filters.filiere || userData.filiere === filters.filiere;
    const matchGroupe = !filters.groupe || (userData.groupe && userData.groupe.toLowerCase().includes(filters.groupe.toLowerCase()));

    return matchNom && matchNiveau && matchAnneeScolaire && matchFiliere && matchGroupe;
  });

  // Réinitialiser les filtres
  const resetFilters = () => {
    setFilters({
      nom: "",
      niveau: "",
      anneeScolaire: "",
      filiere: "",
      groupe: "",
    });
  };

  // Obtenir les valeurs uniques pour les filtres
  const getUniqueAnneeScolaire = () => {
    const annees = users
      .filter((u) => u.anneeScolaire)
      .map((u) => u.anneeScolaire!);
    return Array.from(new Set(annees)).sort();
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4 shadow-sm">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="flex items-center text-[#6B7280] hover:text-[#1F2937] transition-colors"
            >
              <LogOut className="h-5 w-5 mr-2" />
              Déconnexion
            </button>
            {adminUser && (
              <div className="flex items-center gap-2 px-4 py-2 bg-[#2563EB]/10 rounded-lg">
                <Shield className="h-4 w-4 text-[#2563EB]" />
                <span className="text-sm text-[#2563EB]">
                  {adminUser.firstName} {adminUser.lastName}
                </span>
              </div>
            )}
          </div>
          <h1 className="text-[#1F2937] text-xl">
            Panneau d'administration
          </h1>
          <div className="w-40"></div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-4 max-w-6xl mx-auto w-full">
        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setActiveTab("students")}
            className={`flex-1 py-3 px-4 rounded-lg transition-colors ${
              activeTab === "students"
                ? "bg-[#2563EB] text-white"
                : "bg-white text-[#6B7280] hover:bg-gray-50"
            }`}
          >
            Étudiants
          </button>
          <button
            onClick={() => setActiveTab("professors")}
            className={`flex-1 py-3 px-4 rounded-lg transition-colors ${
              activeTab === "professors"
                ? "bg-[#2563EB] text-white"
                : "bg-white text-[#6B7280] hover:bg-gray-50"
            }`}
          >
            Professeurs
          </button>
        </div>

        {/* Messages */}
        {message && (
          <Alert
            className={
              message.type === "success"
                ? "bg-[#10B981]/10 border-[#10B981]/30 mb-4"
                : "bg-[#EF4444]/10 border-[#EF4444]/30 mb-4"
            }
          >
            {message.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
            ) : (
              <AlertCircle className="h-4 w-4 text-[#EF4444]" />
            )}
            <AlertDescription
              className={
                message.type === "success"
                  ? "text-[#065F46]"
                  : "text-[#991B1B]"
              }
            >
              {message.text}
            </AlertDescription>
          </Alert>
        )}

        {/* Actions */}
        <div className="flex gap-3 mb-6 flex-wrap">
          <Button
            onClick={() => setShowAddForm(!showAddForm)}
            className="bg-[#10B981] hover:bg-[#059669] flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Ajouter un{" "}
            {activeTab === "students"
              ? "étudiant"
              : "professeur"}
          </Button>
          <Button
            onClick={loadUsers}
            variant="outline"
            className="flex items-center gap-2"
            disabled={isLoading}
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
            />
            Actualiser
          </Button>
          {users.length > 0 && (
            <Button
              onClick={exportUserCredentials}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Download className="h-4 w-4" />
              Exporter en CSV
            </Button>
          )}
        </div>

        {/* Barre de recherche */}
        {users.length > 0 && (
          <div className="mb-6">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280]" />
              <Input
                type="text"
                placeholder={`Rechercher par nom ${activeTab === "students" ? "(prénom ou nom)" : "(prénom ou nom)"}...`}
                value={filters.nom}
                onChange={(e) => setFilters({ ...filters, nom: e.target.value })}
                className="pl-10"
              />
            </div>
          </div>
        )}

        {/* Newly Created User Info */}
        {createdUserInfo && (
          <Card className="p-6 mb-6 bg-[#10B981]/5 border-[#10B981]/30">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-[#10B981]" />
                <h3 className="text-[#1F2937]">
                  Compte créé avec succès !
                </h3>
              </div>
              <button
                onClick={() => setCreatedUserInfo(null)}
                className="text-[#6B7280] hover:text-[#1F2937]"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3 bg-white p-4 rounded-lg">
              <p className="text-sm text-[#6B7280] mb-2">
                📋 Informations à communiquer à l'utilisateur :
              </p>
              <div className="space-y-2">
                <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <div>
                    <span className="text-xs text-[#6B7280]">
                      Nom complet
                    </span>
                    <p className="text-sm text-[#1F2937]">
                      {createdUserInfo.user.firstName}{" "}
                      {createdUserInfo.user.lastName}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <div>
                    <span className="text-xs text-[#6B7280]">
                      Email
                    </span>
                    <p className="text-sm text-[#1F2937] font-mono">
                      {createdUserInfo.email}
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      copyToClipboard(createdUserInfo.email)
                    }
                    className="text-[#2563EB] hover:text-[#1E40AF] p-1"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <div>
                    <span className="text-xs text-[#6B7280]">
                      Mot de passe
                    </span>
                    <p className="text-sm text-[#1F2937] font-mono">
                      {showPasswords["createdUserPassword"]
                        ? createdUserInfo.password
                        : "••••••••"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() =>
                        togglePasswordVisibility("createdUserPassword")
                      }
                      className="text-[#2563EB] hover:text-[#1E40AF] p-1"
                    >
                      {showPasswords["createdUserPassword"] ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      onClick={() =>
                        copyToClipboard(createdUserInfo.password)
                      }
                      className="text-[#2563EB] hover:text-[#1E40AF] p-1"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {createdUserInfo.pin && (
                  <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <div>
                      <span className="text-xs text-[#6B7280]">
                        Code PIN
                      </span>
                      <p className="text-sm text-[#1F2937] font-mono">
                      {showPasswords["createdUserPin"]
                        ? createdUserInfo.pin
                        : "••••"}
                    </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() =>
                          togglePasswordVisibility("createdUserPin")
                        }
                        className="text-[#2563EB] hover:text-[#1E40AF] p-1"
                      >
                        {showPasswords["createdUserPin"] ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        onClick={() =>
                          copyToClipboard(createdUserInfo.pin!)
                        }
                        className="text-[#2563EB] hover:text-[#1E40AF] p-1"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
                {createdUserInfo.niveau && (
                  <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <div>
                      <span className="text-xs text-[#6B7280]">
                        Niveau
                      </span>
                      <p className="text-sm text-[#1F2937]">
                        {createdUserInfo.niveau === "1" && "1ère année"}
                        {createdUserInfo.niveau === "2" && "2ème année"}
                        {createdUserInfo.niveau === "3" && "3ème année"}
                        {createdUserInfo.niveau === "4" && "4ème année"}
                        {createdUserInfo.niveau === "5" && "5ème année"}
                      </p>
                    </div>
                  </div>
                )}
                {createdUserInfo.anneeScolaire && (
                  <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <div>
                      <span className="text-xs text-[#6B7280]">
                        Année scolaire
                      </span>
                      <p className="text-sm text-[#1F2937]">
                        {createdUserInfo.anneeScolaire}
                      </p>
                    </div>
                  </div>
                )}
                {createdUserInfo.filiere && (
                  <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <div>
                      <span className="text-xs text-[#6B7280]">
                        Filière
                      </span>
                      <p className="text-sm text-[#1F2937]">
                        {createdUserInfo.filiere}
                      </p>
                    </div>
                  </div>
                )}
                {createdUserInfo.telephoneEtudiant && (
                  <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <div>
                      <span className="text-xs text-[#6B7280]">
                        Téléphone étudiant
                      </span>
                      <p className="text-sm text-[#1F2937]">
                        {createdUserInfo.telephoneEtudiant}
                      </p>
                    </div>
                  </div>
                )}
                {createdUserInfo.telephoneConseiller && (
                  <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <div>
                      <span className="text-xs text-[#6B7280]">
                        Téléphone conseiller
                      </span>
                      <p className="text-sm text-[#1F2937]">
                        {createdUserInfo.telephoneConseiller}
                      </p>
                    </div>
                  </div>
                )}
                {createdUserInfo.groupe && (
                  <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <div>
                      <span className="text-xs text-[#6B7280]">
                        Groupe
                      </span>
                      <p className="text-sm text-[#1F2937]">
                        {createdUserInfo.groupe}
                      </p>
                    </div>
                  </div>
                )}
                {createdUserInfo.telephoneProfesseur && (
                  <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <div>
                      <span className="text-xs text-[#6B7280]">
                        Téléphone
                      </span>
                      <p className="text-sm text-[#1F2937]">
                        {createdUserInfo.telephoneProfesseur}
                      </p>
                    </div>
                  </div>
                )}
                {createdUserInfo.matieres && createdUserInfo.matieres.length > 0 && (
                  <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <div>
                      <span className="text-xs text-[#6B7280]">
                        Matières enseignées
                      </span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {createdUserInfo.matieres.map((matiere, index) => (
                          <Badge
                            key={index}
                            variant="secondary"
                            className="text-xs bg-[#2563EB]/10 text-[#2563EB]"
                          >
                            {matiere}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <p className="text-xs text-[#F59E0B] mt-3">
                ⚠️ Notez ces informations maintenant. Pour des
                raisons de sécurité, les mots de passe ne sont
                pas affichés après fermeture.
              </p>
            </div>
          </Card>
        )}

        {/* Add User Form */}
        {showAddForm && (
          <Card className="p-6 mb-6">
            <h3 className="text-[#1F2937] mb-4">
              Nouveau{" "}
              {activeTab === "students"
                ? "étudiant"
                : "professeur"}
            </h3>
            <form
              onSubmit={handleAddUser}
              className="space-y-4"
            >
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">Prénom</Label>
                  <Input
                    id="firstName"
                    value={formData.firstName}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        firstName: e.target.value,
                      })
                    }
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Nom</Label>
                  <Input
                    id="lastName"
                    value={formData.lastName}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        lastName: e.target.value,
                      })
                    }
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="prenom.nom@ecole.fr"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      email: e.target.value,
                    })
                  }
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Mot de passe</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Minimum 8 caractères"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      password: e.target.value,
                    })
                  }
                  required
                />
              </div>

              {/* Champs communs : Code PIN (pour étudiants ET professeurs) */}
              <div className="space-y-2">
                <Label htmlFor="pin">
                  Code PIN (4 chiffres)
                </Label>
                <Input
                  id="pin"
                  type="text"
                  placeholder="1234"
                  maxLength={4}
                  value={formData.pin}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      pin: e.target.value,
                    })
                  }
                  required
                />
              </div>

              {/* Champs spécifiques aux professeurs */}
              {activeTab === "professors" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="telephoneProfesseur">
                      Téléphone
                    </Label>
                    <Input
                      id="telephoneProfesseur"
                      type="tel"
                      placeholder="+212 6XX XXX XXX"
                      value={formData.telephoneProfesseur}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          telephoneProfesseur: e.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Matières enseignées</Label>
                    <div className="flex gap-2">
                      <Input
                        type="text"
                        placeholder="Ex: Mathématiques"
                        value={currentMatiere}
                        onChange={(e) => setCurrentMatiere(e.target.value)}
                        onKeyPress={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            if (currentMatiere.trim()) {
                              setFormData({
                                ...formData,
                                matieres: [...formData.matieres, currentMatiere.trim()],
                              });
                              setCurrentMatiere("");
                            }
                          }
                        }}
                      />
                      <Button
                        type="button"
                        onClick={() => {
                          if (currentMatiere.trim()) {
                            setFormData({
                              ...formData,
                              matieres: [...formData.matieres, currentMatiere.trim()],
                            });
                            setCurrentMatiere("");
                          }
                        }}
                        className="bg-[#2563EB] hover:bg-[#1E40AF]"
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    {formData.matieres.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {formData.matieres.map((matiere, index) => (
                          <Badge
                            key={index}
                            variant="secondary"
                            className="flex items-center gap-1 bg-[#2563EB]/10 text-[#2563EB]"
                          >
                            {matiere}
                            <button
                              type="button"
                              onClick={() => {
                                setFormData({
                                  ...formData,
                                  matieres: formData.matieres.filter((_, i) => i !== index),
                                });
                              }}
                              className="ml-1 hover:text-[#EF4444]"
                            >
                              ×
                            </button>
                          </Badge>
                        ))}
                      </div>
                    )}
                    <p className="text-xs text-[#6B7280]">
                      Ajoutez une ou plusieurs matières. Appuyez sur Entrée ou cliquez sur + pour ajouter.
                    </p>
                  </div>
                </>
              )}

              {/* Champs spécifiques aux étudiants */}
              {activeTab === "students" && (
                <>
                  <div className="bg-[#2563EB]/5 border border-[#2563EB]/20 rounded-lg p-4 mb-4">
                    <div className="flex items-start gap-2 mb-3">
                      <div className="bg-[#2563EB] rounded-full p-1 mt-0.5">
                        <GraduationCap className="h-3 w-3 text-white" />
                      </div>
                      <div>
                        <h4 className="text-sm text-[#2563EB]">Filtrage automatique des cours</h4>
                        <p className="text-xs text-[#6B7280] mt-1">
                          Les 4 champs ci-dessous sont <span className="text-[#2563EB]">obligatoires</span>. 
                          L'étudiant ne verra <strong>que les cours</strong> correspondant exactement à son niveau, année, groupe ET filière.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="niveau">
                      Niveau scolaire <span className="text-[#EF4444]">*</span>
                    </Label>
                    <select
                      id="niveau"
                      value={formData.niveau}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          niveau: e.target.value,
                        })
                      }
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      required
                    >
                      <option value="1">1ère année</option>
                      <option value="2">2ème année</option>
                      <option value="3">3ème année</option>
                      <option value="4">4ème année</option>
                      <option value="5">5ème année</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="anneeScolaire">
                        Année scolaire <span className="text-[#EF4444]">*</span>
                      </Label>
                      <select
                        id="anneeScolaire"
                        value={formData.anneeScolaire}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            anneeScolaire: e.target.value,
                          })
                        }
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        required
                      >
                        <option value="">Sélectionner une année</option>
                        <option value="2023-2024">2023-2024</option>
                        <option value="2024-2025">2024-2025</option>
                        <option value="2025-2026">2025-2026</option>
                        <option value="2026-2027">2026-2027</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="filiere">Filière <span className="text-[#EF4444]">*</span></Label>
                      <select
                        id="filiere"
                        value={formData.filiere}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            filiere: e.target.value,
                          })
                        }
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        required
                      >
                        <option value="">Sélectionner une filière</option>
                        <option value="Informatique">Informatique</option>
                        <option value="Génie Civil">Génie Civil</option>
                        <option value="Électronique">Électronique</option>
                        <option value="Mécanique">Mécanique</option>
                        <option value="Télécommunications">Télécommunications</option>
                        <option value="Gestion">Gestion</option>
                        <option value="Architecture">Architecture</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="telephoneEtudiant">
                        Téléphone étudiant
                      </Label>
                      <Input
                        id="telephoneEtudiant"
                        type="tel"
                        placeholder="+212 6XX XXX XXX"
                        value={formData.telephoneEtudiant}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            telephoneEtudiant: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="telephoneConseiller">
                        Téléphone conseiller
                      </Label>
                      <Input
                        id="telephoneConseiller"
                        type="tel"
                        placeholder="+212 6XX XXX XXX"
                        value={formData.telephoneConseiller}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            telephoneConseiller: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="groupe">Groupe <span className="text-[#EF4444]">*</span></Label>
                    <select
                      id="groupe"
                      value={formData.groupe}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          groupe: e.target.value,
                        })
                      }
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      required
                    >
                      <option value="">Sélectionner un groupe</option>
                      <option value="G1">G1</option>
                      <option value="G2">G2</option>
                      <option value="G3">G3</option>
                      <option value="G4">G4</option>
                      <option value="G5">G5</option>
                      <option value="A">A</option>
                      <option value="B">B</option>
                      <option value="C">C</option>
                      <option value="D">D</option>
                    </select>
                    <p className="text-xs text-[#6B7280]">
                      Le groupe doit correspondre exactement à celui défini dans les cours
                    </p>
                  </div>
                </>
              )}

              <div className="flex gap-3">
                <Button
                  type="submit"
                  className="bg-[#10B981] hover:bg-[#059669]"
                >
                  Créer l'utilisateur
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowAddForm(false);
                    setFormData({
                      email: "",
                      password: "",
                      firstName: "",
                      lastName: "",
                      pin: "",
                      anneeScolaire: "",
                      filiere: "",
                      telephoneEtudiant: "",
                      telephoneConseiller: "",
                      groupe: "",
                      niveau: "1", // Ajout de niveau
                      telephoneProfesseur: "", // Ajout de telephoneProfesseur
                      matieres: [], // Ajout de matieres
                    });
                  }}
                >
                  Annuler
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* Users List */}
        <div className="space-y-3">
          {isLoading ? (
            <Card className="p-8 text-center">
              <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-2 text-[#6B7280]" />
              <p className="text-[#6B7280]">Chargement...</p>
            </Card>
          ) : filteredUsers.length === 0 ? (
            <Card className="p-8 text-center">
              <UserIcon className="h-12 w-12 mx-auto mb-3 text-[#6B7280]" />
              <p className="text-[#6B7280] mb-2">
                {users.length === 0 ? "Aucun utilisateur trouvé" : "Aucun résultat pour ces filtres"}
              </p>
              <p className="text-sm text-[#9CA3AF]">
                {users.length === 0 
                  ? 'Cliquez sur "Ajouter" ou "Initialiser comptes de démo" pour commencer'
                  : "Essayez de modifier les filtres ou réinitialisez-les"
                }
              </p>
            </Card>
          ) : (
            filteredUsers.map((userData, index) => (
              <Card
                key={index}
                className="p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 flex-1">
                    <img
                      src={userData.user.avatar}
                      alt={`${userData.user.firstName} ${userData.user.lastName}`}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="text-[#1F2937]">
                          {userData.user.firstName}{" "}
                          {userData.user.lastName}
                        </h3>
                        <Badge className="bg-[#2563EB]/10 text-[#2563EB] hover:bg-[#2563EB]/20">
                          {userData.user.role === "student"
                            ? "Étudiant"
                            : "Professeur"}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 flex-wrap">
                        <div className="flex items-center gap-1 text-sm text-[#6B7280]">
                          <Mail className="h-3 w-3" />
                          <span className="font-mono text-xs">
                            {userData.email}
                          </span>
                          <button
                            onClick={() =>
                              copyToClipboard(userData.email)
                            }
                            className="text-[#2563EB] hover:text-[#1E40AF] ml-1"
                          >
                            <Copy className="h-3 w-3" />
                          </button>
                        </div>
                        {userData.password && (
                          <div className="flex items-center gap-1 text-sm text-[#6B7280]">
                            <Lock className="h-3 w-3" />
                            <span className="text-xs">Mot de passe: </span>
                            <span className="font-mono text-xs">
                              {showPasswords[userData.email]
                                ? userData.password
                                : "••••••••"}
                            </span>
                            <button
                              onClick={() =>
                                togglePasswordVisibility(
                                  userData.email,
                                )
                              }
                              className="text-[#2563EB] hover:text-[#1E40AF] ml-1"
                            >
                              {showPasswords[userData.email] ? (
                                <EyeOff className="h-3 w-3" />
                              ) : (
                                <Eye className="h-3 w-3" />
                              )}
                            </button>
                            <button
                              onClick={() =>
                                copyToClipboard(
                                  userData.password,
                                )
                              }
                              className="text-[#2563EB] hover:text-[#1E40AF]"
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                        {userData.pin && (
                          <div className="flex items-center gap-1 text-sm text-[#6B7280]">
                            <Shield className="h-3 w-3" />
                            <span className="text-xs">PIN: </span>
                            <span className="font-mono text-xs">
                              {showPasswords[userData.email + "_pin"]
                                ? userData.pin
                                : "••••"}
                            </span>
                            <button
                              onClick={() =>
                                togglePasswordVisibility(
                                  userData.email + "_pin",
                                )
                              }
                              className="text-[#2563EB] hover:text-[#1E40AF] ml-1"
                            >
                              {showPasswords[userData.email + "_pin"] ? (
                                <EyeOff className="h-3 w-3" />
                              ) : (
                                <Eye className="h-3 w-3" />
                              )}
                            </button>
                            <button
                              onClick={() =>
                                copyToClipboard(userData.pin!)
                              }
                              className="text-[#2563EB] hover:text-[#1E40AF]"
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                      {/* Additional student info */}
                      {userData.user.role === "student" && (
                        <div className="flex items-center gap-4 flex-wrap mt-2 pt-2 border-t border-gray-100">
                          {(userData.niveau || userData.user.yearLevel) && (
                            <div className="flex items-center gap-1 text-sm text-[#6B7280]">
                              <GraduationCap className="h-3 w-3" />
                              <span className="text-xs">
                                {userData.niveau === "1" || userData.user.yearLevel === "1" ? "1ère année" : ""}
                                {userData.niveau === "2" || userData.user.yearLevel === "2" ? "2ème année" : ""}
                                {userData.niveau === "3" || userData.user.yearLevel === "3" ? "3ème année" : ""}
                                {userData.niveau === "4" || userData.user.yearLevel === "4" ? "4ème année" : ""}
                                {userData.niveau === "5" || userData.user.yearLevel === "5" ? "5ème année" : ""}
                              </span>
                            </div>
                          )}
                          {userData.anneeScolaire && (
                            <div className="flex items-center gap-1 text-sm text-[#6B7280]">
                              <Calendar className="h-3 w-3" />
                              <span className="text-xs">
                                {userData.anneeScolaire}
                              </span>
                            </div>
                          )}
                          {userData.filiere && (
                            <div className="flex items-center gap-1 text-sm text-[#6B7280]">
                              <GraduationCap className="h-3 w-3" />
                              <span className="text-xs">
                                {userData.filiere}
                              </span>
                            </div>
                          )}
                          {userData.groupe && (
                            <div className="flex items-center gap-1 text-sm text-[#6B7280]">
                              <Users className="h-3 w-3" />
                              <span className="text-xs">
                                {userData.groupe}
                              </span>
                            </div>
                          )}
                          {userData.telephoneEtudiant && (
                            <div className="flex items-center gap-1 text-sm text-[#6B7280]">
                              <Phone className="h-3 w-3" />
                              <span className="text-xs">
                                {userData.telephoneEtudiant}
                              </span>
                            </div>
                          )}
                          {userData.telephoneConseiller && (
                            <div className="flex items-center gap-1 text-sm text-[#6B7280]">
                              <Phone className="h-3 w-3" />
                              <span className="text-xs">
                                Conseiller: {userData.telephoneConseiller}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                      {/* Additional professor info */}
                      {userData.user.role === "professor" && (
                        <div className="flex items-center gap-4 flex-wrap mt-2 pt-2 border-t border-gray-100">
                          {userData.telephoneProfesseur && (
                            <div className="flex items-center gap-1 text-sm text-[#6B7280]">
                              <Phone className="h-3 w-3" />
                              <span className="text-xs">
                                {userData.telephoneProfesseur}
                              </span>
                            </div>
                          )}
                          {userData.matieres && userData.matieres.length > 0 && (
                            <div className="flex items-center gap-1 text-sm text-[#6B7280]">
                              <GraduationCap className="h-3 w-3" />
                              <span className="text-xs">
                                Matières: {userData.matieres.join(", ")}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      handleDeleteUser(userData.email, userData.user.id)
                    }
                    className="text-[#EF4444] border-[#EF4444]/30 hover:bg-[#EF4444]/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
