import axios from 'axios';
import { Book, User } from '../types';

// Configuration de base d'axios
const API_URL = 'http://localhost:8000/api';

// Création d'une instance axios avec configuration de base
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercepteur pour ajouter le token JWT aux requêtes
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    console.log('🔑 TOKEN PRÉSENT:', token.substring(0, 20) + '...');
    console.log('📨 REQUÊTE URL:', config.url);
    console.log('📋 HEADERS:', JSON.stringify(config.headers));
  } else {
    console.log('⚠️ AUCUN TOKEN dans localStorage');
  }
  return config;
}, (error) => {
  console.error('❌ Request interceptor error:', error);
  return Promise.reject(error);
});

// Interface pour les réponses paginées
// Utilisée pour typer les réponses du backend avec pagination
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

// Service d'authentification
export const authService = {
  // Connexion utilisateur
  login: async (email: string, password: string) => {
    const response = await api.post('/token', {
      username: email,
      password,
    });
    return response.data;
  },

  // Connexion admin (simplifiée)
  adminLogin: async (password: string) => {
    try {
      console.log('Admin login attempt with password');
      const response = await api.post('/auth/admin-login', {
        password,
      });
      console.log('Admin login response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Admin login error:', error);
      throw error;
    }
  },

  // Inscription
  register: async (name: string, email: string, password: string) => {
    const response = await api.post('/register', {
      name,
      email,
      password,
    });
    return response.data;
  },

  // Récupérer l'utilisateur courant
  getCurrentUser: async () => {
    const response = await api.get('/users/me');
    return response.data;
  },
};

// Service de gestion des livres
export const bookService = {
  // Récupérer tous les livres avec filtres optionnels
  getBooks: async (
    search?: string,
    category?: string
  ): Promise<Book[]> => {
    try {
      // Récupérer tous les livres sans pagination
      let url = `/books`;
      let hasParams = false;
      
      if (search) {
        url += `?search=${encodeURIComponent(search)}`;
        hasParams = true;
      }
      
      if (category && category !== 'all') {
        url += hasParams ? `&category=${encodeURIComponent(category)}` : `?category=${encodeURIComponent(category)}`;
        hasParams = true;
      }
      
      console.log('Fetching books from URL:', url);
      const response = await api.get(url);
      console.log('Books API response:', response.data);
      
      // Si la réponse est un objet avec une propriété items, retourner les items
      if (response.data && response.data.items) {
        return response.data.items;
      }
      
      return response.data;
    } catch (error) {
      console.error('Error fetching books:', error);
      throw error;
    }
  },

  // Récupérer un livre par son ID
  getBook: async (id: string): Promise<Book> => {
    try {
      console.log(`Fetching book with ID: ${id}`);
      const response = await api.get(`/books/${id}`);
      console.log('Book API response:', response.data);
      return response.data;
    } catch (error) {
      console.error(`Error fetching book with ID ${id}:`, error);
      throw error;
    }
  },

  // Créer un nouveau livre (avec upload de fichiers)
  createBook: async (bookData: FormData): Promise<Book> => {
    try {
      console.log('Creating new book with data:', bookData);
      const response = await api.post('/books', bookData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      console.log('Create book API response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Error creating book:', error);
      throw error;
    }
  },

  // Mettre à jour un livre existant (avec upload de fichiers)
  updateBook: async (id: string, bookData: FormData, onUploadProgress?: (progressEvent: any) => void): Promise<Book> => {
    try {
      console.log(`Updating book with ID ${id}`);
      const response = await api.put(`/books/${id}`, bookData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        // Ajout de la gestion de la progression du téléchargement
        onUploadProgress: onUploadProgress ? (progressEvent: any) => {
          // S'assurer que total existe et n'est pas zéro pour éviter les divisions par zéro
          const total = progressEvent.total || 1;
          const percentCompleted = Math.round((progressEvent.loaded * 100) / total);
          onUploadProgress({
            loaded: progressEvent.loaded,
            total: total,
            progress: percentCompleted
          });
        } : undefined,
      });
      console.log('Update book API response:', response.data);
      return response.data;
    } catch (error) {
      console.error(`Error updating book with ID ${id}:`, error);
      throw error;
    }
  },

  // Supprimer un livre
  deleteBook: async (id: string): Promise<void> => {
    try {
      console.log(`Deleting book with ID ${id}`);
      await api.delete(`/books/${id}`);
      console.log(`Book with ID ${id} deleted successfully`);
    } catch (error) {
      console.error(`Error deleting book with ID ${id}:`, error);
      throw error;
    }
  },
};

// Service de gestion des utilisateurs
export const userService = {
  // Récupérer tous les utilisateurs (admin uniquement)
  getUsers: async (): Promise<User[]> => {
    const response = await api.get('/users');
    return response.data;
  },

  // Récupérer un utilisateur par son ID
  getUser: async (id: string): Promise<User> => {
    const response = await api.get(`/users/${id}`);
    return response.data;
  },

  // Mettre à jour un utilisateur
  updateUser: async (id: string, userData: Partial<User>): Promise<User> => {
    const response = await api.put(`/users/${id}`, userData);
    return response.data;
  },

  // Supprimer un utilisateur
  deleteUser: async (id: string): Promise<void> => {
    await api.delete(`/users/${id}`);
  },
};

export default api;
