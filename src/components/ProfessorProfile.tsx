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

interface ProfessorProfileProps {
  onBack: () => void;
  user: UserType;
  onLogout: () => void;
}

export function ProfessorProfile({
  onBack,
  user,
  onLogout,
}: ProfessorProfileProps) {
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
              Prof. {user.firstName} {user.lastName}
            </h3>
            <p className="text-[#6B7280]">{user.email}</p>
            <div className="flex items-center justify-center gap-2 mt-3">
              <span className="px-3 py-1 bg-[#2563EB]/10 text-[#2563EB] rounded-full text-sm">
                Professeur
              </span>
            </div>
          </Card>

          {/* Personal Information */}
          <Card className="p-4 rounded-xl">
            <h3 className="text-[#1F2937] mb-4 flex items-center gap-2">
              <User className="h-5 w-5 text-[#2563EB]" />
              Informations personnelles
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-[#F9FAFB] rounded-lg">
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-[#6B7280]" />
                  <div>
                    <p className="text-[#6B7280] text-sm">Email</p>
                    <p className="text-[#1F2937]">{user.email}</p>
                  </div>
                </div>
              </div>

              {user.telephoneProfesseur && (
                <div className="flex items-center justify-between p-3 bg-[#F9FAFB] rounded-lg">
                  <div className="flex items-center gap-3">
                    <Phone className="h-5 w-5 text-[#6B7280]" />
                    <div>
                      <p className="text-[#6B7280] text-sm">Téléphone</p>
                      <p className="text-[#1F2937]">
                        {user.telephoneProfesseur}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {user.matieres && user.matieres.length > 0 && (
                <div className="flex items-start justify-between p-3 bg-[#F9FAFB] rounded-lg">
                  <div className="flex items-start gap-3">
                    <BookOpen className="h-5 w-5 text-[#6B7280] mt-1" />
                    <div>
                      <p className="text-[#6B7280] text-sm">Matières enseignées</p>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {user.matieres.map((matiere, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-[#2563EB]/10 text-[#2563EB] rounded text-sm"
                          >
                            {matiere}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Security Settings */}
          <Card className="p-4 rounded-xl">
            <h3 className="text-[#1F2937] mb-4 flex items-center gap-2">
              <Shield className="h-5 w-5 text-[#2563EB]" />
              Sécurité
            </h3>
            <div className="space-y-3">
              <button
                onClick={() => setShowSecurityInfo(true)}
                className="w-full flex items-center justify-between p-3 bg-[#F9FAFB] rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Info className="h-5 w-5 text-[#6B7280]" />
                  <div className="text-left">
                    <p className="text-[#1F2937]">
                      Informations de sécurité
                    </p>
                    <p className="text-[#6B7280] text-sm">
                      Code PIN, reconnaissance faciale
                    </p>
                  </div>
                </div>
              </button>
            </div>
          </Card>

          {/* Logout Button */}
          <Button
            onClick={onLogout}
            className="w-full h-12 bg-[#EF4444] hover:bg-[#DC2626] rounded-lg flex items-center justify-center gap-2"
          >
            <LogOut className="h-5 w-5" />
            Se déconnecter
          </Button>
        </div>
      </div>

      {/* Security Info Dialog */}
      <Dialog
        open={showSecurityInfo}
        onOpenChange={setShowSecurityInfo}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Informations de sécurité</DialogTitle>
            <DialogDescription>
              Découvrez les mesures de sécurité mises en place pour protéger votre compte
            </DialogDescription>
          </DialogHeader>
          <SecurityInfo />
        </DialogContent>
      </Dialog>
    </div>
  );
}
