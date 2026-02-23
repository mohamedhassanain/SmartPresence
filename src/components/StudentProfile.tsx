import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  Calendar,
  MapPin,
  Shield,
  Bell,
  LogOut,
  Camera,
  Info,
  GraduationCap,
  Users,
  BookOpen,
} from "lucide-react";
import { Card } from "./ui/card";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "./ui/avatar";
import { Switch } from "./ui/switch";
import { Button } from "./ui/button";
import { Separator } from "./ui/separator";
import { type User as UserType } from "../types";
import { SecurityInfo } from "./SecurityInfo";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";

interface StudentProfileProps {
  onBack: () => void;
  user: UserType;
  onLogout: () => void;
}

export function StudentProfile({
  onBack,
  user,
  onLogout,
}: StudentProfileProps) {
  const [showSecurityInfo, setShowSecurityInfo] =
    useState(false);

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col pb-24">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <button
            onClick={onBack}
            className="flex items-center text-[#6B7280] hover:text-[#1F2937]"
          >
            <ArrowLeft className="h-5 w-5 mr-2" />
            Retour
          </button>
          <h2 className="text-[#1F2937]">Profil</h2>
          <div className="w-20" />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-4">
        <div className="space-y-4 max-w-2xl mx-auto">
          {/* Profile Header */}
          <Card className="p-6 rounded-xl text-center">
            <div className="relative inline-block mb-4">
              <Avatar className="h-24 w-24">
                <AvatarImage
                  src={user.avatar}
                  alt={user.firstName}
                />
                <AvatarFallback className="text-2xl">
                  {user.firstName[0]}
                  {user.lastName[0]}
                </AvatarFallback>
              </Avatar>
              <button className="absolute bottom-0 right-0 w-8 h-8 bg-[#2563EB] rounded-full flex items-center justify-center text-white hover:bg-[#1E40AF] transition-colors">
                <Camera className="h-4 w-4" />
              </button>
            </div>
            <h3 className="text-[#1F2937] text-xl">
              {user.firstName} {user.lastName}
            </h3>
            <p className="text-[#6B7280]">{user.email}</p>
            <div className="flex items-center justify-center gap-2 mt-3">
              <span className="px-3 py-1 bg-[#2563EB]/10 text-[#2563EB] rounded-full text-sm">
                Étudiant
              </span>
            </div>
          </Card>

          {/* Personal Information */}
          <Card className="p-4 rounded-xl">
            <h3 className="text-[#1F2937] mb-4">
              Informations personnelles
            </h3>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#F9FAFB] rounded-lg flex items-center justify-center">
                  <User className="h-5 w-5 text-[#6B7280]" />
                </div>
                <div className="flex-1">
                  <p className="text-[#6B7280] text-sm">
                    Nom complet
                  </p>
                  <p className="text-[#1F2937]">
                    {user.firstName} {user.lastName}
                  </p>
                </div>
              </div>

              <Separator />

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#F9FAFB] rounded-lg flex items-center justify-center">
                  <Mail className="h-5 w-5 text-[#6B7280]" />
                </div>
                <div className="flex-1">
                  <p className="text-[#6B7280] text-sm">
                    Email
                  </p>
                  <p className="text-[#1F2937]">{user.email}</p>
                </div>
              </div>

              <Separator />

              {user.telephoneEtudiant && (
                <>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#F9FAFB] rounded-lg flex items-center justify-center">
                      <Phone className="h-5 w-5 text-[#6B7280]" />
                    </div>
                    <div className="flex-1">
                      <p className="text-[#6B7280] text-sm">
                        Téléphone étudiant
                      </p>
                      <p className="text-[#1F2937]">
                        {user.telephoneEtudiant}
                      </p>
                    </div>
                  </div>
                  <Separator />
                </>
              )}

              {user.telephoneConseiller && (
                <>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#F9FAFB] rounded-lg flex items-center justify-center">
                      <Phone className="h-5 w-5 text-[#2563EB]" />
                    </div>
                    <div className="flex-1">
                      <p className="text-[#6B7280] text-sm">
                        Téléphone conseiller
                      </p>
                      <p className="text-[#1F2937]">
                        {user.telephoneConseiller}
                      </p>
                    </div>
                  </div>
                  <Separator />
                </>
              )}

              {user.yearLevel && (
                <>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#F9FAFB] rounded-lg flex items-center justify-center">
                      <GraduationCap className="h-5 w-5 text-[#6B7280]" />
                    </div>
                    <div className="flex-1">
                      <p className="text-[#6B7280] text-sm">
                        Niveau scolaire
                      </p>
                      <p className="text-[#1F2937]">
                        {user.yearLevel === "1"
                          ? "1ère année"
                          : user.yearLevel === "2"
                          ? "2ème année"
                          : user.yearLevel === "3"
                          ? "3ème année"
                          : user.yearLevel === "4"
                          ? "4ème année"
                          : "5ème année"}
                      </p>
                    </div>
                  </div>
                  <Separator />
                </>
              )}

              {user.anneeScolaire && (
                <>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#F9FAFB] rounded-lg flex items-center justify-center">
                      <Calendar className="h-5 w-5 text-[#6B7280]" />
                    </div>
                    <div className="flex-1">
                      <p className="text-[#6B7280] text-sm">
                        Année scolaire
                      </p>
                      <p className="text-[#1F2937]">
                        {user.anneeScolaire}
                      </p>
                    </div>
                  </div>
                  <Separator />
                </>
              )}

              {user.filiere && (
                <>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#F9FAFB] rounded-lg flex items-center justify-center">
                      <BookOpen className="h-5 w-5 text-[#6B7280]" />
                    </div>
                    <div className="flex-1">
                      <p className="text-[#6B7280] text-sm">
                        Filière
                      </p>
                      <p className="text-[#1F2937]">
                        {user.filiere}
                      </p>
                    </div>
                  </div>
                  <Separator />
                </>
              )}

              {user.groupe && (
                <>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#F9FAFB] rounded-lg flex items-center justify-center">
                      <Users className="h-5 w-5 text-[#6B7280]" />
                    </div>
                    <div className="flex-1">
                      <p className="text-[#6B7280] text-sm">
                        Groupe
                      </p>
                      <p className="text-[#1F2937]">
                        Groupe {user.groupe}
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </Card>

          {/* Privacy & Security */}
          <Card className="p-4 rounded-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-[#2563EB]" />
                <h3 className="text-[#1F2937]">
                  Confidentialité et sécurité
                </h3>
              </div>
              <Dialog
                open={showSecurityInfo}
                onOpenChange={setShowSecurityInfo}
              >
                <DialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-[#2563EB]"
                  >
                    <Info className="h-4 w-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>
                      Système de sécurité
                    </DialogTitle>
                    <DialogDescription>
                      Découvrez les mesures de sécurité mises en place pour protéger votre compte
                    </DialogDescription>
                  </DialogHeader>
                  <SecurityInfo />
                </DialogContent>
              </Dialog>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-[#1F2937]">
                    Reconnaissance faciale
                  </p>
                  <p className="text-[#6B7280] text-sm">
                    Autoriser la détection automatique
                  </p>
                </div>
                <Switch defaultChecked />
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-[#1F2937]">
                    Données biométriques
                  </p>
                  <p className="text-[#6B7280] text-sm">
                    Stocker les données localement
                  </p>
                </div>
                <Switch defaultChecked />
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-[#1F2937]">
                    Historique des présences
                  </p>
                  <p className="text-[#6B7280] text-sm">
                    Visible par les professeurs
                  </p>
                </div>
                <Switch defaultChecked />
              </div>
            </div>
          </Card>

          {/* Notifications */}
          <Card className="p-4 rounded-xl">
            <div className="flex items-center gap-2 mb-4">
              <Bell className="h-5 w-5 text-[#F59E0B]" />
              <h3 className="text-[#1F2937]">Notifications</h3>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-[#1F2937]">
                    Rappels de présence
                  </p>
                  <p className="text-[#6B7280] text-sm">
                    Avant chaque cours
                  </p>
                </div>
                <Switch defaultChecked />
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-[#1F2937]">
                    Alertes d'absence
                  </p>
                  <p className="text-[#6B7280] text-sm">
                    En cas d'absence détectée
                  </p>
                </div>
                <Switch defaultChecked />
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-[#1F2937]">
                    Résumés hebdomadaires
                  </p>
                  <p className="text-[#6B7280] text-sm">
                    Statistiques chaque lundi
                  </p>
                </div>
                <Switch />
              </div>
            </div>
          </Card>

          {/* Permissions History */}
          <Card className="p-4 rounded-xl">
            <h3 className="text-[#1F2937] mb-4">
              Historique des autorisations
            </h3>
            <div className="space-y-3">
              <div className="p-3 bg-[#F9FAFB] rounded-lg">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[#1F2937] text-sm">
                    Reconnaissance faciale
                  </p>
                  <span className="text-[#10B981] text-xs">
                    Accordée
                  </span>
                </div>
                <p className="text-[#6B7280] text-xs">
                  26 Oct 2025 - 08:00
                </p>
              </div>
              <div className="p-3 bg-[#F9FAFB] rounded-lg">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[#1F2937] text-sm">
                    Caméra
                  </p>
                  <span className="text-[#10B981] text-xs">
                    Accordée
                  </span>
                </div>
                <p className="text-[#6B7280] text-xs">
                  26 Oct 2025 - 08:00
                </p>
              </div>
              <div className="p-3 bg-[#F9FAFB] rounded-lg">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[#1F2937] text-sm">
                    Notifications
                  </p>
                  <span className="text-[#10B981] text-xs">
                    Accordée
                  </span>
                </div>
                <p className="text-[#6B7280] text-xs">
                  25 Oct 2025 - 14:30
                </p>
              </div>
            </div>
          </Card>

          {/* Logout */}
          <Button
            onClick={onLogout}
            variant="outline"
            className="w-full h-12 rounded-lg text-[#EF4444] border-[#EF4444] hover:bg-[#EF4444]/10"
          >
            <LogOut className="h-5 w-5 mr-2" />
            Se déconnecter
          </Button>

          {/* App Version */}
          <p className="text-center text-[#6B7280] text-sm">
            Version 1.0.0
          </p>
        </div>
      </div>
    </div>
  );
}