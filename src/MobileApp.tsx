import { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useNavigate,
  Navigate,
} from "react-router-dom";
import { WelcomeScreen } from "./components/WelcomeScreen";
import { LoginStudent } from "./components/LoginStudent";
import { LoginProfessor } from "./components/LoginProfessor";
import { PinCodeScreen } from "./components/PinCodeScreen";
import { StudentDashboard } from "./components/StudentDashboard";
import { StudentProfile } from "./components/StudentProfile";
import { AttendanceCamera } from "./components/AttendanceCamera";
import { AttendanceHistory } from "./components/AttendanceHistory";
import { CourseSelection } from "./components/CourseSelection";
import { StudentStatistics } from "./components/StudentStatistics";
import { ProfessorDashboard } from "./components/ProfessorDashboard";
import { ClassManagement } from "./components/ClassManagement";
import { ClassMonitoring } from "./components/ClassMonitoring";
import { PhonePermissions } from "./components/PhonePermissions";
import { ProfessorReports } from "./components/ProfessorReports";
import { ProfessorProfile } from "./components/ProfessorProfile";
import { Toaster } from "./components/ui/sonner";
import {
  authenticateStudent,
  authenticateProfessor,
  verifyStudentPIN,
} from "./lib/auth";
import { type User } from "./types";

// Composant mobile avec viewport fixe et UI optimisée
function MobileAppRoutes() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [selectedCourse, setSelectedCourse] = useState<any>(null);

  // Restaurer la session au montage
  useEffect(() => {
    const storedUser = localStorage.getItem("currentUser");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (error) {
        console.error("Error restoring session:", error);
        localStorage.removeItem("currentUser");
      }
    }
  }, []);

  // Sauvegarder l'utilisateur dans localStorage
  useEffect(() => {
    if (user) {
      localStorage.setItem("currentUser", JSON.stringify(user));
    } else {
      localStorage.removeItem("currentUser");
    }
  }, [user]);

  const handleStudentLogin = async (email: string, password: string) => {
    const result = await authenticateStudent(email, password);
    if (result.success) {
      navigate("/student-pin");
    }
    return result;
  };

  const handleStudentPinVerification = async (pin: string) => {
    const email = localStorage.getItem("tempStudentEmail");
    if (!email) {
      return { success: false, error: "Session expirée" };
    }

    const result = await verifyStudentPIN(email, pin);
    if (result.success && result.user) {
      setUser(result.user);
      localStorage.removeItem("tempStudentEmail");
      navigate("/student-dashboard");
    }
    return result;
  };

  const handleProfessorLogin = async (email: string, password: string, pin: string) => {
    const result = await authenticateProfessor(email, password, pin);
    if (result.success && result.user) {
      setUser(result.user);
      navigate("/professor-dashboard");
    }
    return result;
  };

  const handleLogout = () => {
    setUser(null);
    setSelectedCourse(null);
    localStorage.removeItem("currentUser");
    localStorage.removeItem("tempStudentEmail");
    navigate("/");
  };

  const handleCourseSelect = (course: any) => {
    setSelectedCourse(course);
    navigate("/camera");
  };

  return (
    <>
      <Routes>
        {/* Welcome */}
        <Route 
          path="/" 
          element={
            <WelcomeScreen 
              onStudentLogin={() => navigate("/student-login")}
              onProfessorLogin={() => navigate("/professor-login")}
            />
          } 
        />

        {/* Student Flow */}
        <Route
          path="/student-login"
          element={<LoginStudent onLogin={handleStudentLogin} />}
        />
        <Route
          path="/student-pin"
          element={
            <PinCodeScreen
              userType="student"
              onVerify={handleStudentPinVerification}
            />
          }
        />
        <Route
          path="/student-dashboard"
          element={
            user?.role === "student" ? (
              <StudentDashboard user={user} onLogout={handleLogout} />
            ) : (
              <Navigate to="/student-login" replace />
            )
          }
        />
        <Route
          path="/student-profile"
          element={
            user?.role === "student" ? (
              <StudentProfile user={user} onLogout={handleLogout} />
            ) : (
              <Navigate to="/student-login" replace />
            )
          }
        />
        <Route
          path="/course-selection"
          element={
            user?.role === "student" ? (
              <CourseSelection
                userId={user.id}
                studentLevel={user.yearLevel || "1"}
                studentGroup={user.group || "G1"}
                studentSchoolYear={user.schoolYear || "2024-2025"}
                studentFiliere={user.filiere || "Informatique"}
                onCourseSelect={handleCourseSelect}
              />
            ) : (
              <Navigate to="/student-login" replace />
            )
          }
        />
        <Route
          path="/camera"
          element={
            user?.role === "student" && selectedCourse ? (
              <AttendanceCamera
                userId={user.id}
                courseId={selectedCourse.id}
                courseName={selectedCourse.name}
                professorLocation={selectedCourse.currentGPS}
                onBack={() => navigate("/course-selection")}
                onSuccess={() => navigate("/student-dashboard")}
              />
            ) : (
              <Navigate to="/course-selection" replace />
            )
          }
        />
        <Route
          path="/attendance-history"
          element={
            user?.role === "student" ? (
              <AttendanceHistory
                userId={user.id}
                onBack={() => navigate("/student-dashboard")}
              />
            ) : (
              <Navigate to="/student-login" replace />
            )
          }
        />
        <Route
          path="/student-statistics"
          element={
            user?.role === "student" ? (
              <StudentStatistics
                userId={user.id}
                onBack={() => navigate("/student-dashboard")}
              />
            ) : (
              <Navigate to="/student-login" replace />
            )
          }
        />

        {/* Professor Flow */}
        <Route
          path="/professor-login"
          element={<LoginProfessor onLogin={handleProfessorLogin} />}
        />
        <Route
          path="/professor-dashboard"
          element={
            user?.role === "professor" ? (
              <ProfessorDashboard user={user} onLogout={handleLogout} />
            ) : (
              <Navigate to="/professor-login" replace />
            )
          }
        />
        <Route
          path="/professor-profile"
          element={
            user?.role === "professor" ? (
              <ProfessorProfile user={user} onLogout={handleLogout} />
            ) : (
              <Navigate to="/professor-login" replace />
            )
          }
        />
        <Route
          path="/class-management"
          element={
            user?.role === "professor" ? (
              <ClassManagement
                professorId={user.id}
                professorName={user.name}
                onBack={() => navigate("/professor-dashboard")}
              />
            ) : (
              <Navigate to="/professor-login" replace />
            )
          }
        />
        <Route
          path="/class-monitoring"
          element={
            user?.role === "professor" ? (
              <ClassMonitoring
                professorId={user.id}
                onBack={() => navigate("/professor-dashboard")}
              />
            ) : (
              <Navigate to="/professor-login" replace />
            )
          }
        />
        <Route
          path="/phone-permissions"
          element={
            user?.role === "professor" ? (
              <PhonePermissions
                professorId={user.id}
                onBack={() => navigate("/professor-dashboard")}
              />
            ) : (
              <Navigate to="/professor-login" replace />
            )
          }
        />
        <Route
          path="/professor-reports"
          element={
            user?.role === "professor" ? (
              <ProfessorReports
                professorId={user.id}
                onBack={() => navigate("/professor-dashboard")}
              />
            ) : (
              <Navigate to="/professor-login" replace />
            )
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster />
    </>
  );
}

export default function MobileApp() {
  return (
    <Router>
      {/* Viewport mobile fixe + apparence native */}
      <div className="min-h-screen bg-[#000000] flex items-center justify-center">
        {/* Container mobile (iPhone/Android size) */}
        <div className="relative w-full max-w-[414px] h-[896px] bg-[#F9FAFB] overflow-hidden shadow-2xl rounded-[40px] border-8 border-[#1F2937]">
          {/* Encoche iPhone (optionnel) */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-7 bg-[#1F2937] rounded-b-3xl z-50" />
          
          {/* Barre de statut */}
          <div className="absolute top-0 left-0 right-0 h-11 bg-transparent z-40 flex items-center justify-between px-6 pt-2">
            <span className="text-xs text-[#1F2937] font-medium">9:41</span>
            <div className="flex items-center gap-1">
              <div className="flex gap-0.5">
                <div className="w-0.5 h-2 bg-[#1F2937] rounded" />
                <div className="w-0.5 h-3 bg-[#1F2937] rounded" />
                <div className="w-0.5 h-4 bg-[#1F2937] rounded" />
                <div className="w-0.5 h-4 bg-[#1F2937] rounded opacity-30" />
              </div>
              <svg className="w-5 h-5 text-[#1F2937]" fill="currentColor" viewBox="0 0 20 20">
                <path d="M8 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM15 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" />
                <path d="M3 4a1 1 0 00-1 1v10a1 1 0 001 1h1.05a2.5 2.5 0 014.9 0H10a1 1 0 001-1V5a1 1 0 00-1-1H3zM14 7a1 1 0 00-1 1v6.05A2.5 2.5 0 0115.95 16H17a1 1 0 001-1v-5a1 1 0 00-.293-.707l-2-2A1 1 0 0015 7h-1z" />
              </svg>
            </div>
          </div>

          {/* Contenu de l'app */}
          <div className="absolute inset-0 top-11 bottom-5 overflow-hidden">
            <MobileAppRoutes />
          </div>

          {/* Barre home iPhone */}
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-32 h-1 bg-[#1F2937] rounded-full" />
        </div>
      </div>
    </Router>
  );
}
