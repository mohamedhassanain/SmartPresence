import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { GraduationCap, UserCircle, Users } from "lucide-react-native"; // Assuming lucide-react-native for icons
import { useNavigation } from "@react-navigation/native";

export interface WelcomeScreenProps {
  // onStudentLogin and onProfessorLogin will be handled by navigation
}

export function WelcomeScreen() {
  const navigation = useNavigation();

  const onStudentLogin = () => {
    navigation.navigate("LoginStudent" as never); // Type assertion for now
  };

  const onProfessorLogin = () => {
    navigation.navigate("LoginProfessor" as never); // Type assertion for now
  };

  return (
    <View className="flex-1 bg-gradient-to-b from-[#2563EB] to-[#1E40AF] items-center justify-center p-4">
      <View className="w-full max-w-md space-y-8 text-center">
        {/* Logo */}
        <View className="space-y-4">
          <View className="w-24 h-24 mx-auto bg-white/10 rounded-3xl flex items-center justify-center backdrop-blur-sm">
            <GraduationCap className="w-14 h-14 text-white" />
          </View>
          <Text className="text-white text-3xl">SmartPresence</Text>
          <Text className="text-white/80">
            École Nationale Supérieure
          </Text>
        </View>

        {/* Role Selection */}
        <View className="space-y-4 pt-8">
          <Text className="text-white/90">
            Sélectionnez votre rôle
          </Text>

          <TouchableOpacity
            className="w-full bg-white text-[#2563EB] hover:bg-white/90 h-14 text-lg font-medium flex items-center justify-center rounded-md"
            onPress={onStudentLogin}
          >
            <UserCircle className="mr-2 h-5 w-5" />
            <Text className="text-[#2563EB] text-lg font-medium">Je suis étudiant</Text>
          </TouchableOpacity>
          <TouchableOpacity
            className="w-full bg-transparent border border-white text-white hover:bg-white/10 hover:text-white h-14 text-lg font-medium flex items-center justify-center rounded-md"
            onPress={onProfessorLogin}
          >
            <GraduationCap className="mr-2 h-5 w-5" />
            <Text className="text-white text-lg font-medium">Je suis professeur</Text>
          </TouchableOpacity>
        </View>

        {/* Version */}
        <View className="pt-8 space-y-2">
          <Text className="text-white/60 text-sm">
            Version 1.0.0
          </Text>
          
          {/* Admin Tools Link */}
          <TouchableOpacity
            onPress={() => navigation.navigate("UserManagement" as never)} // Type assertion for now
            className="inline-flex items-center gap-1 text-white/50 hover:text-white/80 text-xs transition-colors"
          >
            <Users className="h-3 w-3" />
            <Text className="text-white/50 text-xs">Gestion des utilisateurs</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
