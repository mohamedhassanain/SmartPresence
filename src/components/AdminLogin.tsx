import { useState } from "react";
import { Shield, Lock, Mail, AlertCircle } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Alert, AlertDescription } from "./ui/alert";
import { type User } from "../types";

// Identifiants administrateur (à stocker de manière sécurisée en production)
const ADMIN_CREDENTIALS = {
  email: "admin@ecole.fr",
  password: "Admin123!",
  user: {
    id: "admin_001",
    email: "admin@ecole.fr",
    firstName: "Administrateur",
    lastName: "Système",
    role: "admin" as const,
    avatar:
      "https://ui-avatars.com/api/?name=Admin&background=2563EB&color=fff",
  },
};

interface AdminLoginProps {
  onLogin: (user: User) => void;
}

export function AdminLogin({ onLogin }: AdminLoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    // Simulation d'un délai de vérification
    await new Promise((resolve) => setTimeout(resolve, 800));

    if (
      email.toLowerCase() === ADMIN_CREDENTIALS.email &&
      password === ADMIN_CREDENTIALS.password
    ) {
      onLogin(ADMIN_CREDENTIALS.user);
    } else {
      setError("Identifiants administrateur incorrects");
    }

    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#1E40AF] to-[#1E3A8A] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo & Titre */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 mx-auto bg-white/10 rounded-3xl flex items-center justify-center backdrop-blur-sm mb-4">
            <Shield className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-white text-3xl mb-2">
            Administration
          </h1>
          <p className="text-white/80">
            SmartPresence - Gestion des comptes
          </p>
        </div>

        {/* Formulaire de connexion */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="mb-6">
            <h2 className="text-[#1F2937] text-xl mb-2">
              Connexion administrateur
            </h2>
            <p className="text-[#6B7280] text-sm">
              Accédez au panneau de gestion des utilisateurs
            </p>
          </div>

          {error && (
            <Alert className="mb-6 bg-[#EF4444]/10 border-[#EF4444]/30">
              <AlertCircle className="h-4 w-4 text-[#EF4444]" />
              <AlertDescription className="text-[#991B1B]">
                {error}
              </AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label
                htmlFor="admin-email"
                className="text-[#374151]"
              >
                Email administrateur
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[#9CA3AF]" />
                <Input
                  id="admin-email"
                  type="email"
                  placeholder="admin@ecole.fr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10"
                  required
                  autoComplete="username"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="admin-password"
                className="text-[#374151]"
              >
                Mot de passe
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[#9CA3AF]" />
                <Input
                  id="admin-password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10"
                  required
                  autoComplete="current-password"
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full bg-[#2563EB] hover:bg-[#1E40AF] h-12"
              disabled={isLoading}
            >
              {isLoading ? "Vérification..." : "Se connecter"}
            </Button>
          </form>

          {/* Informations de connexion pour la démo */}
          <div className="mt-8 p-4 bg-[#F59E0B]/10 rounded-lg border border-[#F59E0B]/30">
            <p className="text-sm text-[#92400E] mb-2">
              🔑 Identifiants de démonstration :
            </p>
            <div className="text-xs text-[#6B7280] space-y-1 font-mono">
              <p>Email: admin@ecole.fr</p>
              <p>Mot de passe: Admin123!</p>
            </div>
          </div>
        </div>

        {/* Sécurité */}
        <div className="mt-6 text-center">
          <p className="text-white/60 text-sm">
            🔒 Accès réservé au personnel administratif
          </p>
        </div>
      </div>
    </div>
  );
}