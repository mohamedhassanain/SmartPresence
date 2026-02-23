import { useState, useEffect, useRef } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useNavigate,
  useParams,
  Navigate,
} from "react-router-dom";
import AdminApp from "./AdminApp";
import { WelcomeScreen } from "./components/WelcomeScreen";
import { LoginStudent } from "./components/LoginStudent";
import { LoginProfessor } from "./components/LoginProfessor";
import { PinCodeScreen } from "./components/PinCodeScreen";
import { ForgotPassword } from "./components/ForgotPassword";
import { ResetPassword } from "./components/ResetPassword";
import { StudentDashboard } from "./components/StudentDashboard";
import { StudentProfile } from "./components/StudentProfile";
import { AttendanceCamera } from "./components/AttendanceCamera";
import { AttendanceHistory } from "./components/AttendanceHistory";
import { CourseSelection } from "./components/CourseSelection";
import { StudentStatistics } from "./components/StudentStatistics";
import { ProfessorDashboard } from "./components/ProfessorDashboard";
import { ClassManagement } from "./components/ClassManagement";
import { ClassMonitoringPage } from "./components/ClassMonitoringPage";
import { GlobalClassMonitoring } from "./components/GlobalClassMonitoring";
import { SessionMonitoring } from "./components/SessionMonitoring";
import { CourseSelectionForMonitoring } from "./components/CourseSelectionForMonitoring";
import { ProfessorReports } from "./components/ProfessorReports";
import { ProfessorSettings } from "./components/ProfessorSettings";
import { ProfessorProfile } from "./components/ProfessorProfile";
import { SessionDebugger } from "./components/SessionDebugger";
import { NotificationTester } from "./components/NotificationTester";
import { AutoNotificationTester } from "./components/AutoNotificationTester";
import { DataInitializer } from "./components/DataInitializer";
import { UserManagement } from "./components/UserManagement";
import { Toaster, toast } from "sonner"; // Import toast
import {
  authenticateStudent,
  authenticateProfessor,
  verifyStudentPIN,
} from "./lib/auth";
import { type User, type AttendanceRecord as AttendanceRecordType, type Course } from "./types";
import { projectId, publicAnonKey } from "./utils/supabase/info";
import { hideSplashScreen, setStatusBarColor, setStatusBarStyle } from "./lib/nativeAPIs";
import { isNative, getPlatformInfo } from "./lib/platform";
import { notifySessionEnded } from "./lib/notifications"; // Import notifySessionEnded

// Composant interne qui utilise useNavigate
function AppRoutes() {
  const navigate = useNavigate();

  // Initialiser les fonctionnalités natives au démarrage
  useEffect(() => {
    const initNativeFeatures = async () => {
      if (isNative()) {
        console.log("📱 Initialisation des fonctionnalités natives...");
        console.log("📊 Plateforme:", getPlatformInfo());

        // Cacher le splash screen
        await hideSplashScreen();

        // Configurer la barre de statut avec la couleur primaire SmartPresence
        await setStatusBarColor("#2563EB");
        await setStatusBarStyle("dark");

        console.log("✅ Fonctionnalités natives initialisées");
      } else {
        console.log("🌐 Mode Web - Pas d'initialisation native requise");
      }
    };

    initNativeFeatures();
  }, []);

  // Fonction pour gérer la navigation arrière
  const handleBack = () => {
    navigate(-1);
  };
  const [selectedRole, setSelectedRole] = useState<
    "student" | "professor" | null
  >(null);
  const [currentUser, setCurrentUser] = useState<User | null>(
    null,
  );
  const [tempEmail, setTempEmail] = useState<string>("");
  const [resetCode, setResetCode] = useState<string>("");
  const [loginError, setLoginError] = useState<string>("");
  const [awaitingPinVerification, setAwaitingPinVerification] = useState(false);
  const [tempProfessorUser, setTempProfessorUser] = useState<User | null>(null);
  const [selectedCourseId, setSelectedCourseId] =
    useState<string>("");
  const [selectedCourseName, setSelectedCourseName] =
    useState<string>("");
  const [selectedCourseProfessorId, setSelectedCourseProfessorId] =
    useState<string>("");
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecordType[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedMonitoringCourseId, setSelectedMonitoringCourseId] = useState<string>("");
  const [selectedMonitoringCourseName, setSelectedMonitoringCourseName] = useState<string>("");
  const [selectedSessionId, setSelectedSessionId] = useState<string | undefined>(undefined); // Nouveau state pour l'ID de session
  const hasNavigatedToProfessorDashboardRef = useRef(false); // Utiliser useRef pour éviter les boucles de navigation

  // Fonction pour terminer une session (déplacée de ClassManagement.tsx)
  const handleEndCourse = async (courseId: string) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/session/end`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            professorId: currentUser?.id, // Utiliser currentUser.id
            courseId,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to end session");
      }

      console.log(`✅ Session ended for courseId: ${courseId}`);
      // Retirer le cours des cours actifs
      setCourses(prevCourses => prevCourses.map(c => c.id === courseId ? { ...c, isActive: false } : c)); // Mettre à jour l'état local
      await fetchSessions(currentUser!.id); // Rafraîchir les sessions et attendre la fin
      console.log("📊 Sessions refreshed after ending course.");
      
      const course = courses.find((c) => c.id === courseId);
      await notifySessionEnded(currentUser!.id, course?.name || "Cours", courseId);
      
      toast.info(`Session terminée : ${course?.name || "Cours"}`, {
        description: "Le cours est de nouveau dans les cours programmés",
      });
    } catch (error) {
      console.error("Error ending session:", error);
      toast.error("Erreur lors de la fin de la session");
    }
  };

  // Fonction pour récupérer les enregistrements de présence d'un étudiant
  const fetchAttendanceRecords = async (studentId: string) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/attendance/${studentId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (!response.ok) {
        console.error("Error fetching attendance records:", await response.text());
        return;
      }

      const data = await response.json();
      console.log("Raw attendance data from Supabase:", data); // New log
      const records = data.attendanceRecords.map((record: any) => ({
        ...record,
        date: new Date(record.date),
      }));
      console.log("Processed attendance records for studentId:", studentId, records); // Updated log
      setAttendanceRecords(records);
    } catch (error) {
      console.error("Error fetching attendance records:", error);
    }
  };

  // Fonction pour récupérer les cours d'un professeur
  const fetchCourses = async (professorId: string) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/courses/professor/${professorId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (!response.ok) {
        console.error("Error fetching courses:", await response.text());
        return;
      }

      const data = await response.json();
      setCourses(data.courses);
    } catch (error) {
      console.error("Error fetching courses:", error);
    }
  };

  // Fonction pour récupérer les sessions actives d'un professeur
  const fetchSessions = async (professorId: string) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/sessions/professor/${professorId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (!response.ok) {
        console.error("Error fetching sessions:", await response.text());
        return;
      }

      const data = await response.json();
      console.log("📊 Sessions fetched for professor:", data.sessions);
      setSessions(data.sessions);
    } catch (error) {
      console.error("Error fetching sessions:", error);
    }
  };

  // Charger les données quand l'utilisateur change
  useEffect(() => {
    if (currentUser) {
      if (currentUser.role === "student") {
        fetchAttendanceRecords(currentUser.id);
      } else if (currentUser.role === "professor") {
        fetchCourses(currentUser.id);
        fetchSessions(currentUser.id);

        // Rafraîchir les sessions toutes les minutes pour les professeurs
        const intervalId = setInterval(() => {
          console.log("🔄 Rafraîchissement automatique des sessions pour le professeur...");
          fetchSessions(currentUser.id);
        }, 60 * 1000); // Toutes les minutes

        return () => clearInterval(intervalId); // Nettoyer l'intervalle au démontage ou changement d'utilisateur
      }
    }
  }, [currentUser]);

  const handleRoleSelection = (
    role: "student" | "professor",
  ) => {
    setSelectedRole(role);
    if (role === "student") {
      navigate("/login/student");
    } else {
      navigate("/login/professor");
    }
  };

  const handleStudentLogin = async (
    email: string,
    password: string,
  ) => {
    setLoginError("");
    const result = await authenticateStudent(email, password);

    if (!result.success) {
      setLoginError(
        result.error || "Erreur d'authentification",
      );
      return;
    }

    // Après authentification réussie, demander le code PIN
    if (result.user) {
      setTempEmail(email);
      setAwaitingPinVerification(true);
      navigate("/student/pin-verification");
    }
  };

  const handleStudentPinVerification = async (pin: string) => {
    setLoginError("");
    const result = await verifyStudentPIN(tempEmail, pin);

    if (!result.success) {
      setLoginError(result.error || "Code PIN incorrect");
      return;
    }

    if (result.user) {
      setCurrentUser(result.user);
      // Navigation immédiate avant de réinitialiser les états temporaires
      navigate("/student/dashboard");
      // Réinitialiser les états après la navigation
      setTimeout(() => {
        setAwaitingPinVerification(false);
        setTempEmail("");
      }, 100);
    }
  };

  const handleProfessorLogin = async (
    email: string,
    password: string,
  ) => {
    setLoginError("");
    const result = await authenticateProfessor(email, password);

    if (!result.success) {
      setLoginError(
        result.error || "Erreur d'authentification",
      );
      return;
    }

    if (result.user) {
      // Demander le code PIN avant d'accéder au dashboard
      setTempProfessorUser(result.user);
      setTempEmail(email);
      console.log("DEBUG App.tsx: Calling setAwaitingPinVerification(true) in handleProfessorLogin.");
      setAwaitingPinVerification(true);
      navigate("/professor/pin-verification");
    }
  };

  const handleProfessorPinVerification = async (pin: string) => {
    setLoginError("");
    
    if (!tempProfessorUser) {
      setLoginError("Erreur: Aucun utilisateur en attente");
      return;
    }

    // Vérifier le PIN du professeur
    if (tempProfessorUser.pin !== pin) {
      setLoginError("Code PIN incorrect");
      return;
    }

    // PIN correct, connecter le professeur
    console.log("DEBUG App.tsx: Setting currentUser after successful PIN verification.");
    setCurrentUser(tempProfessorUser);
    
    // Réinitialiser les états après la connexion réussie
    setTempProfessorUser(null);
    setAwaitingPinVerification(false); // Réinitialiser immédiatement
    setTempEmail(""); // Réinitialiser l'email temporaire aussi
    
    // La navigation sera gérée par le useEffect qui surveille currentUser
    // Ajouter un log pour confirmer que la navigation est censée se produire
    console.log("DEBUG App.tsx: PIN verification successful, currentUser updated. Expecting navigation to dashboard.");
  };

  // Gérer la navigation après la connexion réussie du professeur
  useEffect(() => {
    console.log("DEBUG App.tsx: Professor navigation useEffect triggered.");
    console.log("  currentUser:", currentUser?.role);
    console.log("  awaitingPinVerification:", awaitingPinVerification);
    console.log("  hasNavigatedToProfessorDashboardRef.current:", hasNavigatedToProfessorDashboardRef.current);

    // Naviguer uniquement si le professeur est connecté, n'attend pas de PIN, et n'a pas encore navigué
    if (currentUser && currentUser.role === "professor" && !awaitingPinVerification && !hasNavigatedToProfessorDashboardRef.current) {
      console.log("DEBUG App.tsx: Professor logged in, navigating to dashboard.");
      hasNavigatedToProfessorDashboardRef.current = true; // Marquer que la navigation initiale a eu lieu AVANT de naviguer
      navigate("/professor/dashboard");
    }
    // Réinitialiser le ref si l'utilisateur se déconnecte ou change de rôle
    if (!currentUser || currentUser.role !== "professor") {
      hasNavigatedToProfessorDashboardRef.current = false;
    }
  }, [currentUser, navigate]); // Supprimer awaitingPinVerification des dépendances

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("authToken");
    localStorage.removeItem("userData");
    navigate("/");
  };

  const handleForgotPassword = (
    role: "student" | "professor",
  ) => {
    setLoginError("");
    if (role === "student") {
      navigate("/forgot-password/student");
    } else {
      navigate("/forgot-password/professor");
    }
  };

  const handleResetCodeSent = (
    email: string,
    code: string,
    role: "student" | "professor",
  ) => {
    setTempEmail(email);
    setResetCode(code);
    if (role === "student") {
      navigate("/reset-password/student");
    } else {
      navigate("/reset-password/professor");
    }
  };

  const handleResetSuccess = (
    role: "student" | "professor",
  ) => {
    setTempEmail("");
    setResetCode("");
    if (role === "student") {
      navigate("/login/student");
    } else {
      navigate("/login/professor");
    }
  };

  const handleStudentNavigation = (
    page:
      | "dashboard"
      | "attendance"
      | "history"
      | "statistics"
      | "profile",
  ) => {
    // Rafraîchir les données quand on retourne au dashboard
    if (page === "dashboard" && currentUser) {
      fetchAttendanceRecords(currentUser.id);
    }
    navigate(`/student/${page}`);
  };

  const handleProfessorNavigation = (
    page:
      | "dashboard"
      | "classes"
      | "monitoring"
      | "monitoring-courses"
      | "global-monitoring"
      | "reports"
      | "settings"
      | "profile"
      | "sessions"
      | "permissions", // Added "permissions" to the type definition
  ) => {
    // Rafraîchir les données quand on retourne au dashboard
    if (page === "dashboard" && currentUser) {
      fetchCourses(currentUser.id);
      fetchSessions(currentUser.id);
    }
    navigate(`/professor/${page}`);
  };

  /* Gestion de la vérification du code PIN - Désactivée
  const handlePinVerify = async (pin: string) => {
    try {
      if (!currentUser)
        throw new Error("Aucun utilisateur connecté");
      const isValid = await verifyStudentPIN(
        currentUser.id,
        pin,
      );
      if (isValid) {
        navigate("/student/dashboard");
      } else {
        throw new Error("Code PIN invalide");
      }
    } catch (error) {
      console.error(
        "Erreur de vérification du code PIN:",
        error,
      );
      setLoginError(
        error instanceof Error
          ? error.message
          : "Erreur de vérification du code PIN",
      );
      throw error;
    }
  };
  */

  // Wrapper pour ClassMonitoringPage qui extrait courseId de l'URL
  function MonitorWrapper() {
    const { courseId } = useParams<{ courseId: string }>();
    
    if (!courseId || !currentUser) {
      return <Navigate to="/professor/classes" replace />;
    }
    
    return (
      <ClassMonitoringPage
        courseId={courseId}
        professorId={currentUser.id}
        onBack={() => navigate("/professor/classes")}
      />
    );
  }

  // DEBUG: Log pour le rendu des routes
  console.log("DEBUG AppRoutes: Rendering Routes. CurrentUser:", currentUser?.role, "Awaiting PIN:", awaitingPinVerification);

  return (
    <>
      <Toaster />
      <div className="min-h-screen">
        <Routes>
          <Route
            path="/"
            element={
              <WelcomeScreen
                onStudentLogin={() =>
                  navigate("/login/student")
                }
                onProfessorLogin={() =>
                  navigate("/login/professor")
                }
              />
            }
          />

          <Route
            path="/login/student"
            element={
              <LoginStudent
                onBack={() => navigate("/")}
                onLogin={handleStudentLogin}
                onForgotPassword={() =>
                  navigate("/forgot-password/student")
                }
                error={loginError}
              />
            }
          />

          <Route
            path="/login/professor"
            element={
              <LoginProfessor
                onBack={() => navigate("/")}
                onLogin={handleProfessorLogin}
                onForgotPassword={() =>
                  navigate("/forgot-password/professor")
                }
                error={loginError}
              />
            }
          />

          <Route
            path="/professor/pin-verification"
            element={
              currentUser && currentUser.role === "professor" && !awaitingPinVerification ? (
                <Navigate to="/professor/dashboard" replace />
              ) : (
                awaitingPinVerification && tempProfessorUser ? (
                  <PinCodeScreen
                    onVerify={handleProfessorPinVerification}
                    error={loginError}
                  />
                ) : (
                  <Navigate to="/login/professor" replace />
                )
              )
            }
          />

          <Route
            path="/student/pin-verification"
            element={
              awaitingPinVerification && tempEmail ? (
                <PinCodeScreen
                  onVerify={handleStudentPinVerification}
                  error={loginError}
                />
              ) : (
                <Navigate to="/login/student" replace />
              )
            }
          />

          <Route
            path="/forgot-password/student"
            element={
              <ForgotPassword
                onBack={() => navigate("/login/student")}
                onCodeSent={(email, code) => {
                  setTempEmail(email);
                  setResetCode(code);
                  navigate("/reset-password/student");
                }}
                role="student"
              />
            }
          />

          <Route
            path="/forgot-password/professor"
            element={
              <ForgotPassword
                onBack={() => navigate("/login/professor")}
                onCodeSent={(email, code) => {
                  setTempEmail(email);
                  setResetCode(code);
                  navigate("/reset-password/professor");
                }}
                role="professor"
              />
            }
          />

          <Route
            path="/reset-password/student"
            element={
              <ResetPassword
                onBack={() =>
                  navigate("/forgot-password/student")
                }
                onSuccess={() => {
                  setTempEmail("");
                  setResetCode("");
                  navigate("/login/student");
                }}
                email={tempEmail}
                initialCode={resetCode}
              />
            }
          />

          <Route
            path="/reset-password/professor"
            element={
              <ResetPassword
                onBack={() =>
                  navigate("/forgot-password/professor")
                }
                onSuccess={() => {
                  setTempEmail("");
                  setResetCode("");
                  navigate("/login/professor");
                }}
                email={tempEmail}
                initialCode={resetCode}
              />
            }
          />

          <Route
            path="/student/dashboard"
            element={
              currentUser && currentUser.role === "student" ? (
                <StudentDashboard
                  user={currentUser}
                  attendanceRecords={attendanceRecords}
                  onNavigate={handleStudentNavigation}
                  currentPage="dashboard"
                />
              ) : (
                <Navigate to="/login/student" replace />
              )
            }
          />

          <Route
            path="/student/attendance"
            element={
              currentUser?.role === "student" ? (
                <CourseSelection
                  onBack={() => navigate("/student/dashboard")}
                  onSelectCourse={(courseId, courseName, professorId) => {
                    setSelectedCourseId(courseId);
                    setSelectedCourseName(courseName);
                    setSelectedCourseProfessorId(professorId);
                    navigate("/student/attendance/camera");
                  }}
                  studentId={currentUser.id}
                />
              ) : (
                <Navigate to="/" />
              )
            }
          />

          <Route
            path="/student/attendance/camera"
            element={
              currentUser?.role === "student" && selectedCourseId ? (
                <AttendanceCamera
                  onBack={() => navigate("/student/attendance")}
                  courseName={selectedCourseName}
                  studentId={currentUser.id}
                  courseId={selectedCourseId}
                  professorId={selectedCourseProfessorId}
                />
              ) : (
                <Navigate to="/student/attendance" />
              )
            }
          />

          <Route
            path="/student/history"
            element={
              currentUser?.role === "student" ? (
                <AttendanceHistory
                  onBack={() => navigate("/student/dashboard")}
                  attendanceRecords={attendanceRecords}
                  studentId={currentUser.id}
                />
              ) : (
                <Navigate to="/" />
              )
            }
          />

          <Route
            path="/student/statistics"
            element={
              currentUser?.role === "student" ? (
                <StudentStatistics
                  onBack={() => navigate("/student/dashboard")}
                  attendanceRecords={attendanceRecords}
                />
              ) : (
                <Navigate to="/" />
              )
            }
          />

          <Route
            path="/student/profile"
            element={
              currentUser && currentUser.role === "student" ? (
                <StudentProfile
                  onBack={() => navigate("/student/dashboard")}
                  user={currentUser}
                  onLogout={handleLogout}
                />
              ) : (
                <Navigate to="/login/student" replace />
              )
            }
          />

          <Route
            path="/professor/dashboard"
            element={
              currentUser &&
              currentUser.role === "professor" ? (
                <ProfessorDashboard
                  user={currentUser}
                  courses={courses}
                  sessions={sessions}
                  onNavigate={handleProfessorNavigation}
                  onStartMonitoring={(courseId, sessionId) => {
                    setSelectedCourseId(courseId);
                    setSelectedSessionId(sessionId); // Stocker l'ID de session
                    navigate(`/professor/monitor/${courseId}`);
                  }}
                  currentPage="dashboard"
                />
              ) : (
                <Navigate to="/login/professor" replace />
              )
            }
          />

          <Route
            path="/professor/classes"
            element={
              currentUser?.role === "professor" ? (
                <ClassManagement
                  onBack={() =>
                    navigate("/professor/dashboard")
                  }
                  courses={courses}
                  professorId={currentUser.id}
                  onStartMonitoring={(courseId, sessionId) => {
                    setSelectedCourseId(courseId);
                    setSelectedSessionId(sessionId); // Stocker l'ID de session
                    navigate(`/professor/monitor/${courseId}`);
                  }}
                  onCourseDeleted={(courseId) => {
                    // Mettre à jour l'état des cours dans le parent
                    setCourses(prevCourses => prevCourses.filter(c => c.id !== courseId));
                  }}
                  onCourseAdded={(newCourse) => {
                    // Mettre à jour l'état des cours dans le parent avec le nouveau cours
                    setCourses(prevCourses => [...prevCourses, newCourse]);
                  }}
                  onEndCourse={handleEndCourse} // Passer la fonction handleEndCourse
                  sessions={sessions} // Passer les sessions à ClassManagement
                />
              ) : (
                <Navigate to="/" />
              )
            }
          />

          <Route
            path="/professor/monitoring"
            element={
              currentUser?.role === "professor" ? (
                <Navigate to="/professor/classes" replace />
              ) : (
                <Navigate to="/" />
              )
            }
          />

          <Route
            path="/professor/monitor/:courseId"
            element={
              currentUser?.role === "professor" ? (
                <MonitorWrapper />
              ) : (
                <Navigate to="/" />
              )
            }
          />

          <Route
            path="/professor/global-monitoring"
            element={
              currentUser?.role === "professor" ? (
                <GlobalClassMonitoring />
              ) : (
                <Navigate to="/" />
              )
            }
          />

          <Route
            path="/professor/monitoring-courses"
            element={
              currentUser?.role === "professor" ? (
                <CourseSelectionForMonitoring
                  professorId={currentUser.id}
                  onBack={() => navigate("/professor/dashboard")}
                  onSelectCourse={(courseId, courseName) => {
                    setSelectedMonitoringCourseId(courseId);
                    setSelectedMonitoringCourseName(courseName);
                    navigate("/professor/monitoring-session");
                  }}
                />
              ) : (
                <Navigate to="/" />
              )
            }
          />

          <Route
            path="/professor/monitoring-session"
            element={
              currentUser?.role === "professor" && selectedMonitoringCourseId ? (
                <SessionMonitoring
                  courseId={selectedMonitoringCourseId}
                  courseName={selectedMonitoringCourseName}
                  professorId={currentUser.id}
                  initialSessionId={selectedSessionId} // Passer l'ID de session
                  onBack={() => navigate("/professor/monitoring-courses")}
                  onEndSession={handleEndCourse} // Passer la fonction handleEndCourse
                />
              ) : (
                <Navigate to="/professor/monitoring-courses" />
              )
            }
          />

          <Route
            path="/professor/reports"
            element={
              currentUser?.role === "professor" ? (
                <ProfessorReports
                  onBack={() =>
                    navigate("/professor/dashboard")
                  }
                  professorId={currentUser.id}
                />
              ) : (
                <Navigate to="/" />
              )
            }
          />

          <Route
            path="/professor/settings"
            element={
              currentUser?.role === "professor" ? (
                <ProfessorSettings
                  onBack={() =>
                    navigate("/professor/dashboard")
                  }
                  user={currentUser}
                  onLogout={handleLogout}
                />
              ) : (
                <Navigate to="/" />
              )
            }
          />

          <Route
            path="/professor/profile"
            element={
              currentUser?.role === "professor" ? (
                <ProfessorProfile
                  onBack={() =>
                    navigate("/professor/dashboard")
                  }
                  user={currentUser}
                  onLogout={handleLogout}
                />
              ) : (
                <Navigate to="/" />
              )
            }
          />



          <Route
            path="/professor/debug-sessions"
            element={
              currentUser?.role === "professor" ? (
                <SessionDebugger
                  professorId={currentUser.id}
                  professorName={`${currentUser.firstName} ${currentUser.lastName}`}
                  courses={courses}
                />
              ) : (
                <Navigate to="/" />
              )
            }
          />

          {/* Redirection pour la route /admin */}
          <Route
            path="/admin"
            element={
              currentUser && currentUser.role === "admin" ? (
                <AdminApp />
              ) : (
                <Navigate to="/login/professor" replace />
              )
            }
          />

          {/* Route pour l'initialiseur de données */}
          <Route
            path="/init-data"
            element={<DataInitializer />}
          />

          {/* Testeurs de notifications (dev mode) */}
          <Route
            path="/notification-tester"
            element={<NotificationTester />}
          />

          <Route
            path="/auto-notification-tester"
            element={<AutoNotificationTester />}
          />

          {/* Route pour la gestion des utilisateurs */}
          <Route
            path="/user-management"
            element={
              <UserManagement
                onBack={() => navigate("/")}
                adminUser={{
                  id: 'admin_local',
                  email: 'admin@local.dev',
                  firstName: 'Admin',
                  lastName: 'Local',
                  role: 'admin',
                  avatar: 'https://ui-avatars.com/api/?name=Admin&background=2563EB&color=fff'
                }}
              />
            }
          />

          {/* Redirection pour les routes inconnues */}
          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Routes>
      </div>
    </>
  );
}

// Composant principal qui wrappe avec Router
export default function App() {
  return (
    <Router>
      <AppRoutes />
    </Router>
  );
}
