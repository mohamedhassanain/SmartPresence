/**
 * Service de démarrage automatique des cours
 * Gère les cours qui doivent démarrer automatiquement à une heure précise
 */

export interface AutoStartSchedule {
  courseId: string;
  professorId: string;
  courseName: string;
  startMode: 'manual' | 'automatic';
  recursiveDays: string[]; // ['lundi', 'mardi', etc.]
  startTime: string; // "08:00"
  endTime: string; // "10:00"
}

/**
 * Vérifie si un cours doit démarrer maintenant
 */
export const shouldCourseStartNow = (schedule: AutoStartSchedule): boolean => {
  const now = new Date();
  const dayName = getDayName(now.getDay());
  const currentTime = formatTime(now);

  console.log(`DEBUG shouldCourseStartNow for ${schedule.courseName} (ID: ${schedule.courseId}):`);
  console.log(`  Current Time: ${currentTime}, Day: ${dayName}`);
  console.log(`  Schedule Start Time: ${schedule.startTime}, End Time: ${schedule.endTime}`);
  console.log(`  Schedule Recursive Days: ${schedule.recursiveDays.join(', ')}`);

  // Vérifier que c'est le bon jour
  if (!schedule.recursiveDays.includes(dayName)) {
    console.log(`  ❌ Not the correct day. (Current: ${dayName}, Scheduled: ${schedule.recursiveDays.join(', ')})`);
    return false;
  }

  // Vérifier si c'est la bonne heure (en utilisant la plage de temps)
  const isInRange = isTimeInRange(currentTime, schedule.startTime, schedule.endTime);
  console.log(`  ⏰ Is time in range (${schedule.startTime}-${schedule.endTime})? ${isInRange ? '✅ Yes' : '❌ No'}`);
  return isInRange;
};

/**
 * Obtenir le nom du jour à partir du numéro (0=dimanche, 1=lundi, etc.)
 */
const getDayName = (dayNumber: number): string => {
  const dayNames = [
    'dimanche',
    'lundi',
    'mardi',
    'mercredi',
    'jeudi',
    'vendredi',
    'samedi',
  ];
  return dayNames[dayNumber];
};

/**
 * Formater l'heure en "HH:MM"
 */
const formatTime = (date: Date): string => {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

/**
 * Vérifier si l'heure actuelle est dans la plage
 */
const isTimeInRange = (
  currentTime: string,
  startTime: string,
  endTime: string
): boolean => {
  // Convertir en minutes pour comparaison
  const [currentHours, currentMins] = currentTime.split(':').map(Number);
  const [startHours, startMins] = startTime.split(':').map(Number);
  const [endHours, endMins] = endTime.split(':').map(Number);

  const currentTotalMins = currentHours * 60 + currentMins;
  const startTotalMins = startHours * 60 + startMins;
  const endTotalMins = endHours * 60 + endMins;

  // Vérifier si l'heure actuelle est entre l'heure de début et l'heure de fin
  // Avec une tolérance de 1 minute pour le démarrage
  return (
    currentTotalMins >= startTotalMins - 1 &&
    currentTotalMins < endTotalMins
  );
};

/**
 * Obtenir la prochaine heure de démarrage pour un cours
 */
export const getNextStartTime = (schedule: AutoStartSchedule): Date | null => {
  const now = new Date();
  const dayName = getDayName(now.getDay());
  const currentTime = formatTime(now);

  // Chercher le prochain jour récurrent
  for (let i = 0; i < 7; i++) {
    const futureDate = new Date(now);
    futureDate.setDate(futureDate.getDate() + i);
    const futureDayName = getDayName(futureDate.getDay());

    if (schedule.recursiveDays.includes(futureDayName)) {
      // Vérifier que ce n'est pas aujourd'hui après l'heure de démarrage
      if (i === 0 && currentTime > schedule.startTime) {
        continue;
      }

      // Construire la date/heure de démarrage
      const [hours, minutes] = schedule.startTime.split(':').map(Number);
      futureDate.setHours(hours, minutes, 0, 0);
      return futureDate;
    }
  }

  return null;
};

/**
 * Formater une plage horaire en texte lisible
 */
export const formatTimeRange = (
  startTime: string,
  endTime: string,
  days: string[]
): string => {
  const dayAbbrev: { [key: string]: string } = {
    lundi: 'Lun',
    mardi: 'Mar',
    mercredi: 'Mer',
    jeudi: 'Jeu',
    vendredi: 'Ven',
    samedi: 'Sam',
    dimanche: 'Dim',
  };

  const dayString = days.map((d) => dayAbbrev[d]).join(', ');
  return `${dayString} ${startTime}-${endTime}`;
};

/**
 * Créer un scheduleur pour démarrer automatiquement un cours
 */
export const scheduleAutoCourseStart = (options: {
  courseId: string;
  professorId: string;
  courseName: string;
  startMode: 'manual' | 'automatic';
  recursiveDays: string[];
  startTime: string;
  endTime: string;
  onTimeToStart: () => Promise<void>;
  onStatusUpdate: (message: string) => void;
}): (() => void) => {
  const { courseId, professorId, courseName, startMode, recursiveDays, startTime, endTime, onTimeToStart, onStatusUpdate } = options;

  let isScheduled = false;
  let checkInterval: NodeJS.Timeout | null = null;

  const schedule: AutoStartSchedule = {
    courseId,
    professorId,
    courseName,
    startMode,
    recursiveDays,
    startTime,
    endTime,
  };

  const startScheduling = () => {
    if (isScheduled) return;
    isScheduled = true;
    onStatusUpdate(`Démarrage du planificateur pour ${courseName}`);

    // Vérifier toutes les minutes
    checkInterval = setInterval(async () => {
      onStatusUpdate(`Vérification de l'heure pour ${courseName}...`);
      if (schedule.startMode === 'automatic' && shouldCourseStartNow(schedule)) {
        onStatusUpdate(`✅ Auto-démarrage du cours: ${courseName} (${courseId})`);

        try {
          await onTimeToStart();
          onStatusUpdate(`✅ Cours ${courseName} démarré automatiquement`);
        } catch (error) {
          onStatusUpdate(`❌ Erreur lors du démarrage automatique du cours ${courseName}: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
          console.error(
            `❌ Erreur lors du démarrage automatique du cours ${courseName}:`,
            error
          );
        }

        // Arrêter après le démarrage
        stopScheduling();
      }
    }, 60 * 1000); // Vérifier toutes les minutes
  };

  const stopScheduling = () => {
    if (checkInterval) {
      clearInterval(checkInterval);
      checkInterval = null;
    }
    isScheduled = false;
  };

  startScheduling();

  // Retourner fonction pour arrêter le scheduling
  return stopScheduling;
};

/**
 * Valider les paramètres de démarrage automatique
 */
export const validateAutoStartSchedule = (
  schedule: AutoStartSchedule
): { isValid: boolean; error?: string } => {
  if (schedule.startMode !== 'automatic') {
    return { isValid: true };
  }

  if (!schedule.recursiveDays || schedule.recursiveDays.length === 0) {
    return {
      isValid: false,
      error: 'Veuillez sélectionner au moins un jour pour le démarrage automatique',
    };
  }

  if (!schedule.startTime) {
    return {
      isValid: false,
      error: 'Veuillez entrer une heure de démarrage',
    };
  }

  // Vérifier le format HH:MM
  const timeRegex = /^\d{2}:\d{2}$/;
  if (!timeRegex.test(schedule.startTime)) {
    return {
      isValid: false,
      error: "L'heure doit être au format HH:MM",
    };
  }

  return { isValid: true };
};
