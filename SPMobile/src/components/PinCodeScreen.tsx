import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { AlertCircle } from "lucide-react-native"; // Assuming lucide-react-native for icons

interface PinCodeScreenProps {
  onVerify: (pin: string) => void;
  error?: string;
}

export function PinCodeScreen({
  onVerify,
  error,
}: PinCodeScreenProps) {
  const [pin, setPin] = useState("");
  const maxLength = 4;

  useEffect(() => {
    if (pin.length === maxLength) {
      // Auto-verify when 4 digits entered
      setTimeout(() => onVerify(pin), 300);
    }
  }, [pin, onVerify]);

  // Reset PIN when error occurs
  useEffect(() => {
    if (error) {
      setPin("");
    }
  }, [error]);

  const handleNumberClick = (num: string) => {
    if (pin.length < maxLength) {
      setPin(pin + num);
    }
  };

  const handleDelete = () => {
    setPin(pin.slice(0, -1));
  };

  const handleClear = () => {
    setPin("");
  };

  return (
    <View className="flex-1 bg-[#F9FAFB] items-center justify-center p-4">
      <View className="w-full max-w-md space-y-8">
        <View className="text-center space-y-2">
          <Text className="text-[#1F2937] text-2xl">Code PIN</Text>
          <Text className="text-[#6B7280]">
            Entrez votre code de sécurité
          </Text>
        </View>

        {/* PIN Display */}
        <View className="flex-row justify-center gap-4 py-8">
          {[0, 1, 2, 3].map((index) => (
            <View
              key={index}
              className="w-14 h-14 rounded-xl bg-white border-2 border-gray-200 flex items-center justify-center"
            >
              {pin[index] && (
                <View className="w-3 h-3 rounded-full bg-[#2563EB]" />
              )}
            </View>
          ))}
        </View>

        {/* Numeric Keypad */}
        <View className="grid grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <TouchableOpacity
              key={num}
              onPress={() => handleNumberClick(num.toString())}
              className="h-16 bg-white rounded-xl active:bg-gray-50 shadow-sm border border-gray-100 flex items-center justify-center"
            >
              <Text className="text-[#1F2937] text-xl">
                {num}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            onPress={handleClear}
            className="h-16 bg-white rounded-xl active:bg-gray-50 shadow-sm border border-gray-100 flex items-center justify-center"
          >
            <Text className="text-[#6B7280]">Effacer</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleNumberClick("0")}
            className="h-16 bg-white rounded-xl active:bg-gray-50 shadow-sm border border-gray-100 flex items-center justify-center"
          >
            <Text className="text-[#1F2937] text-xl">0</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleDelete}
            className="h-16 bg-white rounded-xl active:bg-gray-50 shadow-sm border border-gray-100 flex items-center justify-center"
          >
            <Text className="text-[#6B7280]">←</Text>
          </TouchableOpacity>
        </View>

        {error && (
          <View className="bg-[#EF4444]/10 border-[#EF4444]/30 p-4 rounded-md flex-row items-center mt-4">
            <AlertCircle className="h-4 w-4 text-[#EF4444] mr-2" />
            <Text className="text-[#991B1B] flex-1">
              {error}
            </Text>
          </View>
        )}

        <TouchableOpacity
          onPress={() => console.log("Resend PIN code")} // Implement resend logic
          className="w-full flex items-center justify-center mt-4"
        >
          <Text className="text-[#2563EB] text-base">Renvoyer le code</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
