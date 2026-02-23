import React, { useState, useRef } from "react";
import { View, Text, TextInput, TouchableOpacity } from "react-native";
import {
  ArrowLeft,
  Mail,
  Lock,
  Shield,
  AlertCircle,
} from "lucide-react-native"; // Assuming lucide-react-native for icons
import { useNavigation } from "@react-navigation/native";

interface LoginProfessorProps {
  // onBack, onLogin, onForgotPassword will be handled by navigation and context
  error?: string;
}

export function LoginProfessor({ error }: LoginProfessorProps) {
  const navigation = useNavigation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState<"credentials" | "2fa">(
    "credentials",
  );
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const codeInputRefs = useRef<Array<TextInput | null>>([]);

  const handleLogin = (email: string, password: string) => {
    // This will eventually call the backend authentication
    console.log("Attempting professor login with:", email, password);
    // For now, simulate success and move to 2FA step
    if (email === "professor@example.com" && password === "password") {
      setStep("2fa");
    } else {
      // Simulate error
      // setError("Invalid credentials");
    }
  };

  const handleCredentialsSubmit = () => {
    handleLogin(email, password);
  };

  const handleCodeChange = (index: number, value: string) => {
    if (value.length <= 1 && /^\d*$/.test(value)) {
      const newCode = [...code];
      newCode[index] = value;
      setCode(newCode);

      // Auto-focus next input
      if (value && index < 5) {
        codeInputRefs.current[index + 1]?.focus();
      }

      // Auto-submit when all fields filled
      if (
        index === 5 &&
        value &&
        newCode.every((c) => c !== "")
      ) {
        // Simulate 2FA verification
        console.log("2FA code entered:", newCode.join(""));
        navigation.navigate("ProfessorDashboard" as never); // Navigate to Professor Dashboard
      }
    }
  };

  const handleKeyDown = (
    index: number,
    key: string,
  ) => {
    if (key === "Backspace" && !code[index] && index > 0) {
      codeInputRefs.current[index - 1]?.focus();
    }
  };

  return (
    <View className="flex-1 bg-[#F9FAFB]">
      {/* Header */}
      <View className="bg-white border-b border-gray-200 p-4">
        <TouchableOpacity
          onPress={
            step === "2fa"
              ? () => setStep("credentials")
              : () => navigation.goBack()
          }
          className="flex-row items-center"
        >
          <ArrowLeft className="h-5 w-5 mr-2 text-[#6B7280]" />
          <Text className="text-[#6B7280] text-base">Retour</Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <View className="flex-1 items-center justify-center p-4">
        <View className="w-full max-w-md space-y-8">
          {step === "credentials" ? (
            <>
              <View className="text-center">
                <View className="w-16 h-16 mx-auto mb-4 bg-[#2563EB]/10 rounded-2xl flex items-center justify-center">
                  <Shield className="h-8 w-8 text-[#2563EB]" />
                </View>
                <Text className="text-[#1F2937] text-2xl">
                  Connexion Professeur
                </Text>
                <Text className="text-[#6B7280] mt-2">
                  Accès sécurisé avec authentification à deux
                  facteurs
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
                  <Text className="text-sm font-medium text-[#1F2937]">
                    Email professionnel
                  </Text>
                  <View className="relative flex-row items-center border border-gray-300 rounded-lg h-12 px-3">
                    <Mail className="h-5 w-5 text-[#6B7280] mr-2" />
                    <TextInput
                      placeholder="professeur@ecole.fr"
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
                  onPress={handleCredentialsSubmit}
                  className="w-full h-12 bg-[#2563EB] hover:bg-[#1E40AF] rounded-lg flex items-center justify-center"
                >
                  <Text className="text-white text-lg font-medium">Continuer</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => navigation.navigate("ForgotPassword" as never)}
                  className="w-full flex items-center justify-center"
                >
                  <Text className="text-[#2563EB] text-base underline">Mot de passe oublié ?</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <View className="text-center">
                <View className="w-16 h-16 mx-auto mb-4 bg-[#10B981]/10 rounded-2xl flex items-center justify-center">
                  <Shield className="h-8 w-8 text-[#10B981]" />
                </View>
                <Text className="text-[#1F2937] text-2xl">
                  Vérification à deux facteurs
                </Text>
                <Text className="text-[#6B7280] mt-2">
                  Entrez le code à 6 chiffres envoyé sur votre
                  téléphone
                </Text>
              </View>

              <View className="p-6 rounded-xl bg-white shadow-md">
                <View className="flex-row justify-center gap-2 mb-6">
                  {code.map((digit, index) => (
                    <TextInput
                      key={index}
                      ref={(ref) => (codeInputRefs.current[index] = ref)}
                      maxLength={1}
                      value={digit}
                      onChangeText={(value) =>
                        handleCodeChange(index, value)
                      }
                      onKeyPress={({ nativeEvent: { key } }) => handleKeyDown(index, key)}
                      className="w-12 h-14 text-center border-2 border-gray-200 rounded-lg focus:border-[#2563EB] text-lg"
                      keyboardType="numeric"
                    />
                  ))}
                </View>

                <TouchableOpacity
                  onPress={() =>
                    code.every((c) => c !== "") && navigation.navigate("ProfessorDashboard" as never)
                  }
                  disabled={!code.every((c) => c !== "")}
                  className={`w-full h-12 bg-[#2563EB] rounded-lg flex items-center justify-center ${!code.every((c) => c !== "") ? "opacity-50" : ""}`}
                >
                  <Text className="text-white text-lg font-medium">Vérifier</Text>
                </TouchableOpacity>
              </View>

              <View className="text-center space-y-3">
                <Text className="text-[#6B7280] text-sm">
                  Vous n'avez pas reçu le code ?
                </Text>
                <TouchableOpacity
                  onPress={() => console.log("Resend code")} // Implement resend logic
                  className="flex items-center justify-center"
                >
                  <Text className="text-[#2563EB] text-base">Renvoyer le code</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </View>
    </View>
  );
}
