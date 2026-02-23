import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-c5127dd1/health", (c) => {
  return c.json({ status: "ok" });
});

// --- User Management Routes ---

// Get all users by role
app.get("/make-server-c5127dd1/users/:role", async (c) => {
  try {
    const role = c.req.param("role");
    
    if (role !== "student" && role !== "professor") {
      return c.json({ error: "Invalid role. Must be 'student' or 'professor'" }, 400);
    }

    const prefix = `user:${role}:`;
    const users = await kv.getByPrefix(prefix);
    
    return c.json({ users });
  } catch (error) {
    console.error("Error fetching users:", error);
    return c.json({ error: "Failed to fetch users", details: error.message }, 500);
  }
});

// Get a specific user
app.get("/make-server-c5127dd1/user/:role/:email", async (c) => {
  try {
    const role = c.req.param("role");
    const email = c.req.param("email");
    
    if (role !== "student" && role !== "professor") {
      return c.json({ error: "Invalid role" }, 400);
    }

    const key = `user:${role}:${email.toLowerCase()}`;
    const user = await kv.get(key);
    
    if (!user) {
      return c.json({ error: "User not found" }, 404);
    }
    
    return c.json({ user });
  } catch (error) {
    console.error("Error fetching user:", error);
    return c.json({ error: "Failed to fetch user", details: error.message }, 500);
  }
});

// Create a new user
app.post("/make-server-c5127dd1/user", async (c) => {
  try {
    const body = await c.req.json();
    const { 
      email, 
      password, 
      firstName, 
      lastName, 
      role, 
      pin, 
      avatar,
      // Champs étudiants
      niveau,
      anneeScolaire,
      filiere,
      telephoneEtudiant,
      telephoneConseiller,
      groupe,
      // Champs professeurs
      telephoneProfesseur,
      matieres
    } = body;

    // Validation
    if (!email || !password || !firstName || !lastName || !role) {
      return c.json({ error: "Missing required fields: email, password, firstName, lastName, role" }, 400);
    }

    if (role !== "student" && role !== "professor") {
      return c.json({ error: "Invalid role. Must be 'student' or 'professor'" }, 400);
    }

    // PIN requis pour étudiants ET professeurs
    if (!pin) {
      return c.json({ error: "PIN is required" }, 400);
    }

    // Check if user already exists
    const key = `user:${role}:${email.toLowerCase()}`;
    const existingUser = await kv.get(key);
    
    if (existingUser) {
      return c.json({ error: "User with this email already exists" }, 409);
    }

    // Generate user ID
    const userId = `${role}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Create user object
    // NOTE: In production, password should be hashed with bcrypt
    const userData = {
      email: email.toLowerCase(),
      password, // TODO: Hash with bcrypt in production
      user: {
        id: userId,
        email: email.toLowerCase(),
        firstName,
        lastName,
        role,
        avatar: avatar || `https://ui-avatars.com/api/?name=${firstName}+${lastName}&background=random`,
        ...(role === "student" && niveau && { yearLevel: niveau })
      }
    };

    // Ajouter le PIN pour tous les utilisateurs
    if (pin) {
      userData.pin = pin;
    }

    // Add student-specific fields
    if (role === "student") {
      if (niveau) userData.niveau = niveau;
      if (anneeScolaire) userData.anneeScolaire = anneeScolaire;
      if (filiere) userData.filiere = filiere;
      if (telephoneEtudiant) userData.telephoneEtudiant = telephoneEtudiant;
      if (telephoneConseiller) userData.telephoneConseiller = telephoneConseiller;
      if (groupe) userData.groupe = groupe;
    }

    // Add professor-specific fields
    if (role === "professor") {
      if (telephoneProfesseur) userData.telephoneProfesseur = telephoneProfesseur;
      if (matieres && Array.isArray(matieres)) userData.matieres = matieres;
    }

    // Store user in database
    await kv.set(key, userData);

    console.log(`✅ User created: ${email} (${role})`);

    return c.json({ 
      success: true, 
      message: "User created successfully",
      user: userData.user
    }, 201);
  } catch (error) {
    console.error("Error creating user:", error);
    return c.json({ error: "Failed to create user", details: error.message }, 500);
  }
});

// Update user password
app.put("/make-server-c5127dd1/user/:role/:email/password", async (c) => {
  try {
    const role = c.req.param("role");
    const email = c.req.param("email");
    const body = await c.req.json();
    const { newPassword } = body;

    if (!newPassword) {
      return c.json({ error: "New password is required" }, 400);
    }

    const key = `user:${role}:${email.toLowerCase()}`;
    const userData = await kv.get(key);
    
    if (!userData) {
      return c.json({ error: "User not found" }, 404);
    }

    // Update password (TODO: Hash with bcrypt in production)
    userData.password = newPassword;
    await kv.set(key, userData);

    console.log(`✅ Password updated for: ${email}`);

    return c.json({ 
      success: true, 
      message: "Password updated successfully"
    });
  } catch (error) {
    console.error("Error updating password:", error);
    return c.json({ error: "Failed to update password", details: error.message }, 500);
  }
});

// Delete a user
app.delete("/make-server-c5127dd1/user/:role/:email", async (c) => {
  try {
    const role = c.req.param("role");
    const email = c.req.param("email");
    
    const key = `user:${role}:${email.toLowerCase()}`;
    const user = await kv.get(key);
    
    if (!user) {
      return c.json({ error: "User not found" }, 404);
    }

    await kv.del(key);

    console.log(`✅ User deleted: ${email}`);

    return c.json({ 
      success: true, 
      message: "User deleted successfully"
    });
  } catch (error) {
    console.error("Error deleting user:", error);
    return c.json({ error: "Failed to delete user", details: error.message }, 500);
  }
});

// --- Course Management Routes ---

// Get all courses (for all professors) - can be filtered by yearLevel for students
app.get("/make-server-c5127dd1/courses", async (c) => {
  try {
    const yearLevel = c.req.query("yearLevel"); // Query param pour filtrer par niveau
    const prefix = `course:`;
    const allCourses = await kv.getByPrefix(prefix);
    
    // Filter by yearLevel if provided
    let filteredCourses = allCourses;
    if (yearLevel) {
      filteredCourses = allCourses.filter((course: any) => 
        course.yearLevel === yearLevel
      );
      console.log(`📚 Filtering courses for year level ${yearLevel}: ${filteredCourses.length} courses found`);
    }
    
    // Transform courses to include necessary fields
    const courses = filteredCourses.map((course: any) => ({
      id: course.id,
      courseName: course.name,
      professorName: course.professorName || "Non assigné",
      professorId: course.professorId,
      schedule: course.schedule,
      room: course.location || course.room,
      startTime: course.startTime,
      endTime: course.endTime,
      yearLevel: course.yearLevel,
      createdAt: course.createdAt
    }));
    
    return c.json({ courses });
  } catch (error) {
    console.error("Error fetching all courses:", error);
    return c.json({ error: "Failed to fetch courses", details: error.message }, 500);
  }
});

// Get courses filtered for a specific student (by yearLevel, schoolYear, group, and filiere)
app.get("/make-server-c5127dd1/courses/student/:studentId", async (c) => {
  try {
    const studentId = c.req.param("studentId");
    
    // Get student info first
    const allStudents = await kv.getByPrefix(`user:student:`);
    const student = allStudents.find((s: any) => s.user?.id === studentId);
    
    if (!student) {
      console.log(`❌ Student not found with ID: ${studentId}`);
      console.log(`Available students:`, allStudents.map((s: any) => ({ id: s.user?.id, email: s.email })));
      return c.json({ error: "Student not found" }, 404);
    }

    // Get student's yearLevel (stored as 'niveau' at root level), schoolYear, group, and filiere
    const yearLevel = student.niveau || student.user?.yearLevel;
    const anneeScolaire = student.anneeScolaire;
    const groupe = student.groupe;
    const filiere = student.filiere;
    
    console.log(`📝 Student data: yearLevel=${yearLevel}, anneeScolaire=${anneeScolaire}, groupe=${groupe}, filiere=${filiere}`);
    
    if (!yearLevel || !anneeScolaire || !groupe || !filiere) {
      console.log(`⚠️ Student ${studentId} missing filter fields: yearLevel=${yearLevel}, anneeScolaire=${anneeScolaire}, groupe=${groupe}, filiere=${filiere}`);
      return c.json({ 
        courses: [],
        warning: "Student profile incomplete. Please update yearLevel, schoolYear, group, and filiere."
      });
    }

    // Get ALL courses
    const allCourses = await kv.getByPrefix(`course:`);
    
    // Filter courses by EXACT match: yearLevel, schoolYear (anneeScolaire), group, and filiere
    const filteredCourses = allCourses.filter((course: any) => {
      const matchYearLevel = course.yearLevel === yearLevel;
      const matchSchoolYear = course.schoolYear === anneeScolaire;
      const matchGroup = course.group === groupe;
      const matchFiliere = course.filiere === filiere;
      
      return matchYearLevel && matchSchoolYear && matchGroup && matchFiliere;
    });
    
    console.log(`📚 Student ${studentId} (Année ${yearLevel}, Filière ${filiere}, ${anneeScolaire}, ${groupe}): ${filteredCourses.length} courses found`);
    
    // Transform courses to include necessary fields
    const courses = filteredCourses.map((course: any) => ({
      id: course.id,
      courseName: course.name,
      professorName: course.professorName || "Non assigné",
      professorId: course.professorId,
      schedule: course.schedule,
      room: course.location || course.room,
      startTime: course.startTime,
      endTime: course.endTime,
      yearLevel: course.yearLevel,
      schoolYear: course.schoolYear,
      group: course.group,
      filiere: course.filiere,
      createdAt: course.createdAt
    }));
    
    return c.json({ courses });
  } catch (error) {
    console.error("Error fetching student courses:", error);
    return c.json({ error: "Failed to fetch student courses", details: error.message }, 500);
  }
});

// Get all courses for a professor (NO FILTERING - prof voit tous ses cours)
app.get("/make-server-c5127dd1/courses/professor/:professorId", async (c) => {
  try {
    const professorId = c.req.param("professorId");
    const prefix = `course:${professorId}:`;
    const courses = await kv.getByPrefix(prefix);
    
    return c.json({ courses });
  } catch (error) {
    console.error("Error fetching courses:", error);
    return c.json({ error: "Failed to fetch courses", details: error.message }, 500);
  }
});

// Create a new course
app.post("/make-server-c5127dd1/course", async (c) => {
  try {
    const body = await c.req.json();
    const { professorId, name, schedule, location, startTime, endTime, room, yearLevel, schoolYear, group, filiere } = body;

    if (!professorId || !name || !schedule) {
      return c.json({ error: "Missing required fields: professorId, name, schedule" }, 400);
    }

    // Validation: yearLevel, schoolYear, group et filiere sont OBLIGATOIRES pour le filtrage
    if (!yearLevel || !schoolYear || !group || !filiere) {
      return c.json({ 
        error: "Missing required fields for filtering: yearLevel, schoolYear, group, filiere",
        details: "Ces champs sont obligatoires pour que les étudiants voient les bons cours"
      }, 400);
    }

    // Get professor info to add professorName to course
    const professorUsers = await kv.getByPrefix(`user:professor:`);
    const professor = professorUsers.find(u => u.id === professorId);
    const professorName = professor ? `${professor.firstName} ${professor.lastName}` : "Non assigné";

    // Generate course ID
    const courseId = `course_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const key = `course:${professorId}:${courseId}`;

    const courseData = {
      id: courseId,
      professorId,
      professorName,
      name,
      schedule,
      location: location || room || "",
      room: room || location || "",
      startTime: startTime || "",
      endTime: endTime || "",
      yearLevel, // Ex: "1", "2", "3", "4", "5"
      schoolYear, // Ex: "2024-2025"
      group, // Ex: "G1", "G2", "G3"
      filiere, // Ex: "Informatique", "Génie Civil", "Électronique"
      studentCount: 0, // Sera mis à jour automatiquement
      createdAt: new Date().toISOString()
    };

    await kv.set(key, courseData);

    console.log(`✅ Course created: ${name} - Année ${yearLevel} - ${filiere} - ${schoolYear} - ${group} for professor ${professorName} (${professorId})`);

    return c.json({ 
      success: true, 
      message: "Course created successfully",
      course: courseData
    }, 201);
  } catch (error) {
    console.error("Error creating course:", error);
    return c.json({ error: "Failed to create course", details: error.message }, 500);
  }
});

// Update a course
app.put("/make-server-c5127dd1/course/:professorId/:courseId", async (c) => {
  try {
    const professorId = c.req.param("professorId");
    const courseId = c.req.param("courseId");
    const body = await c.req.json();

    const key = `course:${professorId}:${courseId}`;
    const existingCourse = await kv.get(key);
    
    if (!existingCourse) {
      return c.json({ error: "Course not found" }, 404);
    }

    const updatedCourse = {
      ...existingCourse,
      ...body,
      id: courseId,
      professorId,
      updatedAt: new Date().toISOString()
    };

    await kv.set(key, updatedCourse);

    console.log(`✅ Course updated: ${courseId}`);

    return c.json({ 
      success: true, 
      message: "Course updated successfully",
      course: updatedCourse
    });
  } catch (error) {
    console.error("Error updating course:", error);
    return c.json({ error: "Failed to update course", details: error.message }, 500);
  }
});

// Delete a course
app.delete("/make-server-c5127dd1/course/:professorId/:courseId", async (c) => {
  try {
    const professorId = c.req.param("professorId");
    const courseId = c.req.param("courseId");
    
    const key = `course:${professorId}:${courseId}`;
    const course = await kv.get(key);
    
    if (!course) {
      return c.json({ error: "Course not found" }, 404);
    }

    // Delete course
    await kv.del(key);

    // Delete session if exists
    const sessionKey = `session:${professorId}:${courseId}`;
    await kv.del(sessionKey);

    console.log(`✅ Course deleted: ${courseId}`);

    return c.json({ 
      success: true, 
      message: "Course deleted successfully"
    });
  } catch (error) {
    console.error("Error deleting course:", error);
    return c.json({ error: "Failed to delete course", details: error.message }, 500);
  }
});

// --- Session Management Routes ---

// Start a session
app.post("/make-server-c5127dd1/session/start", async (c) => {
  try {
    const body = await c.req.json();
    const { professorId, courseId } = body;

    if (!professorId || !courseId) {
      return c.json({ error: "Missing required fields: professorId, courseId" }, 400);
    }

    const sessionKey = `session:${professorId}:${courseId}`;
    const sessionData = {
      courseId,
      professorId,
      startedAt: new Date().toISOString(),
      isActive: true
    };

    await kv.set(sessionKey, sessionData);

    console.log(`✅ Session started for course: ${courseId}`);

    return c.json({ 
      success: true, 
      message: "Session started successfully",
      session: sessionData
    }, 201);
  } catch (error) {
    console.error("Error starting session:", error);
    return c.json({ error: "Failed to start session", details: error.message }, 500);
  }
});

// End a session
app.post("/make-server-c5127dd1/session/end", async (c) => {
  try {
    const body = await c.req.json();
    const { professorId, courseId } = body;

    if (!professorId || !courseId) {
      return c.json({ error: "Missing required fields: professorId, courseId" }, 400);
    }

    const sessionKey = `session:${professorId}:${courseId}`;
    await kv.del(sessionKey);

    console.log(`✅ Session ended for course: ${courseId}`);

    return c.json({ 
      success: true, 
      message: "Session ended successfully"
    });
  } catch (error) {
    console.error("Error ending session:", error);
    return c.json({ error: "Failed to end session", details: error.message }, 500);
  }
});

// Get all active sessions for a professor
app.get("/make-server-c5127dd1/sessions/:professorId", async (c) => {
  try {
    const professorId = c.req.param("professorId");
    const prefix = `session:${professorId}:`;
    const sessions = await kv.getByPrefix(prefix);
    
    return c.json({ sessions });
  } catch (error) {
    console.error("Error fetching sessions:", error);
    return c.json({ error: "Failed to fetch sessions", details: error.message }, 500);
  }
});

// --- Phone Permission Management Routes ---

// Get all phone usage permission requests
app.get("/make-server-c5127dd1/phone-permissions", async (c) => {
  try {
    const permissions = await kv.getByPrefix("permission:");
    
    // Sort by request time (most recent first)
    const sortedPermissions = permissions.sort((a, b) => {
      const timeA = new Date(a.requestTime || a.createdAt || 0).getTime();
      const timeB = new Date(b.requestTime || b.createdAt || 0).getTime();
      return timeB - timeA;
    });
    
    return c.json({ permissions: sortedPermissions });
  } catch (error) {
    console.error("Error fetching phone permissions:", error);
    return c.json({ error: "Failed to fetch permissions", details: error.message }, 500);
  }
});

// Create a phone usage permission request
app.post("/make-server-c5127dd1/phone-permission", async (c) => {
  try {
    const body = await c.req.json();
    const { studentId, studentName, courseId, courseName, duration, reason } = body;

    if (!studentId || !studentName || !courseId || !duration) {
      return c.json({ error: "Missing required fields: studentId, studentName, courseId, duration" }, 400);
    }

    const permissionId = `permission_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const key = `permission:${permissionId}`;

    const permissionData = {
      id: permissionId,
      studentId,
      studentName,
      courseId,
      courseName: courseName || "",
      duration,
      reason: reason || "",
      status: "pending",
      requestTime: new Date().toISOString(),
      createdAt: new Date().toISOString()
    };

    await kv.set(key, permissionData);

    console.log(`✅ Phone permission request created: ${studentName} for ${duration} minutes`);

    return c.json({ 
      success: true, 
      message: "Permission request created successfully",
      permission: permissionData
    }, 201);
  } catch (error) {
    console.error("Error creating phone permission:", error);
    return c.json({ error: "Failed to create permission request", details: error.message }, 500);
  }
});

// Update phone permission status (approve/deny)
app.put("/make-server-c5127dd1/phone-permission/:permissionId", async (c) => {
  try {
    const permissionId = c.req.param("permissionId");
    const body = await c.req.json();
    const { status } = body;

    if (!status || (status !== "approved" && status !== "denied")) {
      return c.json({ error: "Invalid status. Must be 'approved' or 'denied'" }, 400);
    }

    const key = `permission:${permissionId}`;
    const existingPermission = await kv.get(key);
    
    if (!existingPermission) {
      return c.json({ error: "Permission request not found" }, 404);
    }

    const updatedPermission = {
      ...existingPermission,
      status,
      responseTime: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await kv.set(key, updatedPermission);

    console.log(`✅ Permission ${status}: ${permissionId}`);

    return c.json({ 
      success: true, 
      message: `Permission ${status} successfully`,
      permission: updatedPermission
    });
  } catch (error) {
    console.error("Error updating phone permission:", error);
    return c.json({ error: "Failed to update permission", details: error.message }, 500);
  }
});

// Get permissions for a specific student and course
app.get("/make-server-c5127dd1/phone-permission/:studentId/:courseId", async (c) => {
  try {
    const studentId = c.req.param("studentId");
    const courseId = c.req.param("courseId");
    
    const permissions = await kv.getByPrefix("permission:");
    
    // Filter for this student and course with approved status
    const activePermission = permissions.find(p => 
      p.studentId === studentId && 
      p.courseId === courseId && 
      p.status === "approved"
    );
    
    return c.json({ 
      hasPermission: !!activePermission,
      permission: activePermission || null
    });
  } catch (error) {
    console.error("Error checking phone permission:", error);
    return c.json({ error: "Failed to check permission", details: error.message }, 500);
  }
});

// --- Phone Usage Detection Routes ---

// Record phone usage detection
app.post("/make-server-c5127dd1/phone-usage-detection", async (c) => {
  try {
    const body = await c.req.json();
    const { 
      studentId, 
      studentName, 
      courseId, 
      courseName, 
      sessionId,
      professorId,
      duration 
    } = body;

    if (!studentId || !studentName || !courseId || !professorId) {
      return c.json({ error: "Missing required fields: studentId, studentName, courseId, professorId" }, 400);
    }

    // Check if student has permission
    const permissions = await kv.getByPrefix("permission:");
    const hasPermission = permissions.some(p => 
      p.studentId === studentId && 
      p.courseId === courseId && 
      p.status === "approved"
    );

    // If has permission, don't record or notify
    if (hasPermission) {
      return c.json({ 
        success: true, 
        hasPermission: true,
        message: "Student has permission, no detection recorded"
      });
    }

    const detectionId = `detection_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const key = `phoneusage:${detectionId}`;

    const detectionData = {
      id: detectionId,
      studentId,
      studentName,
      courseId,
      courseName: courseName || "",
      sessionId: sessionId || "",
      professorId,
      detectedAt: new Date().toISOString(),
      duration: duration || 0,
      hasPermission: false,
      notificationSent: false
    };

    await kv.set(key, detectionData);

    // Create notification for professor
    const notificationId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const notificationKey = `notification:${professorId}:${notificationId}`;

    const notificationData = {
      id: notificationId,
      userId: professorId,
      type: "phone_usage_detected",
      title: "📱 Utilisation du téléphone détectée",
      message: `${studentName} utilise son téléphone sans autorisation depuis ${Math.floor(duration / 60)}min ${duration % 60}s`,
      isRead: false,
      createdAt: new Date().toISOString(),
      metadata: {
        studentId,
        studentName,
        courseId,
        courseName,
        sessionId,
        detectionId,
        duration
      }
    };

    await kv.set(notificationKey, notificationData);

    // Update detection to mark notification as sent
    await kv.set(key, { ...detectionData, notificationSent: true });

    console.log(`✅ Phone usage detected: ${studentName} - Notification sent to professor`);

    return c.json({ 
      success: true, 
      message: "Phone usage detected and professor notified",
      detection: { ...detectionData, notificationSent: true }
    }, 201);
  } catch (error) {
    console.error("Error recording phone usage detection:", error);
    return c.json({ error: "Failed to record phone usage detection", details: error.message }, 500);
  }
});

// Get all phone usage detections for a session
app.get("/make-server-c5127dd1/phone-usage-detections/:sessionId", async (c) => {
  try {
    const sessionId = c.req.param("sessionId");
    const detections = await kv.getByPrefix("phoneusage:");
    
    const sessionDetections = detections.filter(d => d.sessionId === sessionId);
    
    // Sort by detection time (most recent first)
    const sortedDetections = sessionDetections.sort((a, b) => {
      return new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime();
    });
    
    return c.json({ detections: sortedDetections });
  } catch (error) {
    console.error("Error fetching phone usage detections:", error);
    return c.json({ error: "Failed to fetch phone usage detections", details: error.message }, 500);
  }
});

// Get phone usage detections for a specific student
app.get("/make-server-c5127dd1/phone-usage-detections/student/:studentId", async (c) => {
  try {
    const studentId = c.req.param("studentId");
    const detections = await kv.getByPrefix("phoneusage:");
    
    const studentDetections = detections.filter(d => d.studentId === studentId);
    
    // Sort by detection time (most recent first)
    const sortedDetections = studentDetections.sort((a, b) => {
      return new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime();
    });
    
    return c.json({ detections: sortedDetections });
  } catch (error) {
    console.error("Error fetching student phone usage detections:", error);
    return c.json({ error: "Failed to fetch student phone usage detections", details: error.message }, 500);
  }
});

// --- Session Management Routes ---

// Create a new session with professor's GPS location
app.post("/make-server-c5127dd1/session", async (c) => {
  try {
    const body = await c.req.json();
    console.log("🚀 Création session - Données reçues:", body);
    
    const { 
      courseId, 
      courseName, 
      professorId, 
      professorName,
      professorLatitude,
      professorLongitude,
      isLocationRequiredByProfessor, // Ajouter ce champ
      totalStudents
    } = body;

    if (!courseId || !courseName || !professorId || !professorName) {
      console.error("❌ Champs manquants:", { courseId, courseName, professorId, professorName });
      return c.json({ error: "Missing required fields: courseId, courseName, professorId, professorName" }, 400);
    }

    // Valider la présence des coordonnées GPS UNIQUEMENT si la géolocalisation est requise par le professeur
    if (isLocationRequiredByProfessor && (!professorLatitude || !professorLongitude)) {
      console.error("❌ GPS manquant alors que requis:", { professorLatitude, professorLongitude, isLocationRequiredByProfessor });
      return c.json({ error: "Professor GPS location is required to start a session when location is enabled" }, 400);
    }
    
    console.log("✅ Validation OK - Création de la session...");

    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const key = `session:${sessionId}`;

    const sessionData = {
      id: sessionId,
      courseId,
      courseName,
      professorId,
      professorName,
      startTime: new Date().toISOString(),
      isActive: true,
      presentCount: 0,
      totalStudents: totalStudents || 0,
      professorLatitude,
      professorLongitude,
      professorLocationTimestamp: new Date().toISOString(),
      isLocationRequiredByProfessor, // Stocker cette information
      createdAt: new Date().toISOString()
    };

    await kv.set(key, sessionData);

    console.log(`✅ Session created: ${courseName} by ${professorName} at GPS(${professorLatitude}, ${professorLongitude})`);

    return c.json({ 
      success: true, 
      message: "Session created successfully",
      session: sessionData
    }, 201);
  } catch (error) {
    console.error("Error creating session:", error);
    return c.json({ error: "Failed to create session", details: error.message }, 500);
  }
});

// Get ALL sessions (for debugging and admin)
app.get("/make-server-c5127dd1/sessions", async (c) => {
  try {
    const allSessions = await kv.getByPrefix("session:");
    
    // Sort by start time (most recent first)
    const sortedSessions = allSessions.sort((a, b) => {
      return new Date(b.startTime).getTime() - new Date(a.startTime).getTime();
    });
    
    return c.json({ 
      sessions: sortedSessions,
      total: sortedSessions.length,
      active: sortedSessions.filter(s => s.isActive).length
    });
  } catch (error) {
    console.error("Error fetching all sessions:", error);
    return c.json({ error: "Failed to fetch sessions", details: error.message }, 500);
  }
});

// Get all active sessions
app.get("/make-server-c5127dd1/sessions/active", async (c) => {
  try {
    const allSessions = await kv.getByPrefix("session:");
    // Filter active sessions AND ensure they have GPS coordinates
    const activeSessions = allSessions.filter(s => 
      s.isActive && 
      s.professorLatitude && 
      s.professorLongitude
    );
    
    console.log(`📊 Found ${activeSessions.length} active sessions out of ${allSessions.length} total`);
    
    return c.json({ sessions: activeSessions });
  } catch (error) {
    console.error("Error fetching active sessions:", error);
    return c.json({ error: "Failed to fetch active sessions", details: error.message }, 500);
  }
});

// Get sessions by professor
app.get("/make-server-c5127dd1/sessions/professor/:professorId", async (c) => {
  try {
    const professorId = c.req.param("professorId");
    const allSessions = await kv.getByPrefix("session:");
    
    const professorSessions = allSessions.filter(s => s.professorId === professorId);
    
    // Sort by start time (most recent first)
    const sortedSessions = professorSessions.sort((a, b) => {
      return new Date(b.startTime).getTime() - new Date(a.startTime).getTime();
    });
    
    return c.json({ sessions: sortedSessions });
  } catch (error) {
    console.error("Error fetching professor sessions:", error);
    return c.json({ error: "Failed to fetch professor sessions", details: error.message }, 500);
  }
});

// Get session by ID
app.get("/make-server-c5127dd1/session/:sessionId", async (c) => {
  try {
    const sessionId = c.req.param("sessionId");
    const key = `session:${sessionId}`;
    
    const session = await kv.get(key);
    
    if (!session) {
      return c.json({ error: "Session not found" }, 404);
    }
    
    return c.json({ session });
  } catch (error) {
    console.error("Error fetching session:", error);
    return c.json({ error: "Failed to fetch session", details: error.message }, 500);
  }
});

// Get active session for a course
app.get("/make-server-c5127dd1/session/course/:courseId/active", async (c) => {
  try {
    const courseId = c.req.param("courseId");
    console.log(`🔍 Recherche session active pour cours: ${courseId}`);
    
    const allSessions = await kv.getByPrefix("session:");
    console.log(`📊 Total sessions trouvées: ${allSessions.length}`);
    
    // Log sessions pour ce cours (actives ou non)
    const sessionsForCourse = allSessions.filter(s => s.courseId === courseId);
    console.log(`📋 Sessions pour ce cours: ${sessionsForCourse.length}`);
    
    if (sessionsForCourse.length > 0) {
      sessionsForCourse.forEach(s => {
        console.log(`  - Session ${s.id}: isActive=${s.isActive}, hasGPS=${!!(s.professorLatitude && s.professorLongitude)}`);
      });
    }
    
    // Find active session AND ensure it has GPS coordinates
    const activeSession = allSessions.find(s => 
      s.courseId === courseId && 
      s.isActive &&
      s.professorLatitude &&
      s.professorLongitude
    );
    
    if (!activeSession) {
      // NOTE: Ce n'est pas une erreur - comportement normal quand étudiant accède à un cours sans session active
      // Le frontend affiche déjà un message approprié à l'étudiant
      // Log diagnostic uniquement en mode debug
      if (sessionsForCourse.length === 0) {
        // Aucune session n'a jamais été créée - comportement normal
      } else {
        const inactiveSessions = sessionsForCourse.filter(s => !s.isActive);
        const sessionsWithoutGPS = sessionsForCourse.filter(s => s.isActive && !(s.professorLatitude && s.professorLongitude));
        
        if (inactiveSessions.length > 0) {
          // Session(s) terminée(s) - comportement normal
        }
        if (sessionsWithoutGPS.length > 0) {
          // Cas anormal : session active SANS GPS (professeur n'a pas autorisé la géolocalisation)
          console.log(`⚠️ [DEBUG] ${sessionsWithoutGPS.length} session(s) active(s) SANS GPS pour cours ${courseId}`);
        }
      }
      
      return c.json({ 
        hasActiveSession: false,
        session: null,
        diagnostic: {
          totalSessionsForCourse: sessionsForCourse.length,
          inactiveSessions: sessionsForCourse.filter(s => !s.isActive).length,
          activeSessionsWithoutGPS: sessionsForCourse.filter(s => s.isActive && !(s.professorLatitude && s.professorLongitude)).length
        }
      });
    }
    
    console.log(`✅ Session active trouvée: ${activeSession.id}`);
    
    return c.json({ 
      hasActiveSession: true,
      session: activeSession 
    });
  } catch (error) {
    console.error("❌ Error fetching active session for course:", error);
    return c.json({ error: "Failed to fetch active session", details: error.message }, 500);
  }
});

// Update session (end session or update present count)
app.put("/make-server-c5127dd1/session/:sessionId", async (c) => {
  try {
    const sessionId = c.req.param("sessionId");
    const body = await c.req.json();
    const { isActive, presentCount, endTime } = body;

    const key = `session:${sessionId}`;
    const existingSession = await kv.get(key);
    
    if (!existingSession) {
      return c.json({ error: "Session not found" }, 404);
    }

    const updatedSession = {
      ...existingSession,
      ...(typeof isActive !== 'undefined' && { isActive }),
      ...(typeof presentCount !== 'undefined' && { presentCount }),
      ...(endTime && { endTime }),
      updatedAt: new Date().toISOString()
    };

    await kv.set(key, updatedSession);

    console.log(`✅ Session updated: ${sessionId}`);

    return c.json({ 
      success: true, 
      message: "Session updated successfully",
      session: updatedSession
    });
  } catch (error) {
    console.error("Error updating session:", error);
    return c.json({ error: "Failed to update session", details: error.message }, 500);
  }
});

// Delete a session
app.delete("/make-server-c5127dd1/session/:sessionId", async (c) => {
  try {
    const sessionId = c.req.param("sessionId");
    const key = `session:${sessionId}`;
    
    const session = await kv.get(key);
    if (!session) {
      return c.json({ error: "Session not found" }, 404);
    }

    await kv.del(key);

    console.log(`✅ Session deleted: ${sessionId}`);

    return c.json({ 
      success: true, 
      message: "Session deleted successfully" 
    });
  } catch (error) {
    console.error("Error deleting session:", error);
    return c.json({ error: "Failed to delete session", details: error.message }, 500);
  }
});

// Clean invalid sessions (sessions without GPS coordinates)
app.post("/make-server-c5127dd1/sessions/cleanup", async (c) => {
  try {
    const allSessions = await kv.getByPrefix("session:");
    
    // Find sessions without GPS coordinates
    const invalidSessions = allSessions.filter(s => 
      !s.professorLatitude || !s.professorLongitude
    );
    
    // Delete invalid sessions
    let deletedCount = 0;
    for (const session of invalidSessions) {
      const key = `session:${session.id}`;
      await kv.del(key);
      deletedCount++;
      console.log(`🗑️ Deleted invalid session (no GPS): ${session.id} - ${session.courseName}`);
    }
    
    console.log(`✅ Cleanup complete: ${deletedCount} invalid sessions deleted`);

    return c.json({ 
      success: true, 
      message: `Cleanup complete: ${deletedCount} invalid sessions deleted`,
      deletedCount
    });
  } catch (error) {
    console.error("Error cleaning up sessions:", error);
    return c.json({ error: "Failed to cleanup sessions", details: error.message }, 500);
  }
});

// --- Notification Management Routes ---

// Create a notification
app.post("/make-server-c5127dd1/notification", async (c) => {
  try {
    const body = await c.req.json();
    const { userId, type, title, message, metadata } = body;

    if (!userId || !type || !title || !message) {
      return c.json({ error: "Missing required fields: userId, type, title, message" }, 400);
    }

    const notificationId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const key = `notification:${userId}:${notificationId}`;

    const notificationData = {
      id: notificationId,
      userId,
      type,
      title,
      message,
      isRead: false,
      createdAt: new Date().toISOString(),
      metadata: metadata || {}
    };

    await kv.set(key, notificationData);

    console.log(`✅ Notification created for user: ${userId}`);

    return c.json({ 
      success: true, 
      message: "Notification created successfully",
      notification: notificationData
    }, 201);
  } catch (error) {
    console.error("Error creating notification:", error);
    return c.json({ error: "Failed to create notification", details: error.message }, 500);
  }
});

// Get all notifications for a user
app.get("/make-server-c5127dd1/notifications/:userId", async (c) => {
  try {
    const userId = c.req.param("userId");
    const prefix = `notification:${userId}:`;
    const notifications = await kv.getByPrefix(prefix);
    
    // Sort by createdAt (most recent first)
    const sortedNotifications = notifications.sort((a, b) => {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return c.json({ notifications: sortedNotifications });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return c.json({ error: "Failed to fetch notifications", details: error.message }, 500);
  }
});

// Mark notification as read
app.put("/make-server-c5127dd1/notification/:userId/:notificationId/read", async (c) => {
  try {
    const userId = c.req.param("userId");
    const notificationId = c.req.param("notificationId");
    
    const key = `notification:${userId}:${notificationId}`;
    const notification = await kv.get(key);
    
    if (!notification) {
      return c.json({ error: "Notification not found" }, 404);
    }

    const updatedNotification = {
      ...notification,
      isRead: true
    };

    await kv.set(key, updatedNotification);

    console.log(`✅ Notification marked as read: ${notificationId}`);

    return c.json({ 
      success: true, 
      message: "Notification marked as read",
      notification: updatedNotification
    });
  } catch (error) {
    console.error("Error marking notification as read:", error);
    return c.json({ error: "Failed to mark notification as read", details: error.message }, 500);
  }
});

// Mark all notifications as read for a user
app.put("/make-server-c5127dd1/notifications/:userId/read-all", async (c) => {
  try {
    const userId = c.req.param("userId");
    const prefix = `notification:${userId}:`;
    const notifications = await kv.getByPrefix(prefix);

    // Update all notifications to read
    const updates = notifications.map(async (notification) => {
      const key = `notification:${userId}:${notification.id}`;
      await kv.set(key, { ...notification, isRead: true });
    });

    await Promise.all(updates);

    console.log(`✅ All notifications marked as read for user: ${userId}`);

    return c.json({ 
      success: true, 
      message: "All notifications marked as read"
    });
  } catch (error) {
    console.error("Error marking all notifications as read:", error);
    return c.json({ error: "Failed to mark all notifications as read", details: error.message }, 500);
  }
});

// Delete a notification
app.delete("/make-server-c5127dd1/notification/:userId/:notificationId", async (c) => {
  try {
    const userId = c.req.param("userId");
    const notificationId = c.req.param("notificationId");
    
    const key = `notification:${userId}:${notificationId}`;
    const notification = await kv.get(key);
    
    if (!notification) {
      return c.json({ error: "Notification not found" }, 404);
    }

    await kv.del(key);

    console.log(`✅ Notification deleted: ${notificationId}`);

    return c.json({ 
      success: true, 
      message: "Notification deleted successfully"
    });
  } catch (error) {
    console.error("Error deleting notification:", error);
    return c.json({ error: "Failed to delete notification", details: error.message }, 500);
  }
});

// --- Class Monitoring Routes ---

// Get active session for a course
app.get("/make-server-c5127dd1/session/active/:courseId", async (c) => {
  try {
    const courseId = c.req.param("courseId");
    const allSessions = await kv.getByPrefix("session:");
    
    // Find active session for this course
    const activeSession = allSessions.find(
      (s) => s.courseId === courseId && s.isActive
    );
    
    if (!activeSession) {
      return c.json({ session: null, studentCount: 0 });
    }
    
    // Count students present in this session
    const attendancePrefix = `attendance:${activeSession.id}:`;
    const attendances = await kv.getByPrefix(attendancePrefix);
    
    return c.json({
      session: activeSession,
      studentCount: attendances.length,
    });
  } catch (error) {
    console.error("Error fetching active session:", error);
    return c.json({
      error: "Failed to fetch active session",
      details: error.message,
    }, 500);
  }
});

// Get students in a session (present AND absent)
app.get("/make-server-c5127dd1/session/students/:sessionId", async (c) => {
  try {
    const sessionId = c.req.param("sessionId");
    
    // Get session details to find courseId
    const sessionKey = `session:${sessionId}`;
    const session = await kv.get(sessionKey);
    
    if (!session) {
      return c.json({ error: "Session not found" }, 404);
    }
    
    // Get course details to find enrolled students
    const courseKey = `course:${session.professorId}:${session.courseId}`;
    const course = await kv.get(courseKey);
    
    if (!course) {
      return c.json({ error: "Course not found" }, 404);
    }
    
    // Get all students enrolled in this course based on filters
    const allStudents = await kv.getByPrefix("user:student:");
    
    // Filter students by course criteria (yearLevel, schoolYear, group, filiere)
    const enrolledStudents = allStudents.filter((student) => {
      return (
        student.yearLevel === course.yearLevel &&
        student.schoolYear === course.schoolYear &&
        student.group === course.group &&
        student.filiere === course.filiere
      );
    });
    
    // Get all attendance records for this session
    const attendancePrefix = `attendance:${sessionId}:`;
    const attendances = await kv.getByPrefix(attendancePrefix);
    
    // Create a set of present student IDs
    const presentStudentIds = new Set(
      attendances.map((att) => att.studentId)
    );
    
    // Build present students list
    const presentStudents = await Promise.all(
      attendances.map(async (attendance) => {
        const student = enrolledStudents.find(
          (s) => s.id === attendance.studentId
        );
        
        // Check phone usage
        const phoneUsageKey = `phone_usage:${sessionId}:${attendance.studentId}`;
        const phoneUsage = await kv.get(phoneUsageKey);
        
        return {
          id: attendance.studentId,
          name: student
            ? `${student.firstName} ${student.lastName}`
            : "Étudiant inconnu",
          email: student?.email || attendance.studentEmail,
          avatar: student?.avatar,
          isPresent: true,
          usingPhone: phoneUsage?.detected || false,
          phoneAllowed: phoneUsage?.allowed || false,
          lastActivity: phoneUsage?.lastActivity,
        };
      })
    );
    
    // Build absent students list
    const absentStudents = enrolledStudents
      .filter((student) => !presentStudentIds.has(student.id))
      .map((student) => ({
        id: student.id,
        name: `${student.firstName} ${student.lastName}`,
        email: student.email,
        avatar: student.avatar,
        isPresent: false,
        usingPhone: false,
        phoneAllowed: false,
        lastActivity: null,
      }));
    
    return c.json({
      present: presentStudents,
      absent: absentStudents,
      total: enrolledStudents.length,
    });
  } catch (error) {
    console.error("Error fetching session students:", error);
    return c.json({
      error: "Failed to fetch session students",
      details: error.message,
    }, 500);
  }
});

// Allow phone usage for a student
app.post("/make-server-c5127dd1/session/allow-phone", async (c) => {
  try {
    const body = await c.req.json();
    const { sessionId, studentId } = body;
    
    if (!sessionId || !studentId) {
      return c.json({ error: "Missing sessionId or studentId" }, 400);
    }
    
    // Update phone usage permission
    const phoneUsageKey = `phone_usage:${sessionId}:${studentId}`;
    const existingUsage = await kv.get(phoneUsageKey);
    
    await kv.set(phoneUsageKey, {
      ...existingUsage,
      allowed: true,
      allowedAt: new Date().toISOString(),
    });
    
    return c.json({ success: true });
  } catch (error) {
    console.error("Error allowing phone usage:", error);
    return c.json({
      error: "Failed to allow phone usage",
      details: error.message,
    }, 500);
  }
});

// End session by ID (PUT version for new SessionManager)
app.put("/make-server-c5127dd1/session/end/:sessionId", async (c) => {
  try {
    const sessionId = c.req.param("sessionId");
    const sessionKey = `session:${sessionId}`;
    
    const session = await kv.get(sessionKey);
    
    if (!session) {
      return c.json({ error: "Session not found" }, 404);
    }
    
    // Mark session as ended
    const endedSession = {
      ...session,
      isActive: false,
      endTime: new Date().toISOString(),
    };
    
    await kv.set(sessionKey, endedSession);
    
    console.log(`✅ Session ${sessionId} ended successfully`);
    
    return c.json({ 
      success: true,
      session: endedSession,
      message: "Session terminée avec succès"
    });
  } catch (error) {
    console.error("Error ending session:", error);
    return c.json({
      error: "Failed to end session",
      details: error.message,
    }, 500);
  }
});

// Get all active sessions with statistics (Global Monitoring)
app.get("/make-server-c5127dd1/sessions/active/all", async (c) => {
  try {
    // Get all sessions
    const allSessions = await kv.getByPrefix("session:");
    
    // Filter active sessions only
    const activeSessions = allSessions.filter((s) => s.isActive);
    
    // Get details for each active session
    const sessionsWithStats = await Promise.all(
      activeSessions.map(async (session) => {
        // Get course details
        const courseKey = `course:${session.professorId}:${session.courseId}`;
        const course = await kv.get(courseKey);
        
        // Get professor details
        const professorKey = `user:professor:${session.professorEmail}`;
        const professor = await kv.get(professorKey);
        
        // Get attendances for this session
        const attendancePrefix = `attendance:${session.id}:`;
        const attendances = await kv.getByPrefix(attendancePrefix);
        
        // Count phone usage
        let phoneUsageCount = 0;
        let phoneAllowedCount = 0;
        
        for (const attendance of attendances) {
          const phoneUsageKey = `phone_usage:${session.id}:${attendance.studentId}`;
          const phoneUsage = await kv.get(phoneUsageKey);
          
          if (phoneUsage?.detected) {
            if (phoneUsage.allowed) {
              phoneAllowedCount++;
            } else {
              phoneUsageCount++;
            }
          }
        }
        
        return {
          sessionId: session.id,
          courseId: session.courseId,
          courseName: course?.name || "Cours inconnu",
          professorId: session.professorId,
          professorName: professor
            ? `${professor.firstName} ${professor.lastName}`
            : "Professeur inconnu",
          startTime: session.startTime,
          stats: {
            totalPresent: attendances.length,
            usingPhone: phoneUsageCount,
            phoneAllowed: phoneAllowedCount,
          },
        };
      })
    );
    
    // Sort by start time (most recent first)
    sessionsWithStats.sort(
      (a, b) =>
        new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
    );
    
    return c.json({ sessions: sessionsWithStats });
  } catch (error) {
    console.error("Error fetching all active sessions:", error);
    return c.json({
      error: "Failed to fetch active sessions",
      details: error.message,
    }, 500);
  }
});

// ============================================================================
// NOUVEAU SYSTÈME : Double Géolocalisation (Professeur + Étudiant)
// ============================================================================

/**
 * Fonction utilitaire : Calcul de distance entre 2 points GPS (Formule de Haversine)
 */
function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // Rayon de la Terre en mètres
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance en mètres
}

// POST /make-server-c5127dd1/validate-proximity
// Valide la proximité entre professeur et étudiant
app.post("/make-server-c5127dd1/validate-proximity", async (c) => {
  try {
    const { sessionId, studentLocation } = await c.req.json();

    if (!sessionId || !studentLocation) {
      return c.json({ error: "Missing sessionId or studentLocation" }, 400);
    }

    // Récupérer la session
    const session = await kv.get(`session:${sessionId}`);

    if (!session) {
      return c.json({ error: "Session not found" }, 404);
    }

    if (!session.isActive) {
      return c.json({ error: "Session is not active" }, 400);
    }

    // Vérifier que la position du professeur existe
    if (
      session.professorLatitude === undefined ||
      session.professorLongitude === undefined
    ) {
      return c.json(
        { error: "Professor location not available for this session" },
        400
      );
    }

    // Calculer la distance
    const distance = calculateDistance(
      session.professorLatitude,
      session.professorLongitude,
      studentLocation.latitude,
      studentLocation.longitude
    );

    const proximityValidated = distance <= 50;

    return c.json({
      valid: proximityValidated,
      distance: Math.round(distance),
      message: proximityValidated
        ? `Proximité validée (${Math.round(distance)}m)`
        : `Vous êtes trop loin de la classe (${Math.round(distance)}m). Maximum : 50m`,
    });
  } catch (error) {
    console.error("Error validating proximity:", error);
    return c.json(
      { error: "Internal server error", details: error.message },
      500
    );
  }
});

// POST /make-server-c5127dd1/attendance-with-proximity
// Marque la présence avec validation complète (proximité + reconnaissance faciale)
app.post("/make-server-c5127dd1/attendance-with-proximity", async (c) => {
  try {
    const {
      studentId,
      sessionId,
      studentLocation,
      distance,
      livenessDetected,
      blinksCount,
      faceMatchConfidence,
    } = await c.req.json();

    // Validation des données
    if (!studentId || !sessionId || !studentLocation) {
      return c.json({ error: "Missing required fields" }, 400);
    }

    // Récupérer la session
    const session = await kv.get(`session:${sessionId}`);

    if (!session) {
      return c.json({ error: "Session not found" }, 404);
    }

    if (!session.isActive) {
      return c.json({ error: "Session is not active" }, 400);
    }

    // Récupérer l'étudiant
    const studentPrefix = `user:student:`;
    const students = await kv.getByPrefix(studentPrefix);
    const student = students.find((s: any) => s.id === studentId);

    if (!student) {
      return c.json({ error: "Student not found" }, 404);
    }

    // Vérifier la proximité (distance doit être ≤ 50m)
    if (distance > 50) {
      // Créer un log d'échec
      const attemptId = `attempt_${Date.now()}_${Math.random()
        .toString(36)
        .substr(2, 9)}`;

      const failedAttempt = {
        id: attemptId,
        studentId,
        studentName: `${student.firstName} ${student.lastName}`,
        sessionId,
        courseName: session.courseName,
        timestamp: new Date().toISOString(),
        studentLocation,
        professorLocation: {
          latitude: session.professorLatitude,
          longitude: session.professorLongitude,
          accuracy: 10,
        },
        distance,
        proximityValidated: false,
        livenessDetected: false,
        blinksCount: 0,
        faceMatched: false,
        faceMatchConfidence: 0,
        status: "failed",
        failureReason: `Distance trop importante: ${distance}m (max: 50m)`,
        device: c.req.header("user-agent") || "Unknown",
        browser: c.req.header("user-agent") || "Unknown",
        ip: c.req.header("x-forwarded-for") || "Unknown",
      };

      await kv.set(`attempt-log:${attemptId}`, failedAttempt);

      return c.json(
        {
          error: "Too far from class",
          distance,
          message: `Vous êtes trop loin de la classe (${distance}m). Maximum : 50m`,
        },
        400
      );
    }

    // Créer l'enregistrement de présence
    const attendanceId = `attendance_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 9)}`;

    const attendance = {
      id: attendanceId,
      studentId,
      studentName: `${student.firstName} ${student.lastName}`,
      courseId: session.courseId,
      courseName: session.courseName,
      sessionId,
      timestamp: new Date().toISOString(),
      status: "present",
      location: studentLocation,
      distance,
      livenessDetected: livenessDetected || false,
      blinksCount: blinksCount || 0,
      faceMatchConfidence: faceMatchConfidence || 0,
    };

    // Enregistrer la présence
    await kv.set(`attendance:${sessionId}:${studentId}`, attendance);

    // Mettre à jour le compteur de présents dans la session
    const attendancePrefix = `attendance:${sessionId}:`;
    const allAttendances = await kv.getByPrefix(attendancePrefix);
    session.presentCount = allAttendances.length;
    await kv.set(`session:${sessionId}`, session);

    // Créer le log de succès
    const attemptId = `attempt_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 9)}`;

    const successAttempt = {
      id: attemptId,
      studentId,
      studentName: `${student.firstName} ${student.lastName}`,
      sessionId,
      courseName: session.courseName,
      timestamp: new Date().toISOString(),
      studentLocation,
      professorLocation: {
        latitude: session.professorLatitude,
        longitude: session.professorLongitude,
        accuracy: 10,
      },
      distance,
      proximityValidated: true,
      livenessDetected: livenessDetected || false,
      blinksCount: blinksCount || 0,
      faceMatched: faceMatchConfidence > 80,
      faceMatchConfidence: faceMatchConfidence || 0,
      status: "success",
      device: c.req.header("user-agent") || "Unknown",
      browser: c.req.header("user-agent") || "Unknown",
      ip: c.req.header("x-forwarded-for") || "Unknown",
    };

    await kv.set(`attempt-log:${attemptId}`, successAttempt);

    // Créer une notification pour le professeur
    const notifId = `notification_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 9)}`;

    const notification = {
      id: notifId,
      userId: session.professorId,
      type: "attendance_recorded",
      title: "Nouvelle présence",
      message: `${student.firstName} ${student.lastName} a marqué sa présence (${distance}m)`,
      isRead: false,
      createdAt: new Date().toISOString(),
      metadata: {
        attendanceId,
        sessionId,
        courseId: session.courseId,
        courseName: session.courseName,
        studentId,
        distance,
      },
    };

    await kv.set(`notification:${session.professorId}:${notifId}`, notification);

    return c.json({
      success: true,
      attendance,
      attemptLog: successAttempt,
    });
  } catch (error) {
    console.error("Error marking attendance:", error);
    return c.json(
      { error: "Internal server error", details: error.message },
      500
    );
  }
});

// GET /make-server-c5127dd1/active-sessions-for-student
// Récupère les sessions actives filtrées pour un étudiant
app.get("/make-server-c5127dd1/active-sessions-for-student", async (c) => {
  try {
    const yearLevel = c.req.query("yearLevel");
    const group = c.req.query("group");
    const schoolYear = c.req.query("schoolYear");
    const filiere = c.req.query("filiere");

    if (!yearLevel || !group || !schoolYear || !filiere) {
      return c.json(
        {
          error:
            "Missing filter parameters (yearLevel, group, schoolYear, filiere)",
        },
        400
      );
    }

    // Récupérer toutes les sessions actives
    const sessionPrefix = "session:";
    const allSessions = await kv.getByPrefix(sessionPrefix);

    // Filtrer les sessions actives qui correspondent aux critères de l'étudiant
    const filteredSessions = allSessions.filter(
      (session: any) =>
        session.isActive === true &&
        session.yearLevel === yearLevel &&
        session.group === group &&
        session.schoolYear === schoolYear &&
        session.filiere === filiere
    );

    return c.json({ sessions: filteredSessions });
  } catch (error) {
    console.error("Error fetching active sessions for student:", error);
    return c.json(
      { error: "Internal server error", details: error.message },
      500
    );
  }
});

// GET /make-server-c5127dd1/attempt-logs/:sessionId
// Récupère les logs de tentatives de présence pour une session
app.get("/make-server-c5127dd1/attempt-logs/:sessionId", async (c) => {
  try {
    const sessionId = c.req.param("sessionId");

    const attemptPrefix = "attempt-log:";
    const allAttempts = await kv.getByPrefix(attemptPrefix);

    // Filtrer par sessionId
    const sessionAttempts = allAttempts.filter(
      (attempt: any) => attempt.sessionId === sessionId
    );

    // Trier par timestamp (plus récent en premier)
    sessionAttempts.sort(
      (a: any, b: any) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    return c.json({ attempts: sessionAttempts });
  } catch (error) {
    console.error("Error fetching attempt logs:", error);
    return c.json(
      { error: "Internal server error", details: error.message },
      500
    );
  }
});

Deno.serve(app.fetch);
