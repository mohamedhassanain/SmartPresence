import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import {
  ArrowLeft,
  BookOpen,
  Users,
  Calendar,
  ChevronRight,
  Search,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import { type Course } from "../types/types"; // Using Course type from shared types

interface CourseSelectionForMonitoringProps {
  professorId: string;
  // onBack and onSelectCourse will be handled by navigation
}

export function CourseSelectionForMonitoring({
  professorId,
}: CourseSelectionForMonitoringProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const navigation = useNavigation();

  useEffect(() => {
    fetchCourses();
  }, [professorId]);

  const fetchCourses = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/courses/professor/${professorId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setCourses(data.courses || []);
      }
    } catch (error) {
      console.error("Erreur récupération cours:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredCourses = courses.filter((course) =>
    course.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const onSelectCourse = (courseId: string, courseName: string) => {
    navigation.navigate("SessionMonitoring" as never, { courseId, courseName, professorId } as never);
  };

  return (
    <View className="flex-1 bg-[#F9FAFB]">
      {/* Header */}
      <View className="bg-white border-b p-3 sticky top-0 z-40">
        <View className="flex-row items-center gap-3 max-w-4xl mx-auto">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="h-8 w-8 p-0 items-center justify-center"
          >
            <ArrowLeft className="h-5 w-5 text-[#6B7280]" />
          </TouchableOpacity>
          <View className="flex-1">
            <Text className="text-[#1F2937] text-lg font-semibold">
              Sélectionner un cours
            </Text>
            <Text className="text-xs text-[#6B7280]">
              Choisissez le cours à surveiller
            </Text>
          </View>
        </View>
      </View>

      {/* Contenu */}
      <ScrollView className="flex-1 p-3 pb-20">
        <View className="space-y-3 max-w-4xl mx-auto w-full">
          {/* Barre de recherche */}
          <View className="p-3 rounded-xl bg-white shadow-sm">
            <View className="relative flex-row items-center">
              <Search className="absolute left-3 h-4 w-4 text-[#6B7280]" />
              <TextInput
                placeholder="Rechercher un cours..."
                value={searchTerm}
                onChangeText={setSearchTerm}
                className="pl-10 flex-1 h-10 rounded-lg text-base border border-gray-300"
              />
            </View>
          </View>

          {/* Liste des cours */}
          {loading ? (
            <View className="py-8 items-center">
              <ActivityIndicator size="large" color="#2563EB" className="mb-4" />
              <Text className="text-[#6B7280]">Chargement des cours...</Text>
            </View>
          ) : filteredCourses.length === 0 ? (
            <View className="p-8 rounded-xl bg-white shadow-sm items-center">
              <BookOpen className="h-12 w-12 text-[#6B7280] mx-auto mb-3 opacity-50" />
              <Text className="text-[#6B7280] text-base">
                {searchTerm
                  ? "Aucun cours trouvé"
                  : "Vous n'avez pas encore de cours"}
              </Text>
            </View>
          ) : (
            <View className="space-y-2">
              {filteredCourses.map((course) => (
                <TouchableOpacity
                  key={course.id}
                  className="p-4 rounded-xl bg-white shadow-sm active:shadow-md"
                  onPress={() => onSelectCourse(course.id, course.name)}
                >
                  <View className="flex-row items-center gap-3">
                    <View className="h-12 w-12 rounded-lg bg-gradient-to-br from-[#2563EB] to-[#1E40AF] flex items-center justify-center flex-shrink-0">
                      <BookOpen className="h-6 w-6 text-white" />
                    </View>

                    <View className="flex-1 min-w-0">
                      <Text className="text-[#1F2937] text-base font-semibold truncate">
                        {course.name}
                      </Text>
                      <View className="flex-row items-center gap-2 text-xs text-[#6B7280] mt-1">
                        <Calendar className="h-3 w-3" />
                        <Text>{course.schedule}</Text>
                      </View>
                    </View>

                    <View className="flex-row items-center gap-2 flex-shrink-0">
                      <Text className="bg-[#2563EB]/10 text-[#2563EB] px-2.5 py-0.5 rounded-full text-xs font-semibold">
                        <Users className="h-3 w-3 mr-1" />
                        {/* {course.studentCount} */} {/* studentCount is not in Course type */}
                        30 {/* Placeholder */}
                      </Text>
                      <ChevronRight className="h-5 w-5 text-[#6B7280]" />
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
