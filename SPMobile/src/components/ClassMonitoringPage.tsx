import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, ActivityIndicator, Alert } from "react-native";
import { ArrowLeft, AlertTriangle } from "lucide-react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import { SessionMonitoring } from "./SessionMonitoring"; // Assuming SessionMonitoring is also adapted

interface ClassMonitoringPageRouteParams {
  courseId: string;
  professorId: string;
}

interface Course {
  id: string;
  name: string;
  professorId: string;
  schedule?: string; // Made optional as it might not always be present or needed here
}

export function ClassMonitoringPage() {
  const navigation = useNavigation();
  const route = useRoute();
  const { courseId, professorId } = route.params as ClassMonitoringPageRouteParams;

  const [course, setCourse] = useState<Course | null>(null);
  const [activeSession, setActiveSession] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log("🎯 ClassMonitoringPage - Paramètres:", { courseId, professorId });
    fetchCourseData();
  }, [courseId, professorId]);

  const fetchCourseData = async () => {
    try {
      // Récupérer les informations du cours
      const courseResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/courses/professor/${professorId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (courseResponse.ok) {
        const coursesData = await courseResponse.json();
        console.log("📚 Courses récupérés:", coursesData.courses);
        console.log("🔍 Recherche cours avec ID:", courseId);
        
        const foundCourse = coursesData.courses?.find(
          (c: Course) => c.id === courseId
        );
        
        console.log("✅ Cours trouvé:", foundCourse);
        setCourse(foundCourse || null);
      } else {
        console.error("❌ Erreur récupération cours:", courseResponse.status);
      }

      // Vérifier s'il y a une session active
      const sessionResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/session/active/${courseId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (sessionResponse.ok) {
        const sessionData = await sessionResponse.json();
        setActiveSession(sessionData.session?.id || null);
      }
    } catch (error) {
      console.error("Erreur chargement données:", error);
      Alert.alert("Erreur", "Erreur lors du chargement des données de cours.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 bg-[#F9FAFB] items-center justify-center">
        <View className="text-center">
          <ActivityIndicator size="large" color="#2563EB" className="mb-4" />
          <Text className="text-[#6B7280]">Chargement...</Text>
        </View>
      </View>
    );
  }

  if (!course) {
    return (
      <View className="flex-1 bg-[#F9FAFB] items-center justify-center p-4">
        <View className="text-center max-w-md">
          <AlertTriangle className="h-12 w-12 text-[#EF4444] mx-auto mb-4" />
          <Text className="text-xl mb-2 text-[#1F2937] font-semibold">Cours introuvable</Text>
          <Text className="text-sm text-[#6B7280] mb-4">
            Le cours avec l'ID <Text className="bg-gray-200 px-2 py-1 rounded">{courseId}</Text> n'a pas été trouvé.
          </Text>
          <Text className="text-xs text-[#6B7280] mb-4">
            Vérifiez que le cours existe et que vous y avez accès.
          </Text>
          <TouchableOpacity onPress={() => navigation.goBack()} className="w-full h-10 bg-[#2563EB] rounded-lg flex items-center justify-center">
            <Text className="text-white text-base font-medium">Retour aux classes</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <SessionMonitoring
      courseId={courseId}
      courseName={course.name}
      professorId={professorId}
      onBack={() => navigation.goBack()}
    />
  );
}
