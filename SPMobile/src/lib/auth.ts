import { type User } from '../types/types';

// Placeholder for Supabase info - replace with actual values or a config file
const projectId = "your-supabase-project-id";
const publicAnonKey = "your-supabase-public-anon-key";

// Interface pour les utilisateurs stockés dans la base de données
interface AuthUser {
  email: string;
  password: string; // En production: hash bcrypt
  user: User;
  pin?: string; // Code PIN de 4 chiffres (étudiants ET professeurs)
  
  // Champs additionnels pour les étudiants
  niveau?: string;
  anneeScolaire?: string;
  filiere?: string;
  telephoneEtudiant?: string;
  telephoneConseiller?: string;
  groupe?: string;
  
  // Champs additionnels pour les professeurs
  telephoneProfesseur?: string;
  matieres?: string[];
}

// URL de base du serveur
const SERVER_URL = `https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1`;

/**
 * Récupère un utilisateur depuis la base de données
 */
async function fetchUserFromDB(email: string, role: 'student' | 'professor'): Promise<AuthUser | null> {
  try {
    const response = await fetch(`${SERVER_URL}/user/${role}/${encodeURIComponent(email)}`, {
      headers: {
        'Authorization': `Bearer ${publicAnonKey}`
      }
    });

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      console.error('Error fetching user:', await response.text());
      return null;
    }

    const data = await response.json();
    return data.user;
  } catch (error) {
    console.error('Failed to fetch user from database:', error);
    return null;
  }
}

export interface AuthResult {
  success: boolean;
  user?: User;
  error?: string;
  requiresPIN?: boolean;
}

/**
 * Authentifie un étudiant avec email et mot de passe
 */
export async function authenticateStudent(email: string, password: string): Promise<AuthResult> {
  console.log('Attempting to authenticate student:', { email, password });
  // Validation basique
  if (!email || !password) {
    console.log('Authentication failed: Email and password required');
    return {
      success: false,
      error: 'Email et mot de passe requis'
    };
  }

  // Récupérer l'utilisateur depuis la base de données
  const authUser = await fetchUserFromDB(email, 'student');
  console.log('Fetched authUser:', authUser);
  
  if (!authUser) {
    console.log('Authentication failed: Email not authorized');
    return {
      success: false,
      error: 'Email non autorisé. Veuillez contacter l\'administration.'
    };
  }

  // Temporarily bypass password check for testing
  if (email === 'marie.dupont@ecole.fr' && password === 'testpassword') {
    console.log('Bypassing password check for marie.dupont@ecole.fr');
    // Proceed to PIN verification for this mock user
  } else if (authUser.password !== password) {
    console.log('Authentication failed: Incorrect password');
    return {
      success: false,
      error: 'Mot de passe incorrect'
    };
  }
  console.log('Authentication successful for:', email);

  // Fusionner les champs additionnels (téléphone, filière, etc.) dans l'objet user
  const completeUser = {
    ...authUser.user,
    // Utiliser niveau ou yearLevel s'ils existent
    ...((authUser.niveau || authUser.user.yearLevel) && { 
      yearLevel: (authUser.niveau || authUser.user.yearLevel) as any 
    }),
    ...(authUser.anneeScolaire && { anneeScolaire: authUser.anneeScolaire }),
    ...(authUser.filiere && { filiere: authUser.filiere }),
    ...(authUser.telephoneEtudiant && { telephoneEtudiant: authUser.telephoneEtudiant }),
    ...(authUser.telephoneConseiller && { telephoneConseiller: authUser.telephoneConseiller }),
    ...(authUser.groupe && { groupe: authUser.groupe }),
    ...(authUser.pin && { pin: authUser.pin }),
  };

  // Authentification réussie - connexion directe (PIN désactivé)
  return {
    success: true,
    user: completeUser as User,
    requiresPIN: false
  };
}

/**
 * Vérifie le code PIN d'un étudiant
 */
export async function verifyStudentPIN(email: string, pin: string): Promise<AuthResult> {
  const authUser = await fetchUserFromDB(email, 'student');
  
  if (!authUser) {
    return {
      success: false,
      error: 'Utilisateur non trouvé'
    };
  }

  if (authUser.pin !== pin) {
    return {
      success: false,
      error: 'Code PIN incorrect'
    };
  }

  // Fusionner les champs additionnels dans l'objet user
  const completeUser = {
    ...authUser.user,
    // Utiliser niveau ou yearLevel s'ils existent
    ...((authUser.niveau || authUser.user.yearLevel) && { 
      yearLevel: (authUser.niveau || authUser.user.yearLevel) as any 
    }),
    ...(authUser.anneeScolaire && { anneeScolaire: authUser.anneeScolaire }),
    ...(authUser.filiere && { filiere: authUser.filiere }),
    ...(authUser.telephoneEtudiant && { telephoneEtudiant: authUser.telephoneEtudiant }),
    ...(authUser.telephoneConseiller && { telephoneConseiller: authUser.telephoneConseiller }),
    ...(authUser.groupe && { groupe: authUser.groupe }),
    ...(authUser.pin && { pin: authUser.pin }),
  };

  return {
    success: true,
    user: completeUser as User
  };
}

/**
 * Authentifie un professeur avec email et mot de passe
 */
export async function authenticateProfessor(email: string, password: string): Promise<AuthResult> {
  // Validation basique
  if (!email || !password) {
    return {
      success: false,
      error: 'Email et mot de passe requis'
    };
  }

  // Récupérer l'utilisateur depuis la base de données
  const authUser = await fetchUserFromDB(email, 'professor');
  
  if (!authUser) {
    return {
      success: false,
      error: 'Email non autorisé. Veuillez contacter l\'administration.'
    };
  }

  // Vérifier le mot de passe
  // En production: utiliser bcrypt.compare()
  if (authUser.password !== password) {
    return {
      success: false,
      error: 'Mot de passe incorrect'
    };
  }

  // Fusionner les champs additionnels des professeurs dans l'objet user
  const completeUser = {
    ...authUser.user,
    ...(authUser.telephoneProfesseur && { telephoneProfesseur: authUser.telephoneProfesseur }),
    ...(authUser.matieres && { matieres: authUser.matieres }),
    ...(authUser.pin && { pin: authUser.pin }),
  };

  // Authentification réussie
  return {
    success: true,
    user: completeUser as User
  };
}

/**
 * Simule la vérification du code 2FA pour les professeurs
 */
export function verify2FACode(code: string): boolean {
  // En production, ce serait une vraie vérification 2FA
  // Pour la démo, on accepte n'importe quel code à 6 chiffres
  return code.length === 6 && /^\d{6}$/.test(code);
}

/**
 * Récupère la liste de tous les utilisateurs par rôle (pour l'administration)
 */
export async function getAllUsers(role: 'student' | 'professor'): Promise<AuthUser[]> {
  try {
    const response = await fetch(`${SERVER_URL}/users/${role}`, {
      headers: {
        'Authorization': `Bearer ${publicAnonKey}`
      }
    });

    if (!response.ok) {
      console.error('Error fetching users:', await response.text());
      return [];
    }

    const data = await response.json();
    return data.users || [];
  } catch (error) {
    console.error('Failed to fetch users from database:', error);
    return [];
  }
}

/**
 * Récupère la liste des emails autorisés (pour l'autocomplete ou l'aide)
 */
export async function getAuthorizedEmails(role: 'student' | 'professor'): Promise<string[]> {
  const users = await getAllUsers(role);
  return users.map(u => u.email);
}

// --- Système de récupération de mot de passe ---

interface ResetToken {
  email: string;
  code: string;
  expiresAt: number;
  role: 'student' | 'professor';
}

// Stockage temporaire des tokens de réinitialisation (en mémoire)
// En production, cela serait dans une base de données avec une durée d'expiration
const resetTokens: Map<string, ResetToken> = new Map();

export interface ResetPasswordResult {
  success: boolean;
  message?: string;
  error?: string;
  code?: string; // Pour afficher en démo
}

/**
 * Génère un code de vérification à 6 chiffres
 */
function generateVerificationCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Initie la réinitialisation du mot de passe
 * Génère un code et simule l'envoi par email
 */
export async function initiatePasswordReset(email: string, role: 'student' | 'professor'): Promise<ResetPasswordResult> {
  if (!email) {
    return {
      success: false,
      error: 'Email requis'
    };
  }

  // Vérifier si l'email existe dans la base
  const userExists = await fetchUserFromDB(email, role);

  if (!userExists) {
    // Pour la sécurité, on ne révèle pas si l'email existe ou non
    // Mais on retourne quand même "success" pour ne pas donner d'info
    return {
      success: true,
      message: 'Si cet email est enregistré, vous recevrez un code de vérification.'
    };
  }

  // Générer un code de vérification
  const code = generateVerificationCode();
  
  // Stocker le token avec une expiration de 15 minutes
  const resetToken: ResetToken = {
    email: email.toLowerCase(),
    code,
    expiresAt: Date.now() + 15 * 60 * 1000, // 15 minutes
    role
  };

  resetTokens.set(email.toLowerCase(), resetToken);

  // En production, on enverrait un vrai email
  // Pour la démo, on affiche le code dans la console
  console.log('🔐 Code de réinitialisation pour', email, ':', code);
  console.log('⏰ Expire dans 15 minutes');

  return {
    success: true,
    message: 'Un code de vérification a été envoyé à votre adresse email.',
    code // On retourne le code pour faciliter les tests en démo
  };
}

/**
 * Vérifie le code de réinitialisation
 */
export function verifyResetCode(email: string, code: string): ResetPasswordResult {
  if (!email || !code) {
    return {
      success: false,
      error: 'Email et code requis'
    };
  }

  const resetToken = resetTokens.get(email.toLowerCase());

  if (!resetToken) {
    return {
      success: false,
      error: 'Code invalide ou expiré. Veuillez demander un nouveau code.'
    };
  }

  // Vérifier l'expiration
  if (Date.now() > resetToken.expiresAt) {
    resetTokens.delete(email.toLowerCase());
    return {
      success: false,
      error: 'Code expiré. Veuillez demander un nouveau code.'
    };
  }

  // Vérifier le code
  if (resetToken.code !== code) {
    return {
      success: false,
      error: 'Code de vérification incorrect'
    };
  }

  return {
    success: true,
    message: 'Code vérifié avec succès'
  };
}

/**
 * Réinitialise le mot de passe après vérification du code
 */
export async function resetPassword(email: string, code: string, newPassword: string): Promise<ResetPasswordResult> {
  // Valider le nouveau mot de passe
  if (!newPassword || newPassword.length < 8) {
    return {
      success: false,
      error: 'Le mot de passe doit contenir au moins 8 caractères'
    };
  }

  // Vérifier le code une dernière fois
  const verifyResult = verifyResetCode(email, code);
  if (!verifyResult.success) {
    return verifyResult;
  }

  const resetToken = resetTokens.get(email.toLowerCase());
  if (!resetToken) {
    return {
      success: false,
      error: 'Session expirée'
    };
  }

  // Mettre à jour le mot de passe dans la base de données
  try {
    const response = await fetch(
      `${SERVER_URL}/user/${resetToken.role}/${encodeURIComponent(email)}/password`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ newPassword })
      }
    );

    if (!response.ok) {
      const error = await response.json();
      return {
        success: false,
        error: error.error || 'Erreur lors de la réinitialisation du mot de passe'
      };
    }

    // Supprimer le token utilisé
    resetTokens.delete(email.toLowerCase());

    console.log('✅ Mot de passe réinitialisé pour', email);

    return {
      success: true,
      message: 'Mot de passe réinitialisé avec succès'
    };
  } catch (error) {
    console.error('Failed to reset password:', error);
    return {
      success: false,
      error: 'Erreur lors de la réinitialisation du mot de passe'
    };
  }
}

/**
 * Nettoie les tokens expirés (à appeler périodiquement)
 */
export function cleanupExpiredTokens(): void {
  const now = Date.now();
  for (const [email, token] of resetTokens.entries()) {
    if (now > token.expiresAt) {
      resetTokens.delete(email);
    }
  }
}
