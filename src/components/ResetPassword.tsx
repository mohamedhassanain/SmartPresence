import { useState } from "react";
import {
  ArrowLeft,
  Lock,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
} from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Alert, AlertDescription } from "./ui/alert";

interface ResetPasswordProps {
  onBack: () => void;
  onSuccess: () => void;
  email: string;
  initialCode?: string;
}

export function ResetPassword({
  onBack,
  onSuccess,
  email,
  initialCode,
}: ResetPasswordProps) {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

    // Import dynamique
    const { resetPassword } = await import("../lib/auth");

    // Simuler un délai réseau
    setTimeout(() => {
      const result = resetPassword(email, code, newPassword);

      setIsLoading(false);

      if (result.success) {
        setSuccess(true);
        // Rediriger après 2 secondes
        setTimeout(() => {
          onSuccess();
        }, 2000);
      } else {
        setError(
          result.error ||
            "Erreur lors de la réinitialisation du mot de passe",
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
            <div className="w-16 h-16 mx-auto mb-4 bg-[#10B981]/10 rounded-2xl flex items-center justify-center">
              <Lock className="h-8 w-8 text-[#10B981]" />
            </div>
            <h2 className="text-[#1F2937] text-2xl">
              Réinitialiser le mot de passe
            </h2>
            <p className="text-[#6B7280] mt-2">
              {success
                ? "Mot de passe modifié avec succès !"
                : "Entrez le code reçu et votre nouveau mot de passe"}
            </p>
          </div>

          {success ? (
            <div className="space-y-6">
              <Alert className="bg-[#10B981]/10 border-[#10B981]/30">
                <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                <AlertDescription className="text-[#065F46]">
                  Votre mot de passe a été réinitialisé avec
                  succès. Vous pouvez maintenant vous connecter
                  avec votre nouveau mot de passe.
                </AlertDescription>
              </Alert>

              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-[#10B981]/20 rounded-full mb-4">
                  <CheckCircle2 className="h-8 w-8 text-[#10B981]" />
                </div>
                <p className="text-sm text-[#6B7280]">
                  Redirection vers la page de connexion...
                </p>
              </div>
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

              <div className="p-4 bg-[#60A5FA]/10 rounded-lg border border-[#60A5FA]/30">
                <p className="text-sm text-[#1E40AF]">
                  <strong>Email :</strong> {email}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="code">
                  Code de vérification
                </Label>
                <Input
                  id="code"
                  type="text"
                  placeholder="Entrez le code à 6 chiffres"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="h-12 rounded-lg text-center tracking-widest"
                  maxLength={6}
                  required
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="newPassword">
                  Nouveau mot de passe
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[#6B7280]" />
                  <Input
                    id="newPassword"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={newPassword}
                    onChange={(e) =>
                      setNewPassword(e.target.value)
                    }
                    className="pl-10 pr-10 h-12 rounded-lg"
                    required
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#1F2937]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">
                  Confirmer le mot de passe
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[#6B7280]" />
                  <Input
                    id="confirmPassword"
                    type={
                      showConfirmPassword ? "text" : "password"
                    }
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) =>
                      setConfirmPassword(e.target.value)
                    }
                    className="pl-10 pr-10 h-12 rounded-lg"
                    required
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(
                        !showConfirmPassword,
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#1F2937]"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="p-3 bg-[#6B7280]/5 rounded-lg">
                <p className="text-xs text-[#6B7280] mb-2">
                  Le mot de passe doit contenir :
                </p>
                <ul className="text-xs text-[#6B7280] space-y-1">
                  <li
                    className={
                      newPassword.length >= 8
                        ? "text-[#10B981]"
                        : ""
                    }
                  >
                    • Au moins 8 caractères
                  </li>
                  <li
                    className={
                      /[A-Z]/.test(newPassword)
                        ? "text-[#10B981]"
                        : ""
                    }
                  >
                    • Une lettre majuscule
                  </li>
                  <li
                    className={
                      /[a-z]/.test(newPassword)
                        ? "text-[#10B981]"
                        : ""
                    }
                  >
                    • Une lettre minuscule
                  </li>
                  <li
                    className={
                      /[0-9]/.test(newPassword)
                        ? "text-[#10B981]"
                        : ""
                    }
                  >
                    • Un chiffre
                  </li>
                  <li
                    className={
                      /[!@#$%^&*(),.?":{}|<>]/.test(newPassword)
                        ? "text-[#10B981]"
                        : ""
                    }
                  >
                    • Un caractère spécial (!@#$%^&*...)
                  </li>
                </ul>
              </div>

              <Button
                type="submit"
                className="w-full h-12 bg-[#10B981] hover:bg-[#059669] rounded-lg"
                disabled={isLoading}
              >
                {isLoading
                  ? "Réinitialisation en cours..."
                  : "Réinitialiser le mot de passe"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}