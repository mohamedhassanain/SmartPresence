import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity } from "react-native";
import {
  ArrowLeft,
  Mail,
  Lock,
  AlertCircle,
} from "lucide-react-native"; // Assuming lucide-react-native for icons
import { useNavigation } from "@react-navigation/native";

interface LoginStudentProps {
  // onBack, onLogin, onForgotPassword will be handled by navigation and context
  error?: string;
}

export function LoginStudent({ error }: LoginStudentProps) {
  const navigation = useNavigation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = (email: string, password: string) => {
    // This will eventually call the backend authentication
    console.log("Attempting login with:", email, password);
    // For now, simulate success and navigate
    if (email === "student@example.com" && password === "password") {
      navigation.navigate("PinCode" as never); // Navigate to PIN verification
    } else {
      // Simulate error
      // setError("Invalid credentials");
    }
  };

  const handleSubmit = () => {
    handleLogin(email, password);
  };

  return (
    <View className="flex-1 bg-[#F9FAFB]">
      {/* Header */}
      <View className="bg-white border-b border-gray-200 p-4">
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          className="flex-row items-center"
        >
          <ArrowLeft className="h-5 w-5 mr-2 text-[#6B7280]" />
          <Text className="text-[#6B7280] text-base">Retour</Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <View className="flex-1 items-center justify-center p-4">
        <View className="w-full max-w-md space-y-8">
          <View className="text-center">
            <Text className="text-[#1F2937] text-2xl">
              Connexion Étudiant
            </Text>
            <Text className="text-[#6B7280] mt-2">
              Connectez-vous à votre compte
            </Text>
          </View>

          <View className="space-y-6">
            {error && (
              <View className="bg-[#EF4444]/10 border-[#EF4444]/30 p-4 rounded-md flex-row items-center">
                <AlertCircle className="h-4 w-4 text-[#EF4444] mr-2" />
                <Text className="text-[#991B1B] flex-1">
                  {error}
                </Text>
              </View>
            )}

            <View className="space-y-2">
              <Text className="text-sm font-medium text-[#1F2937]">Email / Identifiant</Text>
              <View className="relative flex-row items-center border border-gray-300 rounded-lg h-12 px-3">
                <Mail className="h-5 w-5 text-[#6B7280] mr-2" />
                <TextInput
                  placeholder="votre.email@ecole.fr"
                  value={email}
                  onChangeText={setEmail}
                  className="flex-1 text-base text-[#1F2937]"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  required
                />
              </View>
            </View>

            <View className="space-y-2">
              <Text className="text-sm font-medium text-[#1F2937]">Mot de passe</Text>
              <View className="relative flex-row items-center border border-gray-300 rounded-lg h-12 px-3">
                <Lock className="h-5 w-5 text-[#6B7280] mr-2" />
                <TextInput
                  placeholder="••••••••"
                  value={password}
                  onChangeText={setPassword}
                  className="flex-1 text-base text-[#1F2937]"
                  secureTextEntry
                  required
                />
              </View>
            </View>

            <TouchableOpacity
              onPress={handleSubmit}
              className="w-full h-12 bg-[#2563EB] hover:bg-[#1E40AF] rounded-lg flex items-center justify-center"
            >
              <Text className="text-white text-lg font-medium">Se connecter</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation.navigate("ForgotPassword" as never)} // Navigate to ForgotPassword
              className="w-full flex items-center justify-center"
            >
              <Text className="text-[#2563EB] text-base underline">Mot de passe oublié ?</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
}
