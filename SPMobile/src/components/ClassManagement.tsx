import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, TextInput, ActivityIndicator, Alert, Modal, ScrollView } from "react-native";
import { Picker } from "@react-native-picker/picker";
import {
  ArrowLeft,
  Plus,
  BookOpen,
  Users,
  Clock,
  MoreVertical,
  Play,
  Pause,
  X,
  Calendar,
  MapPin,
  BookMarked,
  GraduationCap,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import { type Course } from "../types/types";
import { notifySessionStarted, notifySessionEnded } from "../lib/notifications";
// import { scheduleAutoCourseStart } from "../lib/courseAutoStart"; // Will need to be adapted for RN

interface ClassManagementProps {
  professorId: string;
  courses: Course[];
  onStartMonitoring: (courseId: string, course?: Course) => void;
  onCourseDeleted?: (courseId: string) => void;
  onCourseAdded?: (course: Course) => void;
}

export function ClassManagement({
  professorId,
  courses: initialCourses,
  onStartMonitoring,
  onCourseDeleted,
  onCourseAdded,
}: ClassManagementProps) {
  const navigation = useNavigation();
  const [courses, setCourses] = useState<Course[]>(initialCourses);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [activeCourseIds, setActiveCourseIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [newCourse, setNewCourse] = useState({
    name: "",
    schedule: "",
    room: "Salle 101", // Changed from location to room for consistency with types
    selectedDay: "lundi",
    startTime: "08:00",
    endTime: "10:00",
    yearLevel: "1",
    schoolYear: "2024-2025",
    group: "G1",
    filiere: "Informatique",
    recursiveDays: ["lundi"],
  });

  // Load courses and sessions from the database
  useEffect(() => {
    loadCourses();
    loadSessions();
  }, [professorId]);

  // Auto-start schedulers (commented out for RN adaptation)
  // useEffect(() => {
  //   const activateAutoStartSchedulers = () => {
  //     const autoCourses = courses.filter((course: any) => course.recursiveDays && course.recursiveDays.length > 0 && course.startTime);
      
  //     console.log(`🔄 Activation des planificateurs pour ${autoCourses.length} cours automatiques`);
      
  //     for (const course of autoCourses) {
  //       if (course.recursiveDays && course.startTime) {
  //         const handleAutoStart = () => {
  //           console.log(`🎯 Auto-starting loaded course: ${course.name}`);
  //           onStartMonitoring(course.id);
  //           // toast.success(`🔔 Démarrage automatique du cours: ${course.name}`);
  //         };
          
  //         const handleStatusUpdate = (message: string) => {
  //           console.log(`⏰ Course scheduler [${course.name}]: ${message}`);
  //         };
          
  //         scheduleAutoCourseStart({
  //           courseId: course.id,
  //           recursiveDays: course.recursiveDays,
  //           startTime: course.startTime,
  //           onTimeToStart: handleAutoStart,
  //           onStatusUpdate: handleStatusUpdate
  //         });
  //         console.log(`📅 Planificateur activé pour: ${course.name} (${course.recursiveDays.join(", ")} ${course.startTime})`);
  //       }
  //     }
  //   };
    
  //   if (courses.length > 0) {
  //     activateAutoStartSchedulers();
  //   }
  // }, [courses, onStartMonitoring]);

  const loadCourses = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/courses/professor/${professorId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to load courses");
      }

      const data = await response.json();
      console.log(`📚 Cours du professeur ${professorId}:`, data.courses?.length || 0);
      setCourses(data.courses || []);
    } catch (error) {
      console.error("Error loading courses:", error);
      Alert.alert("Erreur", "Erreur lors du chargement des cours");
    } finally {
      setIsLoading(false);
    }
  };

  const loadSessions = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/sessions/${professorId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to load sessions");
      }

      const data = await response.json();
      const activeIds = new Set(
        (data.sessions || []).map((session: any) => session.courseId)
      );
      setActiveCourseIds(activeIds);
    } catch (error) {
      console.error("Error loading sessions:", error);
    }
  };

  const formatSchedule = () => {
    if (
      !newCourse.selectedDay ||
      !newCourse.startTime ||
      !newCourse.endTime
    )
      return "";
    const dayMap: { [key: string]: string } = {
      lundi: "Lun",
      mardi: "Mar",
      mercredi: "Mer",
      jeudi: "Jeu",
      vendredi: "Ven",
      samedi: "Sam",
    };
    return `${dayMap[newCourse.selectedDay]} ${newCourse.startTime}-${newCourse.endTime}`;
  };

  const activeCourses = courses.filter((course) => activeCourseIds.has(course.id));
  const scheduledCourses = courses.filter(
    (course) => !activeCourseIds.has(course.id),
  );

  const handleStartCourse = async (courseId: string) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/session/start`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            professorId,
            courseId,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to start session");
      }

      setActiveCourseIds(new Set(activeCourseIds).add(courseId));
      const course = courses.find((c) => c.id === courseId);
      
      await notifySessionStarted(professorId, course?.name || "Cours", courseId);
      
      Alert.alert("Succès", `Session démarrée : ${course?.name || "Cours"}`);
      onStartMonitoring(courseId, course); // Navigate to monitoring page
    } catch (error) {
      console.error("Error starting session:", error);
      Alert.alert("Erreur", "Erreur lors du démarrage de la session");
    }
  };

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
            professorId,
            courseId,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to end session");
      }

      const newActiveIds = new Set(activeCourseIds);
      newActiveIds.delete(courseId);
      setActiveCourseIds(newActiveIds);
      const course = courses.find((c) => c.id === courseId);
      
      await notifySessionEnded(professorId, course?.name || "Cours", courseId);
      
      Alert.alert("Info", `Session terminée : ${course?.name || "Cours"}`);
    } catch (error) {
      console.error("Error ending session:", error);
      Alert.alert("Erreur", "Erreur lors de la fin de la session");
    }
  };

  const handleDeleteCourse = async (courseId: string) => {
    const course = courses.find((c) => c.id === courseId);
    
    Alert.alert(
      "Confirmation",
      `Êtes-vous sûr de vouloir supprimer le cours "${course?.name}" ?`,
      [
        {
          text: "Annuler",
          style: "cancel",
        },
        {
          text: "Supprimer",
          onPress: async () => {
            try {
              const response = await fetch(
                `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/course/${professorId}/${courseId}`,
                {
                  method: "DELETE",
                  headers: {
                    Authorization: `Bearer ${publicAnonKey}`,
                  },
                }
              );

              if (!response.ok) {
                throw new Error("Failed to delete course");
              }

              const updatedCourses = courses.filter((c) => c.id !== courseId);
              setCourses(updatedCourses);
              
              const newActiveIds = new Set(activeCourseIds);
              newActiveIds.delete(courseId);
              setActiveCourseIds(newActiveIds);

              if (onCourseDeleted) {
                onCourseDeleted(courseId);
              }

              Alert.alert("Succès", "Cours supprimé avec succès");
            } catch (error) {
              console.error("Error deleting course:", error);
              Alert.alert("Erreur", "Erreur lors de la suppression du cours");
            }
          },
          style: "destructive",
        },
      ],
      { cancelable: true }
    );
  };

  const handleAddCourse = async () => {
    if (!newCourse.name) {
      Alert.alert("Erreur", "Veuillez entrer un nom de cours");
      return;
    }

    if (!newCourse.yearLevel || !newCourse.schoolYear || !newCourse.group || !newCourse.filiere) {
      Alert.alert("Erreur", "Veuillez sélectionner le niveau, l'année scolaire, le groupe et la filière");
      return;
    }

    const schedule = formatSchedule();
    if (!schedule) {
      Alert.alert("Erreur", "Veuillez sélectionner au moins un jour et une plage horaire");
      return;
    }

    try {
      setIsLoading(true);
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/course`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            professorId,
            name: newCourse.name,
            schedule: schedule,
            room: newCourse.room, // Changed from location to room
            yearLevel: newCourse.yearLevel,
            schoolYear: newCourse.schoolYear,
            group: newCourse.group,
            filiere: newCourse.filiere,
            recursiveDays: [newCourse.selectedDay],
            startTime: newCourse.startTime,
            endTime: newCourse.endTime,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to create course");
      }

      const data = await response.json();
      
      const updatedCourses = [...courses, data.course];
      setCourses(updatedCourses);
      
      if (onCourseAdded) {
        onCourseAdded(data.course);
      }
      
      Alert.alert("Succès", `Cours créé: ${newCourse.name} - ${newCourse.yearLevel}ère année - ${newCourse.filiere} - ${newCourse.schoolYear} - ${newCourse.group}`);
      
      // Auto-start scheduler (commented out for RN adaptation)
      // if (newCourse.recursiveDays && newCourse.recursiveDays.length > 0) {
      //   scheduleAutoCourseStart({
      //     courseId: data.course.id,
      //     recursiveDays: newCourse.recursiveDays,
      //     startTime: newCourse.startTime,
      //     onTimeToStart: () => {
      //       console.log(`🎯 Auto-starting course: ${newCourse.name}`);
      //       onStartMonitoring(data.course.id);
      //       // toast.success(`🔔 Démarrage automatique du cours: ${newCourse.name}`);
      //     },
      //     onStatusUpdate: (message) => {
      //       console.log(`⏰ Course scheduler: ${message}`);
      //     }
      //   });
      //   console.log(`📅 Planificateur activé pour: ${newCourse.name} (${newCourse.recursiveDays.join(", ")} ${newCourse.startTime})`);
      // }
      
      setNewCourse({
        name: "",
        schedule: "",
        room: "Salle 101",
        selectedDay: "lundi",
        startTime: "08:00",
        endTime: "10:00",
        yearLevel: "1",
        schoolYear: "2024-2025",
        group: "G1",
        filiere: "Informatique",
        recursiveDays: ["lundi"],
      });
      
      setIsAddDialogOpen(false);
    } catch (error) {
      console.error("Error creating course:", error);
      Alert.alert("Erreur", "Erreur lors de la création du cours");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-[#F9FAFB]">
      {/* Header */}
      <View className="bg-white border-b border-gray-200 p-4">
        <View className="flex-row items-center justify-between mb-4">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="flex-row items-center"
          >
            <ArrowLeft className="h-5 w-5 mr-2 text-[#6B7280]" />
            <Text className="text-[#6B7280] text-base">Retour</Text>
          </TouchableOpacity>
          <Text className="text-[#1F2937] text-lg font-semibold">Mes Classes</Text>
          <TouchableOpacity
            onPress={() => setIsAddDialogOpen(true)}
            className="p-2"
          >
            <Plus className="h-6 w-6 text-[#2563EB]" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Content */}
      <ScrollView className="flex-1 p-4">
        <View className="space-y-6 max-w-2xl mx-auto w-full">
          {/* Stats Summary */}
          <View className="flex-row flex-wrap justify-between gap-3">
            <View className="p-4 rounded-xl bg-white flex-1 shadow-sm items-center">
              <BookOpen className="h-6 w-6 text-[#2563EB] mb-2" />
              <Text className="text-[#1F2937] text-2xl font-bold">
                {courses.length}
              </Text>
              <Text className="text-[#6B7280] text-sm">
                Total cours
              </Text>
            </View>
            <View className="p-4 rounded-xl bg-white flex-1 shadow-sm items-center">
              <Clock className="h-6 w-6 text-[#F59E0B] mb-2" />
              <Text className="text-[#1F2937] text-2xl font-bold">
                {activeCourses.length}
              </Text>
              <Text className="text-[#6B7280] text-sm">En cours</Text>
            </View>
          </View>

          {/* Active Sessions */}
          {activeCourses.length > 0 && (
            <View>
              <Text className="text-[#1F2937] text-lg font-semibold mb-3">
                Sessions actives
              </Text>
              <View className="space-y-3">
                {activeCourses.map((course) => (
                  <View
                    key={course.id}
                    className="p-4 rounded-xl border-2 border-[#2563EB] bg-white shadow-sm"
                  >
                    <View className="flex-row items-start gap-3">
                      <View className="w-12 h-12 bg-gradient-to-br from-[#2563EB] to-[#1E40AF] rounded-xl flex items-center justify-center flex-shrink-0">
                        <BookOpen className="h-6 w-6 text-white" />
                      </View>
                      <View className="flex-1 min-w-0">
                        <View className="flex-row items-start justify-between mb-2">
                          <View className="flex-1">
                            <View className="flex-row items-center gap-2 mb-1">
                              <Text className="text-[#1F2937] text-base font-semibold">
                                {course.name}
                              </Text>
                              <View className="flex-row items-center gap-1">
                                <View className="w-2 h-2 rounded-full bg-[#EF4444] animate-pulse" />
                                <Text className="bg-[#EF4444]/10 text-[#EF4444] px-2.5 py-0.5 rounded-full text-xs font-semibold">
                                  En direct
                                </Text>
                              </View>
                            </View>
                            <Text className="text-[#6B7280] text-sm">
                              {course.schedule}
                            </Text>
                          </View>
                          <TouchableOpacity onPress={() => Alert.alert("Options", "Modifier, Voir détails, Terminer la session")} className="p-1">
                            <MoreVertical className="h-5 w-5 text-[#6B7280]" />
                          </TouchableOpacity>
                        </View>
                        <View className="flex-row items-center justify-between">
                          <View className="flex-row items-center gap-4 text-sm">
                            {course.room && (
                              <Text className="text-[#6B7280]">
                                <MapPin className="h-3 w-3 mr-1" />
                                {course.room}
                              </Text>
                            )}
                            {course.yearLevel && (
                              <Text className="bg-[#2563EB]/10 text-[#2563EB] px-2.5 py-0.5 rounded-full text-xs font-semibold">
                                <GraduationCap className="h-3 w-3 mr-1" />
                                {course.yearLevel === "1" && "1ère"}
                                {course.yearLevel === "2" && "2ème"}
                                {course.yearLevel === "3" && "3ème"}
                                {course.yearLevel === "4" && "4ème"}
                                {course.yearLevel === "5" && "5ème"} année
                              </Text>
                            )}
                            <Text className="text-[#6B7280]">
                              Présents:{" "}
                              <Text className="text-[#10B981] font-semibold">
                                28
                              </Text>
                            </Text>
                          </View>
                          <TouchableOpacity
                            onPress={() => onStartMonitoring(course.id, course)}
                            className="h-9 bg-[#2563EB] rounded-lg flex items-center justify-center px-3"
                          >
                            <Play className="h-4 w-4 mr-2 text-white" />
                            <Text className="text-white text-sm font-medium">Surveiller</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Scheduled Courses */}
          <View>
            <Text className="text-[#1F2937] text-lg font-semibold mb-3">
              Cours programmés
            </Text>
            <View className="space-y-3">
              {scheduledCourses.map((course) => (
                <View
                  key={course.id}
                  className="p-4 rounded-xl bg-white shadow-sm border border-gray-200"
                >
                  <View className="flex-row items-start gap-3">
                    <View className="w-12 h-12 bg-[#F9FAFB] rounded-xl flex items-center justify-center flex-shrink-0">
                      <BookOpen className="h-6 w-6 text-[#6B7280]" />
                    </View>
                    <View className="flex-1 min-w-0">
                      <View className="flex-row items-start justify-between mb-2">
                        <View className="flex-1">
                          <Text className="text-[#1F2937] font-bold text-lg mb-1 bg-[#F9FAFB] px-3 py-2 rounded-lg">
                            {course.name}
                          </Text>
                          <Text className="text-[#6B7280] text-sm">
                            <Text className="font-semibold">
                              {course.schedule?.split(" ")[0]}
                            </Text>
                            {" " +
                              (course.schedule?.split(" ").slice(1).join(" ") || "")}
                          </Text>
                          {/* Display auto-start mode */}
                          <View className="mt-1">
                            {(course.recursiveDays && course.recursiveDays.length > 0) ? (
                              <Text className="bg-purple-100 text-purple-800 px-2.5 py-0.5 rounded-full text-xs font-semibold">
                                ⏰ Auto: {(course.recursiveDays || []).map((d: string) => d.charAt(0).toUpperCase() + d.slice(1)).join(", ")} {course.startTime}
                              </Text>
                            ) : (
                              <Text className="bg-yellow-100 text-yellow-800 px-2.5 py-0.5 rounded-full text-xs font-semibold">
                                ⏳ Planifié
                              </Text>
                            )}
                          </View>
                        </View>
                        <TouchableOpacity onPress={() => Alert.alert("Options", "Démarrer la session, Modifier, Voir détails, Supprimer")} className="p-1">
                          <MoreVertical className="h-5 w-5 text-[#6B7280]" />
                        </TouchableOpacity>
                      </View>
                      <View className="space-y-2">
                        <View className="flex-row items-center gap-2 flex-wrap">
                          {course.room && (
                            <Text className="bg-[#6B7280]/10 text-[#6B7280] px-2.5 py-0.5 rounded-full text-xs font-semibold">
                              <MapPin className="h-3 w-3 mr-1" />
                              {course.room}
                            </Text>
                          )}
                          {course.yearLevel && (
                            <Text className="bg-[#2563EB]/10 text-[#2563EB] px-2.5 py-0.5 rounded-full text-xs font-semibold">
                              <GraduationCap className="h-3 w-3 mr-1" />
                              {course.yearLevel === "1" && "1ère"}
                              {course.yearLevel === "2" && "2ème"}
                              {course.yearLevel === "3" && "3ème"}
                              {course.yearLevel === "4" && "4ème"}
                              {course.yearLevel === "5" && "5ème"} année
                            </Text>
                          )}
                          {course.group && (
                            <Text className="bg-[#10B981]/10 text-[#10B981] px-2.5 py-0.5 rounded-full text-xs font-semibold">
                              <Users className="h-3 w-3 mr-1" />
                              {course.group}
                            </Text>
                          )}
                          {course.schoolYear && (
                            <Text className="bg-[#F59E0B]/10 text-[#F59E0B] px-2.5 py-0.5 rounded-full text-xs font-semibold">
                              <Calendar className="h-3 w-3 mr-1" />
                              {course.schoolYear}
                            </Text>
                          )}
                          {course.filiere && (
                            <Text className="bg-[#8B5CF6]/10 text-[#8B5CF6] px-2.5 py-0.5 rounded-full text-xs font-semibold">
                              <BookMarked className="h-3 w-3 mr-1" />
                              {course.filiere}
                            </Text>
                          )}
                        </View>
                        <TouchableOpacity
                          className="h-9 rounded-lg bg-[#2563EB] flex items-center justify-center px-3 w-full mt-2"
                          onPress={() => handleStartCourse(course.id)}
                        >
                          <Play className="h-4 w-4 mr-2 text-white" />
                          <Text className="text-white text-sm font-medium">Démarrer</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* Quick Actions */}
          <View className="p-4 rounded-xl bg-white shadow-sm border border-[#2563EB]/20">
            <Text className="text-[#1F2937] text-lg font-semibold mb-3">
              Actions rapides
            </Text>
            <View className="flex-row flex-wrap justify-between gap-3">
              <TouchableOpacity
                className="h-12 rounded-lg flex-1 flex-row items-center justify-start px-4 border border-gray-300 bg-white shadow-sm"
                onPress={() => setIsAddDialogOpen(true)}
              >
                <Plus className="h-5 w-5 mr-2 text-[#2563EB]" />
                <Text className="text-[#1F2937] text-base">Nouveau cours</Text>
              </TouchableOpacity>
              <TouchableOpacity
                className="h-12 rounded-lg flex-1 flex-row items-center justify-start px-4 border border-gray-300 bg-white shadow-sm"
                onPress={() => Alert.alert("Importer", "Fonctionnalité d'importation à implémenter")}
              >
                <Users className="h-5 w-5 mr-2 text-[#6B7280]" />
                <Text className="text-[#1F2937] text-base">Importer liste</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Dialogue d'ajout de cours */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={isAddDialogOpen}
        onRequestClose={() => setIsAddDialogOpen(false)}
      >
        <View className="flex-1 justify-center items-center bg-black/50">
          <View className="w-11/12 max-w-md bg-white rounded-lg p-6">
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-row items-center">
                <BookMarked className="h-5 w-5 mr-2 text-[#2563EB]" />
                <Text className="text-[#1F2937] text-lg font-semibold">Nouveau cours</Text>
              </View>
              <TouchableOpacity onPress={() => setIsAddDialogOpen(false)}>
                <X className="h-5 w-5 text-gray-500" />
              </TouchableOpacity>
            </View>
            <Text className="text-[#6B7280] text-sm mb-4">
              Remplissez les informations ci-dessous pour créer un nouveau cours.
            </Text>

            <ScrollView className="max-h-[70vh]">
              <View className="gap-4 py-4">
                <View className="space-y-2">
                  <Text className="flex-row items-center text-sm font-medium text-[#1F2937]">
                    <BookOpen className="h-4 w-4 mr-2 text-gray-500" />
                    Nom du cours
                  </Text>
                  <TextInput
                    placeholder="Ex: Algorithmique avancée"
                    value={newCourse.name}
                    onChangeText={(text) =>
                      setNewCourse({
                        ...newCourse,
                        name: text,
                      })
                    }
                    className="flex h-10 w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-[#1F2937]"
                  />
                </View>

                <View className="space-y-2">
                  <Text className="flex-row items-center text-sm font-medium text-[#1F2937]">
                    <Calendar className="h-4 w-4 mr-2 text-gray-500" />
                    Jour de cours
                  </Text>
                  <View className="border border-gray-300 rounded-md">
              <Picker
                selectedValue={newCourse.selectedDay}
                onValueChange={(itemValue) =>
                  setNewCourse({
                    ...newCourse,
                    selectedDay: itemValue as string,
                  })
                }
                style={{ height: 50, width: '100%' }}
              >
                <Picker.Item label="Lundi" value="lundi" />
                <Picker.Item label="Mardi" value="mardi" />
                <Picker.Item label="Mercredi" value="mercredi" />
                <Picker.Item label="Jeudi" value="jeudi" />
                <Picker.Item label="Vendredi" value="vendredi" />
                <Picker.Item label="Samedi" value="samedi" />
              </Picker>
                  </View>
                </View>

                <View className="flex-row justify-between gap-4">
                  <View className="flex-1 space-y-2">
                    <Text className="flex-row items-center text-sm font-medium text-[#1F2937]">
                      <Clock className="h-4 w-4 mr-2 text-gray-500" />
                      Heure de début
                    </Text>
                    <TextInput
                      value={newCourse.startTime}
                      onChangeText={(text) =>
                        setNewCourse({
                          ...newCourse,
                          startTime: text,
                        })
                      }
                      className="flex h-10 w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-[#1F2937]"
                      keyboardType="numbers-and-punctuation" // For time input
                    />
                  </View>
                  <View className="flex-1 space-y-2">
                    <Text className="flex-row items-center text-sm font-medium text-[#1F2937]">
                      <Clock className="h-4 w-4 mr-2 text-gray-500" />
                      Heure de fin
                    </Text>
                    <TextInput
                      value={newCourse.endTime}
                      onChangeText={(text) =>
                        setNewCourse({
                          ...newCourse,
                          endTime: text,
                        })
                      }
                      className="flex h-10 w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-[#1F2937]"
                      keyboardType="numbers-and-punctuation" // For time input
                    />
                  </View>
                </View>

                <View className="space-y-2">
                  <Text className="flex-row items-center text-sm font-medium text-[#1F2937]">
                    <MapPin className="h-4 w-4 mr-2 text-gray-500" />
                    Salle
                  </Text>
                  <TextInput
                    placeholder="Ex: A201, B12, Amphi 1"
                    value={newCourse.room}
                    onChangeText={(text) =>
                      setNewCourse({
                        ...newCourse,
                        room: text,
                      })
                    }
                    className="flex h-10 w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-[#1F2937]"
                  />
                </View>

                <View className="flex-row justify-between gap-4">
                  <View className="flex-1 space-y-2">
                    <Text className="flex-row items-center text-sm font-medium text-[#1F2937]">
                      <GraduationCap className="h-4 w-4 mr-2 text-gray-500" />
                      Niveau <Text className="text-red-500 ml-1">*</Text>
                    </Text>
                  <View className="border border-gray-300 rounded-md">
                    <Picker
                      selectedValue={newCourse.yearLevel}
                      onValueChange={(itemValue) =>
                        setNewCourse({
                          ...newCourse,
                          yearLevel: itemValue as string,
                        })
                      }
                      style={{ height: 50, width: '100%' }}
                    >
                      <Picker.Item label="1ère" value="1" />
                      <Picker.Item label="2ème" value="2" />
                      <Picker.Item label="3ème" value="3" />
                      <Picker.Item label="4ème" value="4" />
                      <Picker.Item label="5ème" value="5" />
                    </Picker>
                  </View>
                  </View>
                  
                  <View className="flex-1 space-y-2">
                    <Text className="flex-row items-center text-sm font-medium text-[#1F2937]">
                      <Calendar className="h-4 w-4 mr-2 text-gray-500" />
                      Année <Text className="text-red-500 ml-1">*</Text>
                    </Text>
                    <View className="border border-gray-300 rounded-md">
                      <Picker
                        selectedValue={newCourse.schoolYear}
                        onValueChange={(itemValue) =>
                          setNewCourse({
                            ...newCourse,
                            schoolYear: itemValue as string,
                          })
                        }
                        style={{ height: 50, width: '100%' }}
                      >
                        <Picker.Item label="2023-2024" value="2023-2024" />
                        <Picker.Item label="2024-2025" value="2024-2025" />
                        <Picker.Item label="2025-2026" value="2025-2026" />
                        <Picker.Item label="2026-2027" value="2026-2027" />
                      </Picker>
                    </View>
                  </View>
                </View>
                
                <View className="flex-row justify-between gap-4">
                  <View className="flex-1 space-y-2">
                    <Text className="flex-row items-center text-sm font-medium text-[#1F2937]">
                      <Users className="h-4 w-4 mr-2 text-gray-500" />
                      Groupe <Text className="text-red-500 ml-1">*</Text>
                    </Text>
                    <View className="border border-gray-300 rounded-md">
                      <Picker
                        selectedValue={newCourse.group}
                        onValueChange={(itemValue) =>
                          setNewCourse({
                            ...newCourse,
                            group: itemValue as string,
                          })
                        }
                        style={{ height: 50, width: '100%' }}
                      >
                        <Picker.Item label="G1" value="G1" />
                        <Picker.Item label="G2" value="G2" />
                        <Picker.Item label="G3" value="G3" />
                        <Picker.Item label="G4" value="G4" />
                        <Picker.Item label="G5" value="G5" />
                        <Picker.Item label="A" value="A" />
                        <Picker.Item label="B" value="B" />
                        <Picker.Item label="C" value="C" />
                        <Picker.Item label="D" value="D" />
                      </Picker>
                    </View>
                  </View>
                  
                  <View className="flex-1 space-y-2">
                    <Text className="flex-row items-center text-sm font-medium text-[#1F2937]">
                      <BookMarked className="h-4 w-4 mr-2 text-gray-500" />
                      Filière <Text className="text-red-500 ml-1">*</Text>
                    </Text>
                    <View className="border border-gray-300 rounded-md">
                      <Picker
                        selectedValue={newCourse.filiere}
                        onValueChange={(itemValue) =>
                          setNewCourse({
                            ...newCourse,
                            filiere: itemValue as string,
                          })
                        }
                        style={{ height: 50, width: '100%' }}
                      >
                        <Picker.Item label="Informatique" value="Informatique" />
                        <Picker.Item label="Génie Civil" value="Génie Civil" />
                        <Picker.Item label="Électronique" value="Électronique" />
                        <Picker.Item label="Mécanique" value="Mécanique" />
                        <Picker.Item label="Télécommunications" value="Télécommunications" />
                        <Picker.Item label="Gestion" value="Gestion" />
                        <Picker.Item label="Architecture" value="Architecture" />
                      </Picker>
                    </View>
                  </View>
                </View>

                <View className="text-xs bg-[#F9FAFB] p-2 rounded-md">
                  <Text className="text-[#6B7280]">
                    ⚠️ <Text className="font-bold">Important:</Text> Les étudiants ne verront que les cours de leur niveau, année scolaire, groupe ET filière.
                  </Text>
                </View>
              </View>
            </ScrollView>

            <View className="flex-row justify-end gap-2 mt-4">
              <TouchableOpacity
                onPress={() => setIsAddDialogOpen(false)}
                className="px-4 py-2 rounded-lg border border-gray-300 bg-white"
              >
                <Text className="text-[#1F2937] text-base">Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleAddCourse}
                disabled={!newCourse.name || isLoading}
                className={`px-4 py-2 rounded-lg bg-[#2563EB] flex-row items-center justify-center ${!newCourse.name || isLoading ? "opacity-50" : ""}`}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#ffffff" className="mr-2" />
                ) : (
                  <Plus className="h-4 w-4 mr-2 text-white" />
                )}
                <Text className="text-white text-base">{isLoading ? "Création..." : "Créer le cours"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
