import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { HelmetProvider } from 'react-helmet-async';
import { LoginModal } from './components/LoginModal';
import { BookOpen, Settings, Users, LogOut } from 'lucide-react';
import toast from 'react-hot-toast';
import { authService } from './services/api';
import LibraryPage from './pages/LibraryPage';
import AdminPage from './pages/AdminPage';
import BookDetailPage from './pages/BookDetailPage';

// Composant de navigation
const Navigation: React.FC<{
  isAuthenticated: boolean;
  onLogout: () => void;
  onLoginClick: () => void;
}> = ({ isAuthenticated, onLogout, onLoginClick }) => {
  const location = useLocation();
  
  return (
    <nav className="bg-white shadow-lg sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-2 rounded-lg">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">CurioReader</h1>
              <p className="text-xs text-gray-500">Nourrissez votre curiosité</p>
            </div>
          </div>
          
          <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
            <Link
              to="/"
              className={`flex items-center gap-2 px-4 py-2 rounded-md font-medium transition-all ${
                location.pathname === '/'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Users className="w-4 h-4" />
              Bibliothèque
            </Link>
            
            {isAuthenticated ? (
              <>
                <Link
                  to="/admin"
                  className={`flex items-center gap-2 px-4 py-2 rounded-md font-medium transition-all ${
                    location.pathname === '/admin'
                      ? 'bg-white text-purple-600 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Settings className="w-4 h-4" />
                  Administration
                </Link>
                <button
                  onClick={onLogout}
                  className="ml-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50 rounded-md font-medium transition-colors flex items-center gap-1"
                >
                  <LogOut className="w-3 h-3" />
                  Déconnexion
                </button>
              </>
            ) : (
              <button
                onClick={onLoginClick}
                className="flex items-center gap-2 px-4 py-2 rounded-md font-medium transition-all text-gray-600 hover:text-gray-900"
              >
                <Settings className="w-4 h-4" />
                Administration
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

// Composant de protection des routes
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isAuthenticated = localStorage.getItem('token') !== null;
  const navigate = useNavigate();
  
  useEffect(() => {
    if (!isAuthenticated) {
      toast.error('Vous devez être connecté pour accéder à cette page');
      navigate('/');
    }
  }, [isAuthenticated, navigate]);
  
  if (!isAuthenticated) {
    return null;
  }
  
  return <>{children}</>;
};

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  // Vérifier si l'utilisateur est déjà authentifié au chargement
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      setIsAuthenticated(true);
    }
  }, []);

  const handleLogin = async (password: string) => {
    try {
      const response = await authService.adminLogin(password);
      localStorage.setItem('token', response.access_token);
      setIsAuthenticated(true);
      setIsLoginModalOpen(false); // Fermer la modale uniquement en cas de succès
      toast.success('Connexion réussie');
      window.location.href = '/admin'; // Redirection vers la page admin
    } catch (err) {
      console.error('Erreur de connexion:', err);
      // Propager l'erreur au composant LoginModal
      throw err;
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setIsAuthenticated(false);
    toast.success('Déconnexion réussie');
    window.location.href = '/'; // Redirection vers la page d'accueil
  };

  return (
    <HelmetProvider>
      <Router>
        <div className="min-h-screen">
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3000,
              style: {
                background: '#363636',
                color: '#fff',
              },
              success: {
                duration: 3000,
                style: {
                  background: '#22c55e',
                  color: '#fff',
                },
              },
              error: {
                duration: 4000,
                style: {
                  background: '#ef4444',
                  color: '#fff',
                },
              },
            }}
          />
          
          <Navigation 
            isAuthenticated={isAuthenticated} 
            onLogout={handleLogout} 
            onLoginClick={() => setIsLoginModalOpen(true)} 
          />

          <Routes>
            <Route path="/" element={<LibraryPage />} />
            <Route path="/books/:slug" element={<BookDetailPage />} />
            <Route path="/read/:slug" element={<Navigate to={`/reader/${location.pathname.split('/').pop()}`} />} />
            <Route 
              path="/admin" 
              element={
                <ProtectedRoute>
                  <AdminPage />
                </ProtectedRoute>
              } 
            />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>

          <LoginModal
            isOpen={isLoginModalOpen}
            onClose={() => setIsLoginModalOpen(false)}
            onLogin={handleLogin}
          />
        </div>
      </Router>
    </HelmetProvider>
  );
}

export default App;