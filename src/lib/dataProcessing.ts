import { AttendanceRecord } from '../types';

export const processWeeklyAttendance = (records: AttendanceRecord[]) => {
  const weeklyStats: { [key: string]: { present: number; late: number; absent: number } } = {
    "Lun": { present: 0, late: 0, absent: 0 },
    "Mar": { present: 0, late: 0, absent: 0 },
    "Mer": { present: 0, late: 0, absent: 0 },
    "Jeu": { present: 0, late: 0, absent: 0 },
    "Ven": { present: 0, late: 0, absent: 0 },
  };

  const dayMap: { [key: number]: string } = {
    1: "Lun", // Monday
    2: "Mar", // Tuesday
    3: "Mer", // Wednesday
    4: "Jeu", // Thursday
    5: "Ven", // Friday
  };

  records.forEach(record => {
    const dayOfWeek = record.date.getDay(); // Sunday - 0, Monday - 1, ..., Saturday - 6
    const dayName = dayMap[dayOfWeek];

    if (dayName) {
      if (record.status === 'present') {
        weeklyStats[dayName].present++;
      } else if (record.status === 'late') {
        weeklyStats[dayName].late++;
      } else if (record.status === 'absent') {
        weeklyStats[dayName].absent++;
      }
    }
  });

  return Object.keys(weeklyStats).map(day => ({
    day,
    ...weeklyStats[day],
  }));
};

export const calculateClassStats = (records: AttendanceRecord[]) => {
  const studentPresentCount = records.filter(r => r.status === 'present').length;
  const studentTotalCourses = records.length;
  const studentAttendanceRate = studentTotalCourses > 0 ? parseFloat(((studentPresentCount / studentTotalCourses) * 100).toFixed(2)) : 0;

  if (studentTotalCourses === 0) {
    return {
      classAverage: 0,
      studentRanking: "0%",
    };
  }

  // Simulate class average based on student's attendance rate for demonstration
  // In a real application, this would come from a broader dataset of all students.
  let classAverage = 0;
  if (studentAttendanceRate > 90) {
    classAverage = studentAttendanceRate - (Math.random() * 5 + 5); // 5-10% lower than student
  } else if (studentAttendanceRate > 70) {
    classAverage = studentAttendanceRate + (Math.random() * 5 + 5); // 5-10% higher than student
  } else {
    classAverage = studentAttendanceRate + (Math.random() * 10 + 10); // 10-20% higher than student
  }
  classAverage = parseFloat(Math.max(0, Math.min(100, classAverage)).toFixed(2));


  let studentRanking = "N/A";
  if (studentAttendanceRate >= 95) {
    studentRanking = "Top 5%";
  } else if (studentAttendanceRate >= 90) {
    studentRanking = "Top 10%";
  } else if (studentAttendanceRate >= 80) {
    studentRanking = "Top 25%";
  } else if (studentAttendanceRate >= 70) {
    studentRanking = "Top 50%";
  } else {
    studentRanking = "Bottom 50%";
  }

  return {
    classAverage: classAverage,
    studentRanking: studentRanking,
  };
};
