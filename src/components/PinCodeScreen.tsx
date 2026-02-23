import { useState, useEffect } from "react";
import { Button } from "./ui/button";
import { Alert, AlertDescription } from "./ui/alert";
import { AlertCircle } from "lucide-react";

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
      console.log("DEBUG PinCodeScreen: PIN length reached, calling onVerify.");
      setTimeout(() => onVerify(pin), 300);
    }
  }, [pin, onVerify]);

  // Reset PIN when error occurs
  useEffect(() => {
    if (error) {
      console.log("DEBUG PinCodeScreen: Error received, resetting PIN.");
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
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-[#1F2937] text-2xl">Code PIN</h2>
          <p className="text-[#6B7280]">
            Entrez votre code de sécurité
          </p>
        </div>

        {/* PIN Display */}
        <div className="flex justify-center gap-4 py-8">
          {[0, 1, 2, 3].map((index) => (
            <div
              key={index}
              className="w-14 h-14 rounded-xl bg-white border-2 border-gray-200 flex items-center justify-center"
            >
              {pin[index] && (
                <div className="w-3 h-3 rounded-full bg-[#2563EB]" />
              )}
            </div>
          ))}
        </div>

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <button
              key={num}
              onClick={() => handleNumberClick(num.toString())}
              className="h-16 bg-white rounded-xl hover:bg-gray-50 transition-colors shadow-sm border border-gray-100"
            >
              <span className="text-[#1F2937] text-xl">
                {num}
              </span>
            </button>
          ))}
          <button
            onClick={handleClear}
            className="h-16 bg-white rounded-xl hover:bg-gray-50 transition-colors shadow-sm border border-gray-100"
          >
            <span className="text-[#6B7280]">Effacer</span>
          </button>
          <button
            onClick={() => handleNumberClick("0")}
            className="h-16 bg-white rounded-xl hover:bg-gray-50 transition-colors shadow-sm border border-gray-100"
          >
            <span className="text-[#1F2937] text-xl">0</span>
          </button>
          <button
            onClick={handleDelete}
            className="h-16 bg-white rounded-xl hover:bg-gray-50 transition-colors shadow-sm border border-gray-100"
          >
            <span className="text-[#6B7280]">←</span>
          </button>
        </div>

        <Button
          variant="ghost"
          className="w-full text-[#2563EB]"
        >
          Renvoyer le code
        </Button>
      </div>
    </div>
  );
}
