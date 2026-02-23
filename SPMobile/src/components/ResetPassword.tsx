import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity } from "react-native";
import {
  ArrowLeft,
  Lock,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
} from "lucide-react-native"; // Assuming lucide-react-native for icons
import { useNavigation, useRoute } from "@react-navigation/native";

interface ResetPasswordRouteParams {
  email: string;
  initialCode?: string;
  role: "student" | "professor";
}

export function ResetPassword() {
  const navigation = useNavigation();
  const route = useRoute();
  const { email, initialCode, role } = route.params as ResetPasswordRouteParams;

  const [code, setCode] = useState(initialCode || "");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const validatePassword = (
    password: string,
  ): string | null => {
    if (password.length < 8) {
      return "Le mot de passe doit contenir au moins 8 caractères";
    }
    if (!/[A-Z]/.test(password)) {
      return "Le mot de passe doit contenir au moins une majuscule";
    }
    if (!/[a-z]/.test(password)) {
      return "Le mot de passe doit contenir au moins une minuscule";
    }
    if (!/[0-9]/.test(password)) {
      return "Le mot de passe doit contenir au moins un chiffre";
    }
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      return "Le mot de passe doit contenir au moins un caractère spécial";
    }
    return null;
  };

  const handleSubmit = async () => {
    setError("");
    setSuccess(false);

    // Vérifier que les mots de passe correspondent
    if (newPassword !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas");
      return;
    }

    // Valider le mot de passe
    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    setIsLoading(true);

    // TODO: Implement actual password reset with backend
    // const { resetPassword } = await import("../lib/auth");

    // Simuler un délai réseau
    setTimeout(() => {
      // const result = resetPassword(email, code, newPassword);
      const result = { success: true }; // Simulated result

      setIsLoading(false);

      if (result.success) {
        setSuccess(true);
        // Rediriger après 2 secondes
        setTimeout(() => {
          if (role === "student") {
            navigation.navigate("LoginStudent" as never);
          } else {
            navigation.navigate("LoginProfessor" as never);
          }
        }, 2000);
      } else {
        setError(
          // result.error ||
          "Erreur lors de la réinitialisation du mot de passe (simulé)",
        );
      }
    }, 1000);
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
            <View className="w-16 h-16 mx-auto mb-4 bg-[#10B981]/10 rounded-2xl flex items-center justify-center">
              <Lock className="h-8 w-8 text-[#10B981]" />
            </View>
            <Text className="text-[#1F2937] text-2xl">
              Réinitialiser le mot de passe
            </Text>
            <Text className="text-[#6B7280] mt-2">
              {success
                ? "Mot de passe modifié avec succès !"
                : "Entrez le code reçu et votre nouveau mot de passe"}
            </Text>
          </View>

          {success ? (
            <View className="space-y-6">
              <View className="bg-[#10B981]/10 border-[#10B981]/30 p-4 rounded-md flex-row items-center">
                <CheckCircle2 className="h-4 w-4 text-[#10B981] mr-2" />
                <Text className="text-[#065F46] flex-1">
                  Votre mot de passe a été réinitialisé avec
                  succès. Vous pouvez maintenant vous connecter
                  avec votre nouveau mot de passe.
                </Text>
              </View>

              <View className="text-center">
                <View className="inline-flex items-center justify-center w-16 h-16 bg-[#10B981]/20 rounded-full mb-4">
                  <CheckCircle2 className="h-8 w-8 text-[#10B981]" />
                </View>
                <Text className="text-sm text-[#6B7280]">
                  Redirection vers la page de connexion...
                </Text>
              </View>
            </View>
          ) : (
            <View className="space-y-6">
              {error && (
                <View className="bg-[#EF4444]/10 border-[#EF4444]/30 p-4 rounded-md flex-row items-center">
                  <AlertCircle className="h-4 w-4 text-[#EF4444] mr-2" />
                  <Text className="text-[#991B1B] flex-1">
                    {error}
                  </Text>
                </View>
              )}

              <View className="p-4 bg-[#60A5FA]/10 rounded-lg border border-[#60A5FA]/30">
                <Text className="text-sm text-[#1E40AF]">
                  <Text className="font-bold">Email :</Text> {email}
                </Text>
              </View>

              <View className="space-y-2">
                <Text className="text-sm font-medium text-[#1F2937]">
                  Code de vérification
                </Text>
                <TextInput
                  placeholder="Entrez le code à 6 chiffres"
                  value={code}
                  onChangeText={setCode}
                  className="h-12 rounded-lg text-center tracking-widest border border-gray-300 px-3 text-base"
                  maxLength={6}
                  required
                  editable={!isLoading}
                />
              </View>

              <View className="space-y-2">
                <Text className="text-sm font-medium text-[#1F2937]">
                  Nouveau mot de passe
                </Text>
                <View className="relative flex-row items-center border border-gray-300 rounded-lg h-12 px-3">
                  <Lock className="h-5 w-5 text-[#6B7280] mr-2" />
                  <TextInput
                    placeholder="••••••••"
                    value={newPassword}
                    onChangeText={setNewPassword}
                    className="flex-1 text-base text-[#1F2937]"
                    secureTextEntry={!showPassword}
                    required
                    editable={!isLoading}
                  />
                  <TouchableOpacity
                    onPress={() =>
                      setShowPassword(!showPassword)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5 text-[#6B7280]" />
                    ) : (
                      <Eye className="h-5 w-5 text-[#6B7280]" />
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              <View className="space-y-2">
                <Text className="text-sm font-medium text-[#1F2937]">
                  Confirmer le mot de passe
                </Text>
                <View className="relative flex-row items-center border border-gray-300 rounded-lg h-12 px-3">
                  <Lock className="h-5 w-5 text-[#6B7280] mr-2" />
                  <TextInput
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    className="flex-1 text-base text-[#1F2937]"
                    secureTextEntry={!showConfirmPassword}
                    required
                    editable={!isLoading}
                  />
                  <TouchableOpacity
                    onPress={() =>
                      setShowConfirmPassword(
                        !showConfirmPassword,
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-5 w-5 text-[#6B7280]" />
                    ) : (
                      <Eye className="h-5 w-5 text-[#6B7280]" />
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              <View className="p-3 bg-[#6B7280]/5 rounded-lg">
                <Text className="text-xs text-[#6B7280] mb-2">
                  Le mot de passe doit contenir :
                </Text>
                <View className="text-xs text-[#6B7280] space-y-1">
                  <Text
                    className={
                      newPassword.length >= 8
                        ? "text-[#10B981]"
                        : ""
                    }
                  >
                    • Au moins 8 caractères
                  </Text>
                  <Text
                    className={
                      /[A-Z]/.test(newPassword)
                        ? "text-[#10B981]"
                        : ""
                    }
                  >
                    • Une lettre majuscule
                  </Text>
                  <Text
                    className={
                      /[a-z]/.test(newPassword)
                        ? "text-[#10B981]"
                        : ""
                    }
                  >
                    • Une lettre minuscule
                  </Text>
                  <Text
                    className={
                      /[0-9]/.test(newPassword)
                        ? "text-[#10B981]"
                        : ""
                    }
                  >
                    • Un chiffre
                  </Text>
                  <Text
                    className={
                      /[!@#$%^&*(),.?":{}|<>]/.test(newPassword)
                        ? "text-[#10B981]"
                        : ""
                    }
                  >
                    • Un caractère spécial (!@#$%^&*...)
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={handleSubmit}
                className={`w-full h-12 bg-[#10B981] rounded-lg flex items-center justify-center ${isLoading ? "opacity-50" : ""}`}
                disabled={isLoading}
              >
                <Text className="text-white text-lg font-medium">
                  {isLoading
                    ? "Réinitialisation en cours..."
                    : "Réinitialiser le mot de passe"}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
