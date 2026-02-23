import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";

type StoredUser = {
  email: string;
  password: string;
  pin?: string;
  // Champs spécifiques étudiants
  niveau?: string;
  anneeScolaire?: string;
  filiere?: string;
  telephoneEtudiant?: string;
  telephoneConseiller?: string;
  groupe?: string;
  // Champs spécifiques professeurs
  telephoneProfesseur?: string;
  matieres?: string[];
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: "student" | "professor" | string;
    avatar: string;
    yearLevel?: string;
  };
};

type DemoUser = {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: "student" | "professor";
  avatar: string;
  pin?: string;
  yearLevel?: string;
  anneeScolaire?: string;
  filiere?: string;
  groupe?: string;
  telephoneEtudiant?: string;
  telephoneConseiller?: string;
};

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
    const userData: StoredUser = {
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
    
    // 1️⃣ Supprimer de la KV Store
    const key = `user:${role}:${email.toLowerCase()}`;
    const user = await kv.get(key);
    
    if (!user) {
      return c.json({ error: "User not found" }, 404);
    }

    await kv.del(key);
    console.log(`✅ User deleted from KV Store: ${email}`);

    // 2️⃣ Supprimer de la table SQL Supabase si elle existe
    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL") || "https://wowrkxewnegoyvofpdkv.supabase.co";
      const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
      
      if (supabaseServiceKey) {
        const response = await fetch(
          `${supabaseUrl}/rest/v1/users?email=eq.${encodeURIComponent(email)}`,
          {
            method: "DELETE",
            headers: {
              "apikey": supabaseServiceKey,
              "Authorization": `Bearer ${supabaseServiceKey}`,
              "Content-Type": "application/json"
            }
          }
        );

        if (!response.ok) {
          console.warn(`⚠️ Failed to delete from SQL table: ${await response.text()}`);
        } else {
          console.log(`✅ User deleted from SQL table: ${email}`);
        }
      }
    } catch (sqlError) {
      console.warn("⚠️ SQL deletion not available (table may not exist):", sqlError);
    }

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
      createdAt: course.createdAt,
      startMode: course.startMode || "automatic",
      recursiveDays: course.recursiveDays || ["lundi"]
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
      createdAt: course.createdAt,
      startMode: course.startMode || "automatic",
      recursiveDays: course.recursiveDays || ["lundi"]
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
    const { professorId, name, schedule, location, startTime, endTime, room, yearLevel, schoolYear, group, filiere, recursiveDays } = body;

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

    // Validation: les jours récurrents sont requis (le cours démarre automatiquement)
    if (!recursiveDays || recursiveDays.length === 0) {
      return c.json({ 
        error: "Aucun jour récurrent fourni",
        details: "Veuillez sélectionner au moins un jour pour que le cours démarre automatiquement"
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
      yearLevel,
      schoolYear,
      group,
      filiere,
      studentCount: 0,
      createdAt: new Date().toISOString(),
      // Les cours démarrent automatiquement selon recursiveDays
      startMode: "automatic",
      recursiveDays: recursiveDays || ["lundi"],
    };

    await kv.set(key, courseData);

    const modeInfo = courseData.startMode === "automatic" 
      ? ` (${courseData.recursiveDays.join(", ")} ${startTime})`
      : "";
    console.log(`✅ Cours créé: ${name} - Mode: ${courseData.startMode}${modeInfo}`);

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
      totalStudents
    } = body;

    if (!courseId || !courseName || !professorId || !professorName) {
      console.error("❌ Champs manquants:", { courseId, courseName, professorId, professorName });
      return c.json({ error: "Missing required fields: courseId, courseName, professorId, professorName" }, 400);
    }

    if (!professorLatitude || !professorLongitude) {
      console.error("❌ GPS manquant:", { professorLatitude, professorLongitude });
      return c.json({ error: "Professor GPS location is required to start a session" }, 400);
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

// Soft-delete a notification (mark as deleted so history is preserved)
app.delete("/make-server-c5127dd1/notification/:userId/:notificationId", async (c) => {
  try {
    const userId = c.req.param("userId");
    const notificationId = c.req.param("notificationId");
    const key = `notification:${userId}:${notificationId}`;

    const notification = await kv.get(key);

    if (!notification) {
      return c.json({ error: "Notification not found" }, 404);
    }

    // Mark as deleted instead of permanently removing
    notification.isDeleted = true;
    notification.deletedAt = new Date().toISOString();

    await kv.set(key, notification);

    console.log(`🗑️ Notification soft-deleted: ${notificationId}`);

    return c.json({ 
      success: true, 
      message: "Notification soft-deleted successfully"
    });
  } catch (error) {
    console.error("Error soft-deleting notification:", error);
    return c.json({ error: "Failed to delete notification", details: error.message }, 500);
  }
});

// --- Attendance Management Routes ---

// Get attendance records for a student (FILTERED by yearLevel, schoolYear, group, and filiere)
app.get("/make-server-c5127dd1/attendance/:studentId", async (c) => {
  try {
    const studentId = c.req.param("studentId");
    
    // Get student info first
    const allStudents = await kv.getByPrefix(`user:student:`);
    const student = allStudents.find((s: any) => s.user?.id === studentId);
    
    if (!student) {
      console.log(`❌ Student not found with ID: ${studentId}`);
      return c.json({ error: "Student not found" }, 404);
    }

    // Get student's yearLevel, schoolYear, group, and filiere
    const yearLevel = student.niveau || student.user?.yearLevel;
    const anneeScolaire = student.anneeScolaire;
    const groupe = student.groupe;
    const filiere = student.filiere;
    
    console.log(`📚 Fetching attendance for student ${studentId}: yearLevel=${yearLevel}, anneeScolaire=${anneeScolaire}, groupe=${groupe}, filiere=${filiere}`);
    
    // Get all courses to filter by student's criteria
    const allCourses = await kv.getByPrefix(`course:`);
    const filteredCourses = allCourses.filter((course: any) => {
      return course.yearLevel === yearLevel && 
             course.schoolYear === anneeScolaire && 
             course.group === groupe && 
             course.filiere === filiere;
    });
    
    const validCourseIds = new Set(filteredCourses.map((c: any) => c.id));
    console.log(`✅ Found ${validCourseIds.size} valid courses for this student`);
    
    // Get all attendance records for this student
    const prefix = `attendance:${studentId}:`;
    const allAttendanceRecords = await kv.getByPrefix(prefix);
    
    // Filter attendance records to only include courses that match student's criteria
    const filteredAttendanceRecords = allAttendanceRecords.filter((record: any) => 
      validCourseIds.has(record.courseId)
    );
    
    console.log(`✅ Returning ${filteredAttendanceRecords.length} attendance records (filtered from ${allAttendanceRecords.length} total)`);
    
    return c.json({ attendanceRecords: filteredAttendanceRecords });
  } catch (error) {
    console.error("Error fetching attendance records:", error);
    return c.json({ error: "Failed to fetch attendance records", details: error.message }, 500);
  }
});

// Create attendance record
app.post("/make-server-c5127dd1/attendance", async (c) => {
  try {
    const body = await c.req.json();
    const { 
      studentId, 
      courseId, 
      courseName, 
      professorName, 
      status, 
      date, 
      time,
      location,
      distance,
      sessionId // Nouveau champ pour lier la présence à une session
    } = body;

    if (!studentId || !courseId || !courseName || !status) {
      return c.json({ error: "Missing required fields: studentId, courseId, courseName, status" }, 400);
    }

    // 🔍 ÉTAPE 1: Vérifier qu'une session active existe pour ce cours
    const allSessions = await kv.getByPrefix("session:");
    const activeSession = allSessions.find(s => 
      s.courseId === courseId && 
      s.isActive &&
      s.professorLatitude &&
      s.professorLongitude
    );

    if (!activeSession) {
      return c.json({ 
        error: "Aucune session active pour ce cours. Le professeur doit démarrer une session avant que vous puissiez marquer votre présence.",
        code: "NO_ACTIVE_SESSION"
      }, 400);
    }

    // Utiliser le sessionId de la session active si non fourni
    const finalSessionId = sessionId || activeSession.id;

    // 🔍 ÉTAPE 2: Vérifier si l'étudiant a déjà marqué sa présence pour cette session
    const allAttendance = await kv.getByPrefix(`attendance:${studentId}:`);
    const existingAttendance = allAttendance.find((att: any) => {
      // Vérifier que c'est pour le même cours et le même statut
      if (att.courseId !== courseId || att.status !== "present") {
        return false;
      }
      // Si la présence a un sessionId, vérifier qu'il correspond
      // Si elle n'a pas de sessionId (ancienne présence), on considère qu'elle est différente
      if (att.sessionId) {
        return att.sessionId === finalSessionId;
      }
      // Pour les anciennes présences sans sessionId, on vérifie la date
      // Si c'est le même jour, on considère que c'est un doublon
      const attendanceDate = new Date(att.date || att.createdAt);
      const today = new Date();
      const isSameDay = attendanceDate.toDateString() === today.toDateString();
      return isSameDay;
    });

    if (existingAttendance) {
      return c.json({ 
        error: "Vous avez déjà marqué votre présence pour cette séance. Vous ne pouvez marquer votre présence qu'une seule fois par session.",
        code: "ALREADY_MARKED",
        existingAttendance: {
          id: existingAttendance.id,
          date: existingAttendance.date,
          time: existingAttendance.time
        }
      }, 409); // 409 Conflict
    }

    const attendanceId = `attendance_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const key = `attendance:${studentId}:${attendanceId}`;

    const attendanceData = {
      id: attendanceId,
      studentId,
      courseId,
      courseName,
      sessionId: finalSessionId, // Lier la présence à la session
      professorName: professorName || "",
      status, // "present", "late", "absent"
      date: date || new Date().toISOString(),
      time: time || new Date().toLocaleTimeString("fr-FR"),
      location: location || "",
      distance: distance || null,
      createdAt: new Date().toISOString()
    };

    await kv.set(key, attendanceData);

    console.log(`✅ Attendance record created: ${studentId} - ${courseName} - ${status} - Session: ${finalSessionId}`);

    return c.json({ 
      success: true, 
      message: "Attendance record created successfully",
      attendance: attendanceData
    }, 201);
  } catch (error) {
    console.error("Error creating attendance record:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return c.json({ error: "Failed to create attendance record", details: errorMessage }, 500);
  }
});

// Get attendance records for a specific course
app.get("/make-server-c5127dd1/attendance/course/:courseId", async (c) => {
  try {
    const courseId = c.req.param("courseId");
    const allAttendance = await kv.getByPrefix("attendance:");
    
    const courseAttendance = allAttendance.filter((record: any) => record.courseId === courseId);
    
    // Sort by date (most recent first)
    const sortedAttendance = courseAttendance.sort((a, b) => {
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
    
    return c.json({ attendanceRecords: sortedAttendance });
  } catch (error) {
    console.error("Error fetching course attendance:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return c.json({ error: "Failed to fetch course attendance", details: errorMessage }, 500);
  }
});

// Soft-delete all notifications for a user (mark as deleted)
app.delete("/make-server-c5127dd1/notifications/:userId", async (c) => {
  try {
    const userId = c.req.param("userId");
    const prefix = `notification:${userId}:`;
    const notifications = await kv.getByPrefix(prefix);

    // Soft-delete all notifications by setting isDeleted = true
    const updates = notifications.map(async (notification) => {
      const key = `notification:${userId}:${notification.id}`;
      const n = { ...notification, isDeleted: true, deletedAt: new Date().toISOString() };
      await kv.set(key, n);
    });

    await Promise.all(updates);

    console.log(`🗑️ All notifications soft-deleted for user: ${userId}`);

    return c.json({ 
      success: true, 
      message: "All notifications soft-deleted"
    });
  } catch (error) {
    console.error("Error soft-deleting all notifications:", error);
    return c.json({ error: "Failed to delete all notifications", details: error.message }, 500);
  }
});

// --- Attendance Records Management Routes ---
// NOTE: La route POST /attendance est définie plus haut dans le fichier avec les vérifications de session active et de doublons

// Get all attendance records for a student
app.get("/make-server-c5127dd1/attendance/:studentId", async (c) => {
  try {
    const studentId = c.req.param("studentId");
    const prefix = `attendance:${studentId}:`;
    const attendanceRecords = await kv.getByPrefix(prefix);
    
    // Sort by date (most recent first)
    const sortedRecords = attendanceRecords.sort((a, b) => {
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });

    return c.json({ attendanceRecords: sortedRecords });
  } catch (error) {
    console.error("Error fetching attendance records:", error);
    return c.json({ error: "Failed to fetch attendance records", details: error.message }, 500);
  }
});

// Get attendance records for a student by course
app.get("/make-server-c5127dd1/attendance/:studentId/:courseId", async (c) => {
  try {
    const studentId = c.req.param("studentId");
    const courseId = c.req.param("courseId");
    const prefix = `attendance:${studentId}:`;
    const allRecords = await kv.getByPrefix(prefix);
    
    // Filter by courseId
    const filteredRecords = allRecords.filter(record => record.courseId === courseId);
    
    // Sort by date (most recent first)
    const sortedRecords = filteredRecords.sort((a, b) => {
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });

    return c.json({ attendanceRecords: sortedRecords });
  } catch (error) {
    console.error("Error fetching attendance records by course:", error);
    return c.json({ error: "Failed to fetch attendance records", details: error.message }, 500);
  }
});

// This route has been moved up above to avoid duplication

// Initialize demo attendance records
app.post("/make-server-c5127dd1/init-demo-attendance", async (c) => {
  try {
    // Get all students
    const students = await kv.getByPrefix("user:student:");
    // Get all courses
    const courses = await kv.getByPrefix("course:");

    if (students.length === 0 || courses.length === 0) {
      return c.json({ 
        error: "No students or courses found. Please create users and courses first." 
      }, 400);
    }

    let created = 0;

    // Create attendance records for each student for the last 30 days
    for (const studentData of students) {
      const studentId = studentData.user.id;

      // Create 15-20 random attendance records
      const recordCount = 15 + Math.floor(Math.random() * 6);

      for (let i = 0; i < recordCount; i++) {
        // Random date in the last 30 days
        const daysAgo = Math.floor(Math.random() * 30);
        const date = new Date();
        date.setDate(date.getDate() - daysAgo);

        // Random course
        const randomCourse = courses[Math.floor(Math.random() * courses.length)];

        // Random status (80% present, 15% late, 5% absent)
        const rand = Math.random();
        let status;
        if (rand < 0.8) status = "present";
        else if (rand < 0.95) status = "late";
        else status = "absent";

        // Random check-in time
        const hour = 8 + Math.floor(Math.random() * 6); // 8h-14h
        const minute = Math.floor(Math.random() * 60);
        const checkInTime = status !== "absent" ? `${hour}:${minute.toString().padStart(2, '0')}` : null;

        // Random duration (45-120 minutes)
        const duration = status !== "absent" ? 45 + Math.floor(Math.random() * 76) : null;

        const attendanceId = `attendance_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const key = `attendance:${studentId}:${attendanceId}`;

        const attendanceData = {
          id: attendanceId,
          studentId,
          courseId: randomCourse.id,
          courseName: randomCourse.name,
          status,
          date: date.toISOString(),
          checkInTime,
          duration,
          location: randomCourse.location || null,
          createdAt: new Date().toISOString()
        };

        await kv.set(key, attendanceData);
        created++;

        // Small delay to ensure unique timestamps
        await new Promise(resolve => setTimeout(resolve, 2));
      }
    }

    return c.json({ 
      success: true,
      message: `Demo attendance records initialized: ${created} created`,
      created
    });
  } catch (error) {
    console.error("Error initializing demo attendance:", error);
    return c.json({ error: "Failed to initialize demo attendance", details: error.message }, 500);
  }
});

// Initialize demo users (call this once to populate the database)
app.post("/make-server-c5127dd1/init-demo-users", async (c) => {
  try {
    const demoStudents: DemoUser[] = [
      {
        email: 'marie.dupont@ecole.fr',
        password: 'Student123!',
        firstName: 'Marie',
        lastName: 'Dupont',
        role: 'student',
        pin: '1234',
        yearLevel: '1',
        anneeScolaire: '2024-2025',
        filiere: 'Informatique',
        groupe: 'G1',
        telephoneEtudiant: '+212600000001',
        telephoneConseiller: '+212600000010',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop'
      },
      {
        email: 'pierre.bernard@ecole.fr',
        password: 'Student456!',
        firstName: 'Pierre',
        lastName: 'Bernard',
        role: 'student',
        pin: '5678',
        yearLevel: '2',
        anneeScolaire: '2024-2025',
        filiere: 'Génie Civil',
        groupe: 'G1',
        telephoneEtudiant: '+212600000002',
        telephoneConseiller: '+212600000011',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop'
      },
      {
        email: 'sophie.leclerc@ecole.fr',
        password: 'Student789!',
        firstName: 'Sophie',
        lastName: 'Leclerc',
        role: 'student',
        pin: '9012',
        yearLevel: '3',
        anneeScolaire: '2024-2025',
        filiere: 'Informatique',
        groupe: 'G2',
        telephoneEtudiant: '+212600000003',
        telephoneConseiller: '+212600000012',
        avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop'
      },
      {
        email: 'lucas.robert@ecole.fr',
        password: 'Student321!',
        firstName: 'Lucas',
        lastName: 'Robert',
        role: 'student',
        pin: '3456',
        yearLevel: '1',
        anneeScolaire: '2024-2025',
        filiere: 'Informatique',
        groupe: 'G1',
        telephoneEtudiant: '+212600000004',
        telephoneConseiller: '+212600000013',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop'
      }
    ];

    const demoProfessors: DemoUser[] = [
      {
        email: 'jean.martin@ecole.fr',
        password: 'Prof123!',
        firstName: 'Jean',
        lastName: 'Martin',
        role: 'professor',
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop'
      },
      {
        email: 'claire.dubois@ecole.fr',
        password: 'Prof456!',
        firstName: 'Claire',
        lastName: 'Dubois',
        role: 'professor',
        avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=100&h=100&fit=crop'
      }
    ];

    const allUsers = [...demoStudents, ...demoProfessors];
    let created = 0;
    let skipped = 0;

    for (const userData of allUsers) {
      const key = `user:${userData.role}:${userData.email.toLowerCase()}`;
      const existing = await kv.get(key);
      
      if (!existing) {
        const userId = `${userData.role}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const userRecord: StoredUser = {
          email: userData.email.toLowerCase(),
          password: userData.password,
          user: {
            id: userId,
            email: userData.email.toLowerCase(),
            firstName: userData.firstName,
            lastName: userData.lastName,
            role: userData.role,
            avatar: userData.avatar,
            ...(userData.yearLevel && { yearLevel: userData.yearLevel })
          }
        };

        if (userData.pin) {
          userRecord.pin = userData.pin;
        }
        
        // Add student-specific fields
        if (userData.role === 'student') {
          if (userData.yearLevel) userRecord.niveau = userData.yearLevel;
          if (userData.anneeScolaire) userRecord.anneeScolaire = userData.anneeScolaire;
          if (userData.filiere) userRecord.filiere = userData.filiere;
          if (userData.telephoneEtudiant) userRecord.telephoneEtudiant = userData.telephoneEtudiant;
          if (userData.telephoneConseiller) userRecord.telephoneConseiller = userData.telephoneConseiller;
          if (userData.groupe) userRecord.groupe = userData.groupe;
        }

        await kv.set(key, userRecord);
        created++;
      } else {
        skipped++;
      }
    }

    // Créer des cours de démonstration pour les professeurs
    const professors = await kv.getByPrefix("user:professor:");
    let coursesCreated = 0;
    
    if (professors.length > 0) {
      // Cours pour le premier professeur
      const prof1 = professors[0];
      const prof1Id = prof1.user?.id;
      const prof1Name = `${prof1.user?.firstName} ${prof1.user?.lastName}`;
      
      const demoCourses = [
        {
          name: "Algorithmique avancée",
          schedule: "Lun 08:00-10:00",
          location: "Salle A201",
          yearLevel: "1",
          schoolYear: "2024-2025",
          group: "G1",
          filiere: "Informatique"
        },
        {
          name: "Structures de données",
          schedule: "Mar 10:00-12:00",
          location: "Salle A202",
          yearLevel: "1",
          schoolYear: "2024-2025",
          group: "G1",
          filiere: "Informatique"
        },
        {
          name: "Base de données",
          schedule: "Mer 14:00-16:00",
          location: "Salle B101",
          yearLevel: "2",
          schoolYear: "2024-2025",
          group: "G1",
          filiere: "Génie Civil"
        },
        {
          name: "Réseaux informatiques",
          schedule: "Jeu 08:00-10:00",
          location: "Salle C301",
          yearLevel: "3",
          schoolYear: "2024-2025",
          group: "G2",
          filiere: "Informatique"
        },
        {
          name: "Programmation web",
          schedule: "Ven 10:00-12:00",
          location: "Salle A203",
          yearLevel: "1",
          schoolYear: "2024-2025",
          group: "G1",
          filiere: "Informatique"
        }
      ];
      
      for (const course of demoCourses) {
        const courseId = `course_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const courseKey = `course:${prof1Id}:${courseId}`;
        
        // Vérifier si le cours n'existe pas déjà
        const existing = await kv.get(courseKey);
        if (!existing) {
          const courseData = {
            id: courseId,
            professorId: prof1Id,
            professorName: prof1Name,
            name: course.name,
            schedule: course.schedule,
            location: course.location,
            room: course.location,
            yearLevel: course.yearLevel,
            schoolYear: course.schoolYear,
            group: course.group,
            filiere: course.filiere,
            studentCount: 0,
            createdAt: new Date().toISOString()
          };
          
          await kv.set(courseKey, courseData);
          coursesCreated++;
          
          // Délai pour garantir des timestamps uniques
          await new Promise(resolve => setTimeout(resolve, 5));
        }
      }
    }

    return c.json({ 
      success: true,
      message: `Demo users initialized: ${created} users created, ${skipped} skipped, ${coursesCreated} courses created`,
      created,
      skipped,
      coursesCreated
    });
  } catch (error) {
    console.error("Error initializing demo users:", error);
    return c.json({ error: "Failed to initialize demo users", details: error.message }, 500);
  }
});

// --- Security Settings Routes ---

// Get security settings for a professor
app.get("/make-server-c5127dd1/security-settings/:professorId", async (c) => {
  try {
    const professorId = c.req.param("professorId");
    const key = `security_settings:professor:${professorId}`;
    
    const settings = await kv.get(key);
    
    // Default settings if none exist
    const defaultSettings = {
      faceRecognitionEnabled: true,
      locationEnabled: true,
    };
    
    return c.json({ 
      settings: settings || defaultSettings 
    });
  } catch (error) {
    console.error("Error fetching security settings:", error);
    return c.json({ error: "Failed to fetch security settings", details: error.message }, 500);
  }
});

// Update security settings for a professor
app.put("/make-server-c5127dd1/security-settings/:professorId", async (c) => {
  try {
    const professorId = c.req.param("professorId");
    const body = await c.req.json();
    const { faceRecognitionEnabled, locationEnabled } = body;

    if (typeof faceRecognitionEnabled !== "boolean" || typeof locationEnabled !== "boolean") {
      return c.json({ error: "Invalid settings. faceRecognitionEnabled and locationEnabled must be boolean" }, 400);
    }

    const key = `security_settings:professor:${professorId}`;
    const settings = {
      faceRecognitionEnabled,
      locationEnabled,
      updatedAt: new Date().toISOString(),
    };

    await kv.set(key, settings);

    console.log(`✅ Security settings updated for professor: ${professorId}`);

    return c.json({ 
      success: true, 
      message: "Security settings updated successfully",
      settings 
    });
  } catch (error) {
    console.error("Error updating security settings:", error);
    return c.json({ error: "Failed to update security settings", details: error.message }, 500);
  }
});

// --- Notification Routes ---

// Get all notifications for a user
app.get("/make-server-c5127dd1/notifications/:userId", async (c) => {
  try {
    const userId = c.req.param("userId");
    const prefix = `notification:${userId}:`;
    
    const notifications = await kv.getByPrefix(prefix);

    // Exclude soft-deleted notifications
    const visibleNotifications = notifications.filter((n: any) => !n.isDeleted);

    // Sort by date (most recent first)
    const sortedNotifications = visibleNotifications.sort((a, b) => {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    console.log(`📬 Loaded ${sortedNotifications.length} visible notifications for user: ${userId}`);

    return c.json({ notifications: sortedNotifications });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return c.json({ error: "Failed to fetch notifications", details: error.message }, 500);
  }
});

// Create a new notification
app.post("/make-server-c5127dd1/notification", async (c) => {
  try {
    const body = await c.req.json();
    const { userId, type, title, message, actionUrl } = body;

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
      actionUrl: actionUrl || null,
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    await kv.set(key, notificationData);

    console.log(`✅ Notification created for user: ${userId} - ${title}`);

    return c.json({ 
      success: true, 
      message: "Notification created successfully",
      notification: notificationData 
    });
  } catch (error) {
    console.error("Error creating notification:", error);
    return c.json({ error: "Failed to create notification", details: error.message }, 500);
  }
});

// Mark a notification as read
app.put("/make-server-c5127dd1/notification/:userId/:notificationId/read", async (c) => {
  try {
    const userId = c.req.param("userId");
    const notificationId = c.req.param("notificationId");
    const key = `notification:${userId}:${notificationId}`;

    const notification = await kv.get(key);

    if (!notification) {
      return c.json({ error: "Notification not found" }, 404);
    }

    notification.isRead = true;
    notification.readAt = new Date().toISOString();

    await kv.set(key, notification);

    console.log(`✅ Notification marked as read: ${notificationId}`);

    return c.json({ 
      success: true, 
      message: "Notification marked as read",
      notification 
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
    
    let updated = 0;
    for (const notification of notifications) {
      if (!notification.isRead) {
        notification.isRead = true;
        notification.readAt = new Date().toISOString();
        
        const key = `notification:${userId}:${notification.id}`;
        await kv.set(key, notification);
        updated++;
      }
    }

    console.log(`✅ Marked ${updated} notifications as read for user: ${userId}`);

    return c.json({ 
      success: true, 
      message: `${updated} notifications marked as read`,
      updated 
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

Deno.serve(app.fetch);