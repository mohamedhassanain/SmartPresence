import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity } from "react-native";
import {
  ArrowLeft,
  Mail,
  AlertCircle,
  CheckCircle2,
} from "lucide-react-native"; // Assuming lucide-react-native for icons
import { useNavigation } from "@react-navigation/native";

interface ForgotPasswordProps {
  // onBack, onCodeSent will be handled by navigation
  role: "student" | "professor";
}

export function ForgotPassword({ role }: ForgotPasswordProps) {
  const navigation = useNavigation();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [demoCode, setDemoCode] = useState("");

  const handleSubmit = async () => {
    setError("");
    setSuccess(false);
    setIsLoading(true);

    // TODO: Implement actual password reset initiation with backend
    // const { initiatePasswordReset } = await import(
    //   "../lib/auth"
    // );

    // Simuler un délai réseau
    setTimeout(() => {
      // const result = initiatePasswordReset(email, role);
      const result = { success: true, code: "123456" }; // Simulated result

      setIsLoading(false);

      if (result.success) {
        setSuccess(true);
        if (result.code) {
          setDemoCode(result.code);
          // Après 2 secondes, passer à l'écran de vérification
          setTimeout(() => {
            navigation.navigate("ResetPassword" as never, { email, initialCode: result.code, role } as never);
          }, 2000);
        }
      } else {
        setError(
          // result.error || "Erreur lors de l'envoi du code",
          "Erreur lors de l'envoi du code (simulé)"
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
            <View className="w-16 h-16 mx-auto mb-4 bg-[#2563EB]/10 rounded-2xl flex items-center justify-center">
              <Mail className="h-8 w-8 text-[#2563EB]" />
            </View>
            <Text className="text-[#1F2937] text-2xl">
              Mot de passe oublié
            </Text>
            <Text className="text-[#6B7280] mt-2">
              {success
                ? "Code envoyé avec succès !"
                : "Entrez votre adresse email pour recevoir un code de réinitialisation"}
            </Text>
          </View>

          {success ? (
            <View className="space-y-6">
              <View className="bg-[#10B981]/10 border-[#10B981]/30 p-4 rounded-md flex-row items-center">
                <CheckCircle2 className="h-4 w-4 text-[#10B981] mr-2" />
                <Text className="text-[#065F46] flex-1">
                  Un code de vérification a été envoyé à votre
                  adresse email.
                </Text>
              </View>

              {demoCode && (
                <View className="p-4 bg-[#60A5FA]/10 rounded-lg border border-[#60A5FA]/30">
                  <Text className="text-sm text-[#1E40AF] mb-2">
                    🔐 Code de démonstration :
                  </Text>
                  <Text className="text-2xl text-[#1F2937] text-center tracking-widest">
                    {demoCode}
                  </Text>
                  <Text className="text-xs text-[#6B7280] mt-2 text-center">
                    En production, ce code serait envoyé par
                    email
                  </Text>
                </View>
              )}

              <Text className="text-sm text-[#6B7280] text-center">
                Redirection en cours...
              </Text>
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

              <View className="space-y-2">
                <Text className="text-sm font-medium text-[#1F2937]">Adresse email</Text>
                <View className="relative flex-row items-center border border-gray-300 rounded-lg h-12 px-3">
                  <Mail className="h-5 w-5 text-[#6B7280] mr-2" />
                  <TextInput
                    placeholder={
                      role === "student"
                        ? "votre.email@ecole.fr"
                        : "professeur@ecole.fr"
                    }
                    value={email}
                    onChangeText={setEmail}
                    className="flex-1 text-base text-[#1F2937]"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    required
                    editable={!isLoading}
                  />
                </View>
              </View>

              <TouchableOpacity
                onPress={handleSubmit}
                className={`w-full h-12 bg-[#2563EB] rounded-lg flex items-center justify-center ${isLoading ? "opacity-50" : ""}`}
                disabled={isLoading}
              >
                <Text className="text-white text-lg font-medium">
                  {isLoading
                    ? "Envoi en cours..."
                    : "Envoyer le code"}
                </Text>
              </TouchableOpacity>

              <Text className="text-sm text-[#6B7280] text-center">
                Vous vous souvenez de votre mot de passe ?{" "}
                <Text
                  onPress={() => navigation.goBack()}
                  className="text-[#2563EB] underline"
                >
                  Se connecter
                </Text>
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
