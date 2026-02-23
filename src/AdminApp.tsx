import { UserManagement } from './components/UserManagement';
import { type User } from './types';

// Un utilisateur administrateur fictif pour que l'interface s'affiche correctement.
const mockAdminUser: User = {
  id: 'admin_local',
  email: 'admin@local.dev',
  firstName: 'Admin',
  lastName: 'Local',
  role: 'admin',
  avatar: 'https://ui-avatars.com/api/?name=Admin&background=2563EB&color=fff'
};


export default function AdminApp() {

  const handleLogout = () => {
    // Cette fonction ne fait rien car il n'y a plus d'authentification.
    // On pourrait ici rediriger vers la page d'accueil par exemple.
    window.location.pathname = "/";
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB]">
      <UserManagement onBack={handleLogout} adminUser={mockAdminUser} />
    </div>
  );
}
