import { useState } from "react";
import {
  ArrowLeft,
  Mail,
  Lock,
  AlertCircle,
} from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Alert, AlertDescription } from "./ui/alert";

interface LoginStudentProps {
  onBack: () => void;
  onLogin: (email: string, password: string) => void;
  onForgotPassword: () => void;
  error?: string;
}

export function LoginStudent({
  onBack,
  onLogin,
  onForgotPassword,
  error,
}: LoginStudentProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin(email, password);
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
            <h2 className="text-[#1F2937] text-2xl">
              Connexion Étudiant
            </h2>
            <p className="text-[#6B7280] mt-2">
              Connectez-vous à votre compte
            </p>
          </div>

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
              <Label htmlFor="email">Email / Identifiant</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[#6B7280]" />
                <Input
                  id="email"
                  type="email"
                  placeholder="votre.email@ecole.fr"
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
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 h-12 rounded-lg"
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full h-12 bg-[#2563EB] hover:bg-[#1E40AF] rounded-lg"
            >
              Se connecter
            </Button>

            <button
              type="button"
              onClick={onForgotPassword}
              className="w-full text-[#2563EB] hover:underline"
            >
              Mot de passe oublié ?
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}