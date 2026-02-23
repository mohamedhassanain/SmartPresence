import { useState } from "react";
import {
  ArrowLeft,
  Mail,
  Lock,
  Shield,
  AlertCircle,
} from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card } from "./ui/card";
import { Alert, AlertDescription } from "./ui/alert";

interface LoginProfessorProps {
  onBack: () => void;
  onLogin: (email: string, password: string) => void;
  onForgotPassword: () => void;
  error?: string;
}

export function LoginProfessor({
  onBack,
  onLogin,
  onForgotPassword,
  error,
}: LoginProfessorProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState<"credentials" | "2fa">(
    "credentials",
  );
  const [code, setCode] = useState(["", "", "", "", "", ""]);

  const handleCredentialsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Authenticate with email and password first
    onLogin(email, password);
    // Note: In a real 2FA flow, we'd move to 2FA step only after successful login
    // For now, the authentication happens directly
  };

  const handleCodeChange = (index: number, value: string) => {
    if (value.length <= 1 && /^\d*$/.test(value)) {
      const newCode = [...code];
      newCode[index] = value;
      setCode(newCode);

      // Auto-focus next input
      if (value && index < 5) {
        const nextInput = document.getElementById(
          `code-${index + 1}`,
        );
        nextInput?.focus();
      }

      // Auto-submit when all fields filled
      if (
        index === 5 &&
        value &&
        newCode.every((c) => c !== "")
      ) {
        setTimeout(() => onLogin(), 300);
      }
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent,
  ) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      const prevInput = document.getElementById(
        `code-${index - 1}`,
      );
      prevInput?.focus();
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <button
          onClick={
            step === "2fa"
              ? () => setStep("credentials")
              : onBack
          }
          className="flex items-center text-[#6B7280] hover:text-[#1F2937]"
        >
          <ArrowLeft className="h-5 w-5 mr-2" />
          Retour
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-8">
          {step === "credentials" ? (
            <>
              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-[#2563EB]/10 rounded-2xl flex items-center justify-center">
                  <Shield className="h-8 w-8 text-[#2563EB]" />
                </div>
                <h2 className="text-[#1F2937] text-2xl">
                  Connexion Professeur
                </h2>
                <p className="text-[#6B7280] mt-2">
                  Accès sécurisé avec authentification à deux
                  facteurs
                </p>
              </div>

              <form
                onSubmit={handleCredentialsSubmit}
                className="space-y-6"
              >
                {error && (
                  <Alert className="bg-[#EF4444]/10 border-[#EF4444]/30">
                    <AlertCircle className="h-4 w-4 text-[#EF4444]" />
                    <AlertDescription className="text-[#991B1B]">
                      {error}
                    </AlertDescription>
                  </Alert>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email">
                    Email professionnel
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[#6B7280]" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="professeur@ecole.fr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-10 h-12 rounded-lg"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Mot de passe</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[#6B7280]" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) =>
                        setPassword(e.target.value)
                      }
                      className="pl-10 h-12 rounded-lg"
                      required
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full h-12 bg-[#2563EB] hover:bg-[#1E40AF] rounded-lg"
                >
                  Continuer
                </Button>

                <button
                  type="button"
                  onClick={onForgotPassword}
                  className="w-full text-[#2563EB] hover:underline"
                >
                  Mot de passe oublié ?
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-[#10B981]/10 rounded-2xl flex items-center justify-center">
                  <Shield className="h-8 w-8 text-[#10B981]" />
                </div>
                <h2 className="text-[#1F2937] text-2xl">
                  Vérification à deux facteurs
                </h2>
                <p className="text-[#6B7280] mt-2">
                  Entrez le code à 6 chiffres envoyé sur votre
                  téléphone
                </p>
              </div>

              <Card className="p-6 rounded-xl">
                <div className="flex justify-center gap-2 mb-6">
                  {code.map((digit, index) => (
                    <input
                      key={index}
                      id={`code-${index}`}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) =>
                        handleCodeChange(index, e.target.value)
                      }
                      onKeyDown={(e) => handleKeyDown(index, e)}
                      className="w-12 h-14 text-center border-2 border-gray-200 rounded-lg focus:border-[#2563EB] focus:outline-none transition-colors"
                    />
                  ))}
                </div>

                <Button
                  onClick={() =>
                    code.every((c) => c !== "") && onLogin()
                  }
                  disabled={!code.every((c) => c !== "")}
                  className="w-full h-12 bg-[#2563EB] hover:bg-[#1E40AF] rounded-lg"
                >
                  Vérifier
                </Button>
              </Card>

              <div className="text-center space-y-3">
                <p className="text-[#6B7280] text-sm">
                  Vous n'avez pas reçu le code ?
                </p>
                <Button
                  variant="ghost"
                  className="text-[#2563EB]"
                >
                  Renvoyer le code
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}