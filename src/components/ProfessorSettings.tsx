import { useState, useEffect } from "react";
import {
  ChevronLeft,
  User,
  Bell,
  Shield,
  Moon,
  Globe,
  LogOut,
  Camera,
  Smartphone,
  Lock,
  Mail,
  Phone,
  BookOpen,
  ChevronRight,
  Edit,
  Eye,
  EyeOff,
  Save,
  X,
  HelpCircle,
  Info,
  FileText,
  BarChart3,
  Settings as SettingsIcon,
  Key,
} from "lucide-react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Switch } from "./ui/switch";
import { Separator } from "./ui/separator";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Badge } from "./ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "./ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "./ui/tabs";
import { type User as UserType } from "../types";
import { toast } from "sonner";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import { getWebGeolocation } from "../lib/webGeolocationValidation"; // Importation ajoutée

interface ProfessorSettingsProps {
  onBack: () => void;
  user?: UserType;
  onLogout: () => void;
}

export function ProfessorSettings({
  onBack,
  user,
  onLogout,
}: ProfessorSettingsProps) {
  const [activeTab, setActiveTab] = useState("security");
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [darkModeEnabled, setDarkModeEnabled] = useState(false);
  const [faceRecognitionEnabled, setFaceRecognitionEnabled] = useState(true);
  const [locationEnabled, setLocationEnabled] = useState(true);
  
  // Dialogs
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isChangePinOpen, setIsChangePinOpen] = useState(false);
  const [isStatsDialogOpen, setIsStatsDialogOpen] = useState(false);
  
  // Edit Profile State
  const [editedUser, setEditedUser] = useState({
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    email: user?.email || "",
    telephoneProfesseur: user?.telephoneProfesseur || "",
    matieres: user?.matieres || [],
  });
  
  // Change Password State
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  
  // Change PIN State
  const [pinData, setPinData] = useState({
    currentPin: "",
    newPin: "",
    confirmPin: "",
  });
  
  // Stats
  const [stats, setStats] = useState({
    totalCourses: 0,
    activeSessions: 0,
    totalStudents: 0,
    averageAttendance: 0,
  });
  const [isLoadingStats, setIsLoadingStats] = useState(false);

  // Charger les statistiques et les paramètres de sécurité
  useEffect(() => {
    console.log("👤 ProfessorSettings mounted with user:", user);
    if (user) {
      console.log("👤 User ID:", user.id);
      console.log("👤 User email:", user.email);
      loadProfessorStats();
      loadSecuritySettings();
    } else {
      console.log("⚠️ No user provided to ProfessorSettings");
    }
  }, [user]);

  const loadProfessorStats = async () => {
    if (!user?.id) {
      console.log("⚠️ Cannot load stats: user.id is undefined");
      return;
    }
    
    setIsLoadingStats(true);
    console.log(`📊 Loading stats for professor: ${user.id}`);
    
    try {
      // Charger les cours
      const coursesUrl = `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/courses/professor/${user.id}`;
      console.log(`📚 Fetching courses from: ${coursesUrl}`);
      
      const coursesResponse = await fetch(coursesUrl, {
        headers: {
          Authorization: `Bearer ${publicAnonKey}`,
        },
      });

      console.log(`📚 Courses response status: ${coursesResponse.status}`);

      if (coursesResponse.ok) {
        const coursesData = await coursesResponse.json();
        const courses = coursesData.courses || [];
        console.log(`📚 Found ${courses.length} courses`);
        
        // Charger les sessions actives
        const sessionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/sessions/professor/${user.id}`;
        console.log(`🎓 Fetching sessions from: ${sessionsUrl}`);
        
        const sessionsResponse = await fetch(sessionsUrl, {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        });

        console.log(`🎓 Sessions response status: ${sessionsResponse.status}`);

        let activeSessions = 0;
        if (sessionsResponse.ok) {
          const sessionsData = await sessionsResponse.json();
          activeSessions = (sessionsData.sessions || []).length;
          console.log(`🎓 Found ${activeSessions} active sessions`);
        } else {
          const errorText = await sessionsResponse.text();
          console.error(`❌ Sessions error: ${sessionsResponse.status} - ${errorText}`);
        }

        setStats({
          totalCourses: courses.length,
          activeSessions: activeSessions,
          totalStudents: 0, // À calculer si nécessaire
          averageAttendance: 0, // À calculer si nécessaire
        });
      } else {
        const errorText = await coursesResponse.text();
        console.error(`❌ Courses error: ${coursesResponse.status} - ${errorText}`);
        toast.error(`Erreur lors du chargement des cours: ${coursesResponse.status}`);
      }
    } catch (error) {
      console.error("❌ Error loading professor stats:", error);
      toast.error("Erreur lors du chargement des statistiques");
    } finally {
      setIsLoadingStats(false);
    }
  };

  const handleNotificationToggle = () => {
    setNotificationsEnabled(!notificationsEnabled);
    toast.success(
      notificationsEnabled
        ? "Notifications désactivées"
        : "Notifications activées"
    );
  };

  const handleDarkModeToggle = () => {
    setDarkModeEnabled(!darkModeEnabled);
    toast.info(
      darkModeEnabled ? "Mode clair activé" : "Mode sombre activé"
    );
  };

  const loadSecuritySettings = async () => {
    if (!user?.id) {
      console.log("⚠️ Cannot load security settings: user.id is undefined");
      return;
    }

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/security-settings/${user.id}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log("🔒 Security settings loaded:", data.settings);
        setFaceRecognitionEnabled(data.settings.faceRecognitionEnabled);
        setLocationEnabled(data.settings.locationEnabled);
      } else {
        const errorText = await response.text();
        console.error("❌ Failed to load security settings:", response.status, errorText);
        toast.error(`Erreur lors du chargement des paramètres de sécurité: ${response.status}`);
      }
    } catch (error) {
      console.error("❌ Error loading security settings:", error);
      toast.error("Erreur de connexion lors du chargement des paramètres de sécurité.");
    }
  };

  const saveSecuritySettings = async (faceRecognition: boolean, location: boolean) => {
    if (!user?.id) {
      console.log("⚠️ Cannot save security settings: user.id is undefined");
      return;
    }

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/security-settings/${user.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            faceRecognitionEnabled: faceRecognition,
            locationEnabled: location,
          }),
        }
      );

      if (response.ok) {
        console.log("✅ Security settings saved successfully");
      } else {
        const errorText = await response.text();
        console.error("❌ Failed to save security settings:", response.status, errorText);
        toast.error(`Erreur lors de la sauvegarde des paramètres de sécurité: ${response.status}`);
      }
    } catch (error) {
      console.error("❌ Error saving security settings:", error);
      toast.error("Erreur de connexion lors de la sauvegarde des paramètres de sécurité.");
    }
  };

  const handleFaceRecognitionToggle = async () => {
    const newValue = !faceRecognitionEnabled;
    setFaceRecognitionEnabled(newValue);
    await saveSecuritySettings(newValue, locationEnabled);
    toast.success(
      newValue
        ? "Reconnaissance faciale activée"
        : "Reconnaissance faciale désactivée"
    );
  };

  const handleLocationToggle = async () => {
    const newValue = !locationEnabled;
    
    if (newValue) {
      // Si le professeur active la géolocalisation, tenter d'obtenir la position
      try {
        await getWebGeolocation();
        // Si la géolocalisation est obtenue avec succès, mettre à jour l'état et sauvegarder
        setLocationEnabled(newValue);
        await saveSecuritySettings(faceRecognitionEnabled, newValue);
        toast.success("Géolocalisation activée. GPS de l'appareil actif.");
      } catch (error: any) {
        // Si la géolocalisation échoue, ne pas activer le switch et afficher une erreur
        console.error("❌ Erreur lors de l'activation de la géolocalisation:", error);
        toast.error(error.message || "Impossible d'activer la géolocalisation. Veuillez vérifier les permissions de votre appareil/navigateur.");
        // Le switch reste désactivé car l'opération a échoué
        setLocationEnabled(false); // Assurez-vous que l'état reste désactivé
        await saveSecuritySettings(faceRecognitionEnabled, false); // Sauvegarder l'état désactivé
      }
    } else {
      // Si le professeur désactive la géolocalisation
      setLocationEnabled(newValue);
      await saveSecuritySettings(faceRecognitionEnabled, newValue);
      toast.success("Géolocalisation désactivée.");
    }
  };

  const handleSaveProfile = async () => {
    if (!user?.email) return;

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/user/professor/${user.email}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            firstName: editedUser.firstName,
            lastName: editedUser.lastName,
            telephoneProfesseur: editedUser.telephoneProfesseur,
            matieres: editedUser.matieres,
          }),
        }
      );

      if (response.ok) {
        toast.success("Profil mis à jour avec succès");
        setIsEditProfileOpen(false);
        // Recharger la page pour afficher les nouvelles données
        window.location.reload();
      } else {
        const errorData = await response.json();
        toast.error(errorData.error || "Erreur lors de la mise à jour");
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error("Erreur lors de la mise à jour du profil");
    }
  };

  const handleChangePassword = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error("Les mots de passe ne correspondent pas");
      return;
    }

    if (passwordData.newPassword.length < 6) {
      toast.error("Le mot de passe doit contenir au moins 6 caractères");
      return;
    }

    if (!user?.email) return;

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/user/professor/${user.email}/password`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            newPassword: passwordData.newPassword,
          }),
        }
      );

      if (response.ok) {
        toast.success("Mot de passe modifié avec succès");
        setIsChangePasswordOpen(false);
        setPasswordData({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
      } else {
        const errorData = await response.json();
        toast.error(errorData.error || "Erreur lors de la modification");
      }
    } catch (error) {
      console.error("Error changing password:", error);
      toast.error("Erreur lors de la modification du mot de passe");
    }
  };

  const handleChangePin = async () => {
    if (pinData.newPin !== pinData.confirmPin) {
      toast.error("Les codes PIN ne correspondent pas");
      return;
    }

    if (pinData.newPin.length !== 4 || !/^\d{4}$/.test(pinData.newPin)) {
      toast.error("Le code PIN doit contenir exactement 4 chiffres");
      return;
    }

    if (!user?.email) return;

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/user/professor/${user.email}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            pin: pinData.newPin,
          }),
        }
      );

      if (response.ok) {
        toast.success("Code PIN modifié avec succès");
        setIsChangePinOpen(false);
        setPinData({
          currentPin: "",
          newPin: "",
          confirmPin: "",
        });
      } else {
        const errorData = await response.json();
        toast.error(errorData.error || "Erreur lors de la modification");
      }
    } catch (error) {
      console.error("Error changing PIN:", error);
      toast.error("Erreur lors de la modification du code PIN");
    }
  };

  const handleLogout = () => {
    toast.success("Déconnexion réussie");
    setTimeout(() => {
      onLogout();
    }, 500);
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB]">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4 sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <ChevronLeft className="h-6 w-6 text-[#1F2937]" />
          </button>
          <div className="flex-1">
            <h1 className="text-[#1F2937]">Paramètres</h1>
            <p className="text-[#6B7280] text-sm">Gérez votre compte et préférences</p>
          </div>
          <SettingsIcon className="h-6 w-6 text-[#2563EB]" />
        </div>
      </div>

      {/* Content */}
      <div className="max-w-2xl mx-auto">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          {/* Tabs Navigation */}
          <div className="bg-white border-b border-gray-200 sticky top-[73px] z-10">
            <TabsList className="w-full justify-start h-auto p-0 bg-transparent border-b-0">
              <TabsTrigger
                value="security"
                className="flex-1 data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-[#2563EB] rounded-none py-3"
              >
                <Shield className="h-4 w-4 mr-2" />
                Sécurité
              </TabsTrigger>
              <TabsTrigger
                value="preferences"
                className="flex-1 data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-[#2563EB] rounded-none py-3"
              >
                <Bell className="h-4 w-4 mr-2" />
                Préférences
              </TabsTrigger>
              <TabsTrigger
                value="about"
                className="flex-1 data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-[#2563EB] rounded-none py-3"
              >
                <Info className="h-4 w-4 mr-2" />
                À propos
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="p-4 pb-24 space-y-4">
            {/* TAB: SÉCURITÉ */}
            <TabsContent value="security" className="mt-0 space-y-4">
              <Card className="p-6 rounded-xl">
                <h3 className="text-[#1F2937] mb-4">Mot de passe</h3>
                <button
                  onClick={() => setIsChangePasswordOpen(true)}
                  className="flex items-center justify-between w-full p-4 bg-[#F9FAFB] rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Lock className="h-5 w-5 text-[#6B7280]" />
                    <div className="text-left">
                      <p className="text-[#1F2937]">Changer le mot de passe</p>
                      <p className="text-[#6B7280] text-sm">
                        Dernière modification : Inconnue
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-[#6B7280]" />
                </button>
              </Card>

              <Card className="p-6 rounded-xl">
                <h3 className="text-[#1F2937] mb-4">Fonctionnalités de sécurité</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-[#F9FAFB] rounded-lg">
                    <div className="flex items-center gap-3">
                      <Camera className="h-5 w-5 text-[#6B7280]" />
                      <div>
                        <p className="text-[#1F2937]">Reconnaissance faciale</p>
                        <p className="text-[#6B7280] text-sm">
                          Pour la prise de présence
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={faceRecognitionEnabled}
                      onCheckedChange={handleFaceRecognitionToggle}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 bg-[#F9FAFB] rounded-lg">
                    <div className="flex items-center gap-3">
                      <Smartphone className="h-5 w-5 text-[#6B7280]" />
                      <div>
                        <p className="text-[#1F2937]">Géolocalisation</p>
                        <p className="text-[#6B7280] text-sm">
                          Vérifier la position en classe (rayon 20m)
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={locationEnabled}
                      onCheckedChange={handleLocationToggle}
                    />
                  </div>
                  <p className="text-xs text-[#6B7280] mt-2 px-4">
                    💡 Ce paramètre active la fonctionnalité de géolocalisation dans l'application. Pour qu'elle fonctionne, vous devez aussi autoriser l'accès au GPS dans les paramètres de votre navigateur ou de votre appareil mobile lorsque l'application le demande.
                  </p>
                </div>
              </Card>

              <Card className="p-6 rounded-xl bg-[#FEF3C7] border-[#F59E0B]/20">
                <div className="flex items-start gap-3">
                  <Info className="h-5 w-5 text-[#F59E0B] mt-0.5" />
                  <div>
                    <h4 className="text-[#92400E]">
                      Sécurité de votre compte
                    </h4>
                    <p className="text-[#92400E] text-sm mt-1">
                      Ces fonctionnalités garantissent l'intégrité du système de présence. 
                      Nous vous recommandons de les garder activées.
                    </p>
                  </div>
                </div>
              </Card>
            </TabsContent>

            {/* TAB: PRÉFÉRENCES */}
            <TabsContent value="preferences" className="mt-0 space-y-4">
              <Card className="p-6 rounded-xl">
                <h3 className="text-[#1F2937] mb-4">Notifications</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-[#F9FAFB] rounded-lg">
                    <div className="flex items-center gap-3">
                      <Bell className="h-5 w-5 text-[#6B7280]" />
                      <div>
                        <p className="text-[#1F2937]">Notifications push</p>
                        <p className="text-[#6B7280] text-sm">
                          Alertes de présence et demandes
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={notificationsEnabled}
                      onCheckedChange={handleNotificationToggle}
                    />
                  </div>
                </div>
              </Card>

              <Card className="p-6 rounded-xl">
                <h3 className="text-[#1F2937] mb-4">Apparence</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-[#F9FAFB] rounded-lg">
                    <div className="flex items-center gap-3">
                      <Moon className="h-5 w-5 text-[#6B7280]" />
                      <div>
                        <p className="text-[#1F2937]">Mode sombre</p>
                        <p className="text-[#6B7280] text-sm">
                          Thème sombre pour l'interface
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={darkModeEnabled}
                      onCheckedChange={handleDarkModeToggle}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 bg-[#F9FAFB] rounded-lg">
                    <div className="flex items-center gap-3">
                      <Globe className="h-5 w-5 text-[#6B7280]" />
                      <div>
                        <p className="text-[#1F2937]">Langue</p>
                        <p className="text-[#6B7280] text-sm">Français</p>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-[#6B7280]" />
                  </div>
                </div>
              </Card>
            </TabsContent>

            {/* TAB: À PROPOS */}
            <TabsContent value="about" className="mt-0 space-y-4">
              <Card className="p-6 rounded-xl">
                <h3 className="text-[#1F2937] mb-4">Documentation</h3>
                <div className="space-y-3">
                  <button className="w-full p-4 bg-[#F9FAFB] rounded-lg hover:bg-gray-100 transition-colors flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <HelpCircle className="h-5 w-5 text-[#6B7280]" />
                      <p className="text-[#1F2937]">Centre d'aide</p>
                    </div>
                    <ChevronRight className="h-5 w-5 text-[#6B7280]" />
                  </button>

                  <button className="w-full p-4 bg-[#F9FAFB] rounded-lg hover:bg-gray-100 transition-colors flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <FileText className="h-5 w-5 text-[#6B7280]" />
                      <p className="text-[#1F2937]">Guide d'utilisation</p>
                    </div>
                    <ChevronRight className="h-5 w-5 text-[#6B7280]" />
                  </button>
                </div>
              </Card>

              <Card className="p-6 rounded-xl">
                <h3 className="text-[#1F2937] mb-4">Légal</h3>
                <div className="space-y-3">
                  <button className="w-full p-4 bg-[#F9FAFB] rounded-lg hover:bg-gray-100 transition-colors text-left">
                    <p className="text-[#1F2937]">Politique de confidentialité</p>
                    <p className="text-[#6B7280] text-sm mt-1">
                      Comment nous protégeons vos données
                    </p>
                  </button>

                  <button className="w-full p-4 bg-[#F9FAFB] rounded-lg hover:bg-gray-100 transition-colors text-left">
                    <p className="text-[#1F2937]">Conditions d'utilisation</p>
                    <p className="text-[#6B7280] text-sm mt-1">
                      Règles d'utilisation de l'application
                    </p>
                  </button>
                </div>
              </Card>

              <Card className="p-6 rounded-xl bg-gradient-to-br from-[#2563EB]/5 to-[#60A5FA]/5 border-[#2563EB]/20">
                <div className="text-center">
                  <div className="w-16 h-16 bg-[#2563EB] rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <User className="h-8 w-8 text-white" />
                  </div>
                  <h3 className="text-[#1F2937] mb-2">SmartPresence</h3>
                  <p className="text-[#6B7280] text-sm mb-1">Version 1.0.0</p>
                  <p className="text-[#6B7280] text-sm">
                    © 2024 - Système de présence intelligente
                  </p>
                </div>
              </Card>
            </TabsContent>

            {/* Logout Button - Visible sur tous les tabs */}
            <Button
              onClick={handleLogout}
              className="w-full bg-[#EF4444] hover:bg-[#DC2626] text-white rounded-xl py-6"
            >
              <LogOut className="h-5 w-5 mr-2" />
              Se déconnecter
            </Button>
          </div>
        </Tabs>
      </div>

      {/* Dialog: Edit Profile */}
      <Dialog open={isEditProfileOpen} onOpenChange={setIsEditProfileOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Edit className="h-5 w-5 mr-2 text-[#2563EB]" />
              Modifier le profil
            </DialogTitle>
            <DialogDescription>
              Mettez à jour vos informations personnelles
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">Prénom</Label>
                <Input
                  id="firstName"
                  value={editedUser.firstName}
                  onChange={(e) =>
                    setEditedUser({ ...editedUser, firstName: e.target.value })
                  }
                  placeholder="Prénom"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Nom</Label>
                <Input
                  id="lastName"
                  value={editedUser.lastName}
                  onChange={(e) =>
                    setEditedUser({ ...editedUser, lastName: e.target.value })
                  }
                  placeholder="Nom"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Téléphone</Label>
              <Input
                id="phone"
                type="tel"
                value={editedUser.telephoneProfesseur}
                onChange={(e) =>
                  setEditedUser({
                    ...editedUser,
                    telephoneProfesseur: e.target.value,
                  })
                }
                placeholder="+33 6 12 34 56 78"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email (non modifiable)</Label>
              <Input
                id="email"
                type="email"
                value={editedUser.email}
                disabled
                className="bg-gray-100"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsEditProfileOpen(false)}
            >
              Annuler
            </Button>
            <Button
              onClick={handleSaveProfile}
              className="bg-[#2563EB] hover:bg-[#1E40AF]"
            >
              <Save className="h-4 w-4 mr-2" />
              Enregistrer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: Change Password */}
      <Dialog open={isChangePasswordOpen} onOpenChange={setIsChangePasswordOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Lock className="h-5 w-5 mr-2 text-[#2563EB]" />
              Changer le mot de passe
            </DialogTitle>
            <DialogDescription>
              Choisissez un nouveau mot de passe sécurisé
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="newPassword">Nouveau mot de passe</Label>
              <div className="relative">
                <Input
                  id="newPassword"
                  type={showNewPassword ? "text" : "password"}
                  value={passwordData.newPassword}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      newPassword: e.target.value,
                    })
                  }
                  placeholder="Au moins 6 caractères"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280]"
                >
                  {showNewPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={passwordData.confirmPassword}
                onChange={(e) =>
                  setPasswordData({
                    ...passwordData,
                    confirmPassword: e.target.value,
                  })
                }
                placeholder="Confirmer le mot de passe"
              />
            </div>

            {passwordData.newPassword &&
              passwordData.newPassword.length < 6 && (
                <p className="text-[#EF4444] text-sm">
                  ⚠️ Le mot de passe doit contenir au moins 6 caractères
                </p>
              )}

            {passwordData.newPassword &&
              passwordData.confirmPassword &&
              passwordData.newPassword !== passwordData.confirmPassword && (
                <p className="text-[#EF4444] text-sm">
                  ⚠️ Les mots de passe ne correspondent pas
                </p>
              )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsChangePasswordOpen(false);
                setPasswordData({
                  currentPassword: "",
                  newPassword: "",
                  confirmPassword: "",
                });
              }}
            >
              Annuler
            </Button>
            <Button
              onClick={handleChangePassword}
              disabled={
                !passwordData.newPassword ||
                passwordData.newPassword !== passwordData.confirmPassword ||
                passwordData.newPassword.length < 6
              }
              className="bg-[#2563EB] hover:bg-[#1E40AF]"
            >
              <Save className="h-4 w-4 mr-2" />
              Modifier
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: Change PIN */}
      <Dialog open={isChangePinOpen} onOpenChange={setIsChangePinOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Key className="h-5 w-5 mr-2 text-[#2563EB]" />
              Changer le code PIN
            </DialogTitle>
            <DialogDescription>
              Entrez un nouveau code PIN à 4 chiffres
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="newPin">Nouveau code PIN</Label>
              <Input
                id="newPin"
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={pinData.newPin}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, "");
                  setPinData({ ...pinData, newPin: value });
                }}
                placeholder="4 chiffres"
                className="text-center text-2xl tracking-widest"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPin">Confirmer le code PIN</Label>
              <Input
                id="confirmPin"
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={pinData.confirmPin}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, "");
                  setPinData({ ...pinData, confirmPin: value });
                }}
                placeholder="4 chiffres"
                className="text-center text-2xl tracking-widest"
              />
            </div>

            {pinData.newPin &&
              pinData.newPin.length !== 4 && (
                <p className="text-[#EF4444] text-sm">
                  ⚠️ Le code PIN doit contenir exactement 4 chiffres
                </p>
              )}

            {pinData.newPin &&
              pinData.confirmPin &&
              pinData.newPin !== pinData.confirmPin && (
                <p className="text-[#EF4444] text-sm">
                  ⚠️ Les codes PIN ne correspondent pas
                </p>
              )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsChangePinOpen(false);
                setPinData({
                  currentPin: "",
                  newPin: "",
                  confirmPin: "",
                });
              }}
            >
              Annuler
            </Button>
            <Button
              onClick={handleChangePin}
              disabled={
                pinData.newPin.length !== 4 ||
                pinData.newPin !== pinData.confirmPin
              }
              className="bg-[#2563EB] hover:bg-[#1E40AF]"
            >
              <Save className="h-4 w-4 mr-2" />
              Modifier
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: Stats */}
      <Dialog open={isStatsDialogOpen} onOpenChange={setIsStatsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <BarChart3 className="h-5 w-5 mr-2 text-[#2563EB]" />
              Statistiques détaillées
            </DialogTitle>
            <DialogDescription>
              Vue d'ensemble de votre activité
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {isLoadingStats ? (
              <div className="text-center py-8">
                <p className="text-[#6B7280]">Chargement...</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <Card className="p-4 bg-gradient-to-br from-[#2563EB]/5 to-[#60A5FA]/5 border-[#2563EB]/20">
                  <p className="text-[#6B7280] text-sm">Cours créés</p>
                  <p className="text-[#1F2937] text-3xl mt-2">
                    {stats.totalCourses}
                  </p>
                </Card>
                <Card className="p-4 bg-gradient-to-br from-[#10B981]/5 to-[#34D399]/5 border-[#10B981]/20">
                  <p className="text-[#6B7280] text-sm">Sessions actives</p>
                  <p className="text-[#1F2937] text-3xl mt-2">
                    {stats.activeSessions}
                  </p>
                </Card>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsStatsDialogOpen(false)}
            >
              Fermer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
