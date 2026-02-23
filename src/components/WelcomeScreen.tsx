import { GraduationCap, UserCircle, Users } from "lucide-react";
import { Button } from "./ui/button";
import { Link } from "react-router-dom";

export interface WelcomeScreenProps {
  onStudentLogin: () => void;
  onProfessorLogin: () => void;
}

export function WelcomeScreen({
  onStudentLogin,
  onProfessorLogin,
}: WelcomeScreenProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#2563EB] to-[#1E40AF] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8 text-center">
        {/* Logo */}
        <div className="space-y-4">
          <div className="w-24 h-24 mx-auto bg-white/10 rounded-3xl flex items-center justify-center backdrop-blur-sm">
            <GraduationCap className="w-14 h-14 text-white" />
          </div>
          <h1 className="text-white text-3xl">SmartPresence</h1>
          <p className="text-white/80">
            École Nationale Supérieure
          </p>
        </div>

        {/* Role Selection */}
        <div className="space-y-4 pt-8">
          <p className="text-white/90">
            Sélectionnez votre rôle
          </p>

          <Button
            className="w-full bg-white text-[#2563EB] hover:bg-white/90 h-14 text-lg font-medium"
            onClick={onStudentLogin}
          >
            <UserCircle className="mr-2 h-5 w-5" />
            Je suis étudiant
          </Button>
          <Button
            className="w-full bg-transparent border border-white text-white hover:bg-white/10 hover:text-white h-14 text-lg font-medium"
            onClick={onProfessorLogin}
          >
            <GraduationCap className="mr-2 h-5 w-5" />
            Je suis professeur
          </Button>
        </div>

        {/* Version */}
        <div className="pt-8 space-y-2">
          <p className="text-white/60 text-sm">
            Version 1.0.0
          </p>
          
          {/* Admin Tools Link */}
          <Link 
            to="/user-management"
            className="inline-flex items-center gap-1 text-white/50 hover:text-white/80 text-xs transition-colors"
          >
            <Users className="h-3 w-3" />
            Gestion des utilisateurs
          </Link>
        </div>
      </div>
    </div>
  );
}