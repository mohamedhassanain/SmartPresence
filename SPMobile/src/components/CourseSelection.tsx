import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, TextInput, ActivityIndicator } from "react-native";
import { ArrowLeft, Search, BookOpen, Clock, MapPin, Calendar } from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import { type Course as CourseType } from "../types/types"; // Use CourseType from shared types

interface CourseSelectionProps {
  // onBack and onSelectCourse will be handled by navigation
  studentId: string;
}

export function CourseSelection({ studentId }: CourseSelectionProps) {
  const navigation = useNavigation();
  const [courses, setCourses] = useState<CourseType[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [studentYearLevel, setStudentYearLevel] = useState<string>("");

  // Fonction pour obtenir le nom du jour actuel en français
  const getCurrentDayName = () => {
    const days = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
    const date = new Date();
    return days[date.getDay()];
  };

  useEffect(() => {
    const fetchStudentAndCourses = async () => {
      try {
        // Utiliser la nouvelle route qui filtre automatiquement par yearLevel, schoolYear ET group
        const response = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/courses/student/${studentId}`,
          {
            headers: {
              Authorization: `Bearer ${publicAnonKey}`,
            },
          }
        );

        if (response.ok) {
          const data = await response.json();
          
          if (data.warning) {
            console.warn(`⚠️ ${data.warning}`);
          }
          
          // Assuming student details are also returned in the data object
          if (data.student && data.student.yearLevel) {
            setStudentYearLevel(data.student.yearLevel);
          }

          console.log(`✅ Cours filtrés pour l'étudiant ${studentId}:`, data.courses?.length || 0);
          
          // Filtrer les cours par jour actuel
          const currentDay = getCurrentDayName();
          const coursesForToday = (data.courses || []).filter((course: CourseType) => 
            course.schedule && course.schedule.includes(currentDay)
          );
          
          setCourses(coursesForToday);
          
          // Log pour debug
          if (coursesForToday.length > 0) {
            const firstCourse = coursesForToday[0];
            console.log(`📚 Exemple de cours (aujourd'hui): ${firstCourse.name} - Prof ${firstCourse.professorName}`);
          }
        } else {
          const errorData = await response.json();
          console.error("Erreur lors de la récupération des cours:", errorData);
        }
      } catch (error) {
        console.error("Error fetching student courses:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStudentAndCourses();
  }, [studentId]);

  const filteredCourses = courses.filter((course) =>
    course.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    course.professorName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getCurrentTime = () => {
    const now = new Date();
    return now.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getCurrentDate = () => {
    const now = new Date();
    return now.toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const onSelectCourse = (courseId: string, courseName: string, professorId: string) => {
    navigation.navigate("AttendanceCamera" as never, { courseId, courseName, professorId } as never);
  };

  return (
    <View className="flex-1 bg-[#F9FAFB]">
      {/* Header */}
      <View className="bg-white border-b border-gray-200 p-3 sticky top-0 z-40">
        <View className="flex-row items-center justify-between mb-3 max-w-2xl mx-auto">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="flex-row items-center flex-shrink-0"
          >
            <ArrowLeft className="h-5 w-5 mr-2 text-[#6B7280]" />
            <Text className="text-[#6B7280] text-base">Retour</Text>
          </TouchableOpacity>
          <Text className="text-[#1F2937] text-sm font-semibold truncate px-2">Marquer présence</Text>
          <View className="w-12 flex-shrink-0" />
        </View>

        {/* Date & Time */}
        <View className="text-center mb-3 max-w-2xl mx-auto">
          <Text className="text-[#1F2937] text-xs truncate">{getCurrentDate()}</Text>
          <Text className="text-[#2563EB] text-xl font-bold">{getCurrentTime()}</Text>
          {studentYearLevel && (
            <Text className="text-[#6B7280] text-xs mt-1">
              Vous êtes en {studentYearLevel === "1" && "1ère"}
              {studentYearLevel === "2" && "2ème"}
              {studentYearLevel === "3" && "3ème"}
              {studentYearLevel === "4" && "4ème"}
              {studentYearLevel === "5" && "5ème"} année
            </Text>
          )}
        </View>

        {/* Search */}
        <View className="relative max-w-2xl mx-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[#6B7280]" />
          <TextInput
            placeholder="Rechercher un cours..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            className="pl-10 h-12 rounded-lg text-base border border-gray-300"
          />
        </View>
      </View>

      {/* Content */}
      <View className="flex-1 p-3">
        <View className="space-y-3 max-w-2xl mx-auto w-full">
          {loading ? (
            <View className="p-6 rounded-xl bg-white shadow-sm items-center">
              <ActivityIndicator size="large" color="#2563EB" />
              <Text className="text-[#6B7280] text-sm mt-3">Chargement des cours...</Text>
            </View>
          ) : filteredCourses.length === 0 ? (
            <View className="p-6 rounded-xl bg-white shadow-sm items-center">
              <BookOpen className="h-10 w-10 text-[#6B7280] mx-auto mb-3" />
              <Text className="text-[#1F2937] mb-2 text-sm font-semibold">
                {searchQuery ? "Aucun cours trouvé" : "Aucun cours disponible"}
              </Text>
              <Text className="text-[#6B7280] text-xs text-center">
                {searchQuery
                  ? "Essayez une autre recherche"
                  : studentYearLevel 
                    ? `Aucun cours n'a été créé pour votre niveau (${studentYearLevel === "1" ? "1ère" : studentYearLevel === "2" ? "2ème" : studentYearLevel === "3" ? "3ème" : studentYearLevel === "4" ? "4ème" : "5ème"} année). Contactez votre professeur.`
                    : "Les professeurs n'ont pas encore créé de cours. Consultez l'initialisateur de données."}
              </Text>
            </View>
          ) : (
            <>
              <View className="flex-row items-center justify-between mb-2">
                <Text className="text-[#6B7280] text-xs">
                  {filteredCourses.length} cours disponible
                  {filteredCourses.length > 1 ? "s" : ""}
                </Text>
              </View>

              {filteredCourses.map((course) => (
                <TouchableOpacity
                  key={course.id}
                  className="p-3 rounded-xl bg-white shadow-sm active:bg-gray-100"
                  onPress={() => onSelectCourse(course.id, course.name, course.professorId)}
                >
                  <View className="flex-row items-start justify-between mb-3">
                    <View className="flex-1 min-w-0">
                      <Text className="text-[#1F2937] mb-1 text-sm font-semibold truncate">
                        {course.name}
                      </Text>
                      <Text className="text-[#6B7280] text-xs truncate">
                        Prof. {course.professorName || "Non assigné"}
                      </Text>
                    </View>
                    <View className="flex items-center justify-center w-10 h-10 bg-[#2563EB]/10 rounded-full flex-shrink-0 ml-2">
                      <BookOpen className="h-5 w-5 text-[#2563EB]" />
                    </View>
                  </View>

                  <View className="flex-row flex-wrap gap-2 text-xs">
                    {course.yearLevel && (
                      <View className="flex-row items-center gap-2 text-[#6B7280]">
                        <Text className="truncate">Année: {course.yearLevel}</Text>
                      </View>
                    )}
                    {course.schoolYear && (
                      <View className="flex-row items-center gap-2 text-[#6B7280]">
                        <Text className="truncate">Année Scolaire: {course.schoolYear}</Text>
                      </View>
                    )}
                    {course.group && (
                      <View className="flex-row items-center gap-2 text-[#6B7280]">
                        <Text className="truncate">Groupe: {course.group}</Text>
                      </View>
                    )}
                    {course.schedule && (
                      <View className="flex-row items-center gap-2 text-[#6B7280]">
                        <Calendar className="h-4 w-4 flex-shrink-0" />
                        <Text className="truncate">{course.schedule}</Text>
                      </View>
                    )}
                    {course.startTime && course.endTime && (
                      <View className="flex-row items-center gap-2 text-[#6B7280]">
                        <Clock className="h-4 w-4 flex-shrink-0" />
                        <Text className="truncate">
                          {course.startTime} - {course.endTime}
                        </Text>
                      </View>
                    )}
                    {course.room && (
                      <View className="flex-row items-center gap-2 text-[#6B7280]">
                        <MapPin className="h-4 w-4 flex-shrink-0" />
                        <Text className="truncate">{course.room}</Text>
                      </View>
                    )}
                  </View>

                  <TouchableOpacity className="w-full mt-3 h-10 bg-[#2563EB] rounded-lg flex items-center justify-center"
                    onPress={() => onSelectCourse(course.id, course.name, course.professorId)}
                  >
                    <Text className="text-white text-sm font-medium">Sélectionner ce cours</Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              ))}
            </>
          )}
        </View>
      </View>
    </View>
  );
}
