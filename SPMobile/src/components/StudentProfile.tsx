import React, { useState } from "react";
import { View, Text, TouchableOpacity, Image, Switch, Alert } from "react-native";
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
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";

// Placeholder types for now
interface UserType {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatar: string;
  role: string;
  telephoneEtudiant?: string;
  telephoneConseiller?: string;
  yearLevel?: string;
  anneeScolaire?: string;
  filiere?: string;
  groupe?: string;
}

interface StudentProfileProps {
  user: UserType;
  // onBack and onLogout will be handled by navigation
}

// Placeholder for SecurityInfo - will be a simple alert for now
const SecurityInfo = () => {
  Alert.alert(
    "Système de sécurité",
    "Découvrez les mesures de sécurité mises en place pour protéger votre compte. (Placeholder for detailed info)"
  );
  return null;
};

export function StudentProfile({ user }: StudentProfileProps) {
  const navigation = useNavigation();
  const [showSecurityInfo, setShowSecurityInfo] = useState(false);

  const handleLogout = () => {
    // Implement actual logout logic (clear tokens, etc.)
    console.log("Logging out...");
    navigation.navigate("Welcome" as never); // Navigate to welcome screen
  };

  const getYearLevelText = (yearLevel?: string) => {
    switch (yearLevel) {
      case "1": return "1ère année";
      case "2": return "2ème année";
      case "3": return "3ème année";
      case "4": return "4ème année";
      case "5": return "5ème année";
      default: return "";
    }
  };

  return (
    <View className="flex-1 bg-[#F9FAFB]">
      {/* Header */}
      <View className="bg-white border-b border-gray-200 p-4">
        <View className="flex-row items-center justify-between">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="flex-row items-center"
          >
            <ArrowLeft className="h-5 w-5 mr-2 text-[#6B7280]" />
            <Text className="text-[#6B7280] text-base">Retour</Text>
          </TouchableOpacity>
          <Text className="text-[#1F2937] text-lg font-semibold">Profil</Text>
          <View className="w-20" /> {/* Spacer */}
        </View>
      </View>

      {/* Content */}
      <View className="flex-1 p-4">
        <View className="space-y-4 max-w-2xl mx-auto w-full">
          {/* Profile Header */}
          <View className="p-6 rounded-xl bg-white shadow-sm items-center">
            <View className="relative mb-4">
              <View className="h-24 w-24 rounded-full overflow-hidden bg-gray-200 items-center justify-center">
                {user.avatar ? (
                  <Image source={{ uri: user.avatar }} className="h-full w-full" />
                ) : (
                  <Text className="text-2xl text-gray-600">
                    {user.firstName[0]}{user.lastName[0]}
                  </Text>
                )}
              </View>
              <TouchableOpacity className="absolute bottom-0 right-0 w-8 h-8 bg-[#2563EB] rounded-full flex items-center justify-center">
                <Camera className="h-4 w-4 text-white" />
              </TouchableOpacity>
            </View>
            <Text className="text-[#1F2937] text-xl font-semibold">
              {user.firstName} {user.lastName}
            </Text>
            <Text className="text-[#6B7280] text-base">{user.email}</Text>
            <View className="flex-row items-center justify-center gap-2 mt-3">
              <Text className="px-3 py-1 bg-[#2563EB]/10 text-[#2563EB] rounded-full text-sm">
                Étudiant
              </Text>
            </View>
          </View>

          {/* Personal Information */}
          <View className="p-4 rounded-xl bg-white shadow-sm">
            <Text className="text-[#1F2937] text-lg font-semibold mb-4">
              Informations personnelles
            </Text>
            <View className="space-y-4">
              <View className="flex-row items-center gap-3">
                <View className="w-10 h-10 bg-[#F9FAFB] rounded-lg flex items-center justify-center">
                  <User className="h-5 w-5 text-[#6B7280]" />
                </View>
                <View className="flex-1">
                  <Text className="text-[#6B7280] text-sm">
                    Nom complet
                  </Text>
                  <Text className="text-[#1F2937] text-base">
                    {user.firstName} {user.lastName}
                  </Text>
                </View>
              </View>

              <View className="h-px bg-gray-200" />

              <View className="flex-row items-center gap-3">
                <View className="w-10 h-10 bg-[#F9FAFB] rounded-lg flex items-center justify-center">
                  <Mail className="h-5 w-5 text-[#6B7280]" />
                </View>
                <View className="flex-1">
                  <Text className="text-[#6B7280] text-sm">
                    Email
                  </Text>
                  <Text className="text-[#1F2937] text-base">{user.email}</Text>
                </View>
              </View>

              {user.telephoneEtudiant && (
                <>
                  <View className="h-px bg-gray-200" />
                  <View className="flex-row items-center gap-3">
                    <View className="w-10 h-10 bg-[#F9FAFB] rounded-lg flex items-center justify-center">
                      <Phone className="h-5 w-5 text-[#6B7280]" />
                    </View>
                    <View className="flex-1">
                      <Text className="text-[#6B7280] text-sm">
                        Téléphone étudiant
                      </Text>
                      <Text className="text-[#1F2937] text-base">
                        {user.telephoneEtudiant}
                      </Text>
                    </View>
                  </View>
                </>
              )}

              {user.telephoneConseiller && (
                <>
                  <View className="h-px bg-gray-200" />
                  <View className="flex-row items-center gap-3">
                    <View className="w-10 h-10 bg-[#F9FAFB] rounded-lg flex items-center justify-center">
                      <Phone className="h-5 w-5 text-[#2563EB]" />
                    </View>
                    <View className="flex-1">
                      <Text className="text-[#6B7280] text-sm">
                        Téléphone conseiller
                      </Text>
                      <Text className="text-[#1F2937] text-base">
                        {user.telephoneConseiller}
                      </Text>
                    </View>
                  </View>
                </>
              )}

              {user.yearLevel && (
                <>
                  <View className="h-px bg-gray-200" />
                  <View className="flex-row items-center gap-3">
                    <View className="w-10 h-10 bg-[#F9FAFB] rounded-lg flex items-center justify-center">
                      <GraduationCap className="h-5 w-5 text-[#6B7280]" />
                    </View>
                    <View className="flex-1">
                      <Text className="text-[#6B7280] text-sm">
                        Niveau scolaire
                      </Text>
                      <Text className="text-[#1F2937] text-base">
                        {getYearLevelText(user.yearLevel)}
                      </Text>
                    </View>
                  </View>
                </>
              )}

              {user.anneeScolaire && (
                <>
                  <View className="h-px bg-gray-200" />
                  <View className="flex-row items-center gap-3">
                    <View className="w-10 h-10 bg-[#F9FAFB] rounded-lg flex items-center justify-center">
                      <Calendar className="h-5 w-5 text-[#6B7280]" />
                    </View>
                    <View className="flex-1">
                      <Text className="text-[#6B7280] text-sm">
                        Année scolaire
                      </Text>
                      <Text className="text-[#1F2937] text-base">
                        {user.anneeScolaire}
                      </Text>
                    </View>
                  </View>
                </>
              )}

              {user.filiere && (
                <>
                  <View className="h-px bg-gray-200" />
                  <View className="flex-row items-center gap-3">
                    <View className="w-10 h-10 bg-[#F9FAFB] rounded-lg flex items-center justify-center">
                      <BookOpen className="h-5 w-5 text-[#6B7280]" />
                    </View>
                    <View className="flex-1">
                      <Text className="text-[#6B7280] text-sm">
                        Filière
                      </Text>
                      <Text className="text-[#1F2937] text-base">
                        {user.filiere}
                      </Text>
                    </View>
                  </View>
                </>
              )}

              {user.groupe && (
                <>
                  <View className="h-px bg-gray-200" />
                  <View className="flex-row items-center gap-3">
                    <View className="w-10 h-10 bg-[#F9FAFB] rounded-lg flex items-center justify-center">
                      <Users className="h-5 w-5 text-[#6B7280]" />
                    </View>
                    <View className="flex-1">
                      <Text className="text-[#6B7280] text-sm">
                        Groupe
                      </Text>
                      <Text className="text-[#1F2937] text-base">
                        Groupe {user.groupe}
                      </Text>
                    </View>
                  </View>
                </>
              )}
            </View>
          </View>

          {/* Privacy & Security */}
          <View className="p-4 rounded-xl bg-white shadow-sm">
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-row items-center gap-2">
                <Shield className="h-5 w-5 text-[#2563EB]" />
                <Text className="text-[#1F2937] text-lg font-semibold">
                  Confidentialité et sécurité
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => SecurityInfo()} // Call the placeholder alert
                className="p-2 rounded-md"
              >
                <Info className="h-4 w-4 text-[#2563EB]" />
              </TouchableOpacity>
            </View>
            <View className="space-y-4">
              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <Text className="text-[#1F2937] text-base">
                    Reconnaissance faciale
                  </Text>
                  <Text className="text-[#6B7280] text-sm">
                    Autoriser la détection automatique
                  </Text>
                </View>
                <Switch value={true} />
              </View>

              <View className="h-px bg-gray-200" />

              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <Text className="text-[#1F2937] text-base">
                    Données biométriques
                  </Text>
                  <Text className="text-[#6B7280] text-sm">
                    Stocker les données localement
                  </Text>
                </View>
                <Switch value={true} />
              </View>

              <View className="h-px bg-gray-200" />

              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <Text className="text-[#1F2937] text-base">
                    Historique des présences
                  </Text>
                  <Text className="text-[#6B7280] text-sm">
                    Visible par les professeurs
                  </Text>
                </View>
                <Switch value={true} />
              </View>
            </View>
          </View>

          {/* Notifications */}
          <View className="p-4 rounded-xl bg-white shadow-sm">
            <View className="flex-row items-center gap-2 mb-4">
              <Bell className="h-5 w-5 text-[#F59E0B]" />
              <Text className="text-[#1F2937] text-lg font-semibold">Notifications</Text>
            </View>
            <View className="space-y-4">
              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <Text className="text-[#1F2937] text-base">
                    Rappels de présence
                  </Text>
                  <Text className="text-[#6B7280] text-sm">
                    Avant chaque cours
                  </Text>
                </View>
                <Switch value={true} />
              </View>

              <View className="h-px bg-gray-200" />

              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <Text className="text-[#1F2937] text-base">
                    Alertes d'absence
                  </Text>
                  <Text className="text-[#6B7280] text-sm">
                    En cas d'absence détectée
                  </Text>
                </View>
                <Switch value={true} />
              </View>

              <View className="h-px bg-gray-200" />

              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <Text className="text-[#1F2937] text-base">
                    Résumés hebdomadaires
                  </Text>
                  <Text className="text-[#6B7280] text-sm">
                    Statistiques chaque lundi
                  </Text>
                </View>
                <Switch value={false} />
              </View>
            </View>
          </View>

          {/* Permissions History */}
          <View className="p-4 rounded-xl bg-white shadow-sm">
            <Text className="text-[#1F2937] text-lg font-semibold mb-4">
              Historique des autorisations
            </Text>
            <View className="space-y-3">
              <View className="p-3 bg-[#F9FAFB] rounded-lg">
                <View className="flex-row items-center justify-between mb-1">
                  <Text className="text-[#1F2937] text-sm">
                    Reconnaissance faciale
                  </Text>
                  <Text className="text-[#10B981] text-xs font-semibold">
                    Accordée
                  </Text>
                </View>
                <Text className="text-[#6B7280] text-xs">
                  26 Oct 2025 - 08:00
                </Text>
              </View>
              <View className="p-3 bg-[#F9FAFB] rounded-lg">
                <View className="flex-row items-center justify-between mb-1">
                  <Text className="text-[#1F2937] text-sm">
                    Caméra
                  </Text>
                  <Text className="text-[#10B981] text-xs font-semibold">
                    Accordée
                  </Text>
                </View>
                <Text className="text-[#6B7280] text-xs">
                  26 Oct 2025 - 08:00
                </Text>
              </View>
              <View className="p-3 bg-[#F9FAFB] rounded-lg">
                <View className="flex-row items-center justify-between mb-1">
                  <Text className="text-[#1F2937] text-sm">
                    Notifications
                  </Text>
                  <Text className="text-[#10B981] text-xs font-semibold">
                    Accordée
                  </Text>
                </View>
                <Text className="text-[#6B7280] text-xs">
                  25 Oct 2025 - 14:30
                </Text>
              </View>
            </View>
          </View>

          {/* Logout */}
          <TouchableOpacity
            onPress={handleLogout}
            className="w-full h-12 rounded-lg border border-[#EF4444] flex items-center justify-center"
          >
            <LogOut className="h-5 w-5 mr-2 text-[#EF4444]" />
            <Text className="text-[#EF4444] text-lg font-medium">Se déconnecter</Text>
          </TouchableOpacity>

          {/* App Version */}
          <Text className="text-center text-[#6B7280] text-sm mt-4">
            Version 1.0.0
          </Text>
        </View>
      </View>
    </View>
  );
}
