import { useState } from "react";
import {
  ArrowLeft,
  Mail,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Alert, AlertDescription } from "./ui/alert";

interface ForgotPasswordProps {
  onBack: () => void;
  onCodeSent: (email: string, code: string) => void;
  role: "student" | "professor";
}

export function ForgotPassword({
  onBack,
  onCodeSent,
  role,
}: ForgotPasswordProps) {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [demoCode, setDemoCode] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);
    setIsLoading(true);

    // Import dynamique pour éviter les problèmes de circular dependencies
    const { initiatePasswordReset } = await import(
      "../lib/auth"
    );

    // Simuler un délai réseau
    setTimeout(() => {
      const result = initiatePasswordReset(email, role);

      setIsLoading(false);

      if (result.success) {
        setSuccess(true);
        if (result.code) {
          setDemoCode(result.code);
          // Après 2 secondes, passer à l'écran de vérification
          setTimeout(() => {
            onCodeSent(email, result.code!);
          }, 2000);
        }
      } else {
        setError(
          result.error || "Erreur lors de l'envoi du code",
        );
      }
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <button
          onClick={onBack}
          className="flex items-center text-[#6B7280] hover:text-[#1F2937]"
        >
          <ArrowLeft className="h-5 w-5 mr-2" />
          Retour
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-[#2563EB]/10 rounded-2xl flex items-center justify-center">
              <Mail className="h-8 w-8 text-[#2563EB]" />
            </div>
            <h2 className="text-[#1F2937] text-2xl">
              Mot de passe oublié
            </h2>
            <p className="text-[#6B7280] mt-2">
              {success
                ? "Code envoyé avec succès !"
                : "Entrez votre adresse email pour recevoir un code de réinitialisation"}
            </p>
          </div>

          {success ? (
            <div className="space-y-6">
              <Alert className="bg-[#10B981]/10 border-[#10B981]/30">
                <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                <AlertDescription className="text-[#065F46]">
                  Un code de vérification a été envoyé à votre
                  adresse email.
                </AlertDescription>
              </Alert>

              {demoCode && (
                <div className="p-4 bg-[#60A5FA]/10 rounded-lg border border-[#60A5FA]/30">
                  <p className="text-sm text-[#1E40AF] mb-2">
                    🔐 Code de démonstration :
                  </p>
                  <p className="text-2xl text-[#1F2937] text-center tracking-widest">
                    {demoCode}
                  </p>
                  <p className="text-xs text-[#6B7280] mt-2 text-center">
                    En production, ce code serait envoyé par
                    email
                  </p>
                </div>
              )}

              <p className="text-sm text-[#6B7280] text-center">
                Redirection en cours...
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <Alert className="bg-[#EF4444]/10 border-[#EF4444]/30">
                  <AlertCircle className="h-4 w-4 text-[#EF4444]" />
                  <AlertDescription className="text-[#991B1B]">
                    {error}
                  </AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">Adresse email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[#6B7280]" />
                  <Input
                    id="email"
                    type="email"
                    placeholder={
                      role === "student"
                        ? "votre.email@ecole.fr"
                        : "professeur@ecole.fr"
                    }
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 h-12 rounded-lg"
                    required
                    disabled={isLoading}
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-12 bg-[#2563EB] hover:bg-[#1E40AF] rounded-lg"
                disabled={isLoading}
              >
                {isLoading
                  ? "Envoi en cours..."
                  : "Envoyer le code"}
              </Button>

              <p className="text-sm text-[#6B7280] text-center">
                Vous vous souvenez de votre mot de passe ?{" "}
                <button
                  type="button"
                  onClick={onBack}
                  className="text-[#2563EB] hover:underline"
                >
                  Se connecter
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}