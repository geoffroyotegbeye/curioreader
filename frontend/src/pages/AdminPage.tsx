import React, { useState, useEffect } from 'react';
import { AdminPanel } from '../components/AdminPanel';
import { Book } from '../types';
import { bookService } from '../services/api';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

const AdminPage: React.FC = () => {
  const [books, setBooks] = useState<Book[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    // Vérifier si l'utilisateur est authentifié
    const token = localStorage.getItem('token');
    if (!token) {
      toast.error('Vous devez être connecté pour accéder à cette page');
      navigate('/');
      return;
    }

    // Charger les livres
    const fetchBooks = async () => {
      try {
        setIsLoading(true);
        const data = await bookService.getBooks(); // Récupérer tous les livres sans pagination
        setBooks(data);
      } catch (err) {
        console.error('Erreur lors du chargement des livres:', err);
        toast.error('Impossible de charger les livres. Veuillez réessayer plus tard.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchBooks();
  }, [navigate]);

  const handleAddBook = async (bookData: FormData) => {
    try {
      const newBook = await bookService.createBook(bookData);
      setBooks([...books, newBook]);
      toast.success('Livre ajouté avec succès');
    } catch (err) {
      console.error('Erreur lors de l\'ajout du livre:', err);
      toast.error('Erreur lors de l\'ajout du livre');
    }
  };

  const handleEditBook = async (id: string, bookData: FormData) => {
    try {
      // Utilisation de la fonction de progression du téléchargement
      const updatedBook = await bookService.updateBook(id, bookData, (progressEvent) => {
        // Cette fonction sera appelée pendant le téléchargement
        // Nous n'avons pas besoin de faire quoi que ce soit ici car la barre de progression
        // est gérée dans le composant EditBookModal
        console.log(`Progression du téléchargement: ${progressEvent.progress}%`);
      });
      
      // Mise à jour de la liste des livres en tenant compte des deux formats d'identifiants possibles
      setBooks(books.map(book => {
        // Vérifier si l'identifiant correspond à id ou _id
        if ((book._id && book._id === id) || (book.id === id)) {
          console.log('Livre mis à jour:', updatedBook);
          return updatedBook;
        }
        return book;
      }));
      
      // Rechargement complet de la liste pour s'assurer que tout est à jour
      bookService.getBooks().then(freshBooks => {
        setBooks(freshBooks);
      }).catch(error => {
        console.error('Erreur lors du rechargement des livres:', error);
      });
      
      toast.success('Livre mis à jour avec succès');
    } catch (err) {
      console.error('Erreur lors de la mise à jour du livre:', err);
      toast.error('Erreur lors de la mise à jour du livre');
    }
  };

  const handleDeleteBook = async (id: string) => {
    try {
      await bookService.deleteBook(id);
      setBooks(books.filter(book => book._id !== id));
      toast.success('Livre supprimé avec succès');
    } catch (err) {
      console.error('Erreur lors de la suppression du livre:', err);
      toast.error('Erreur lors de la suppression du livre');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  

  return (
    <>
  <AdminPanel
    books={books}
    onAddBook={handleAddBook}
    onEditBook={handleEditBook}
    onDeleteBook={handleDeleteBook}
  />
    </>
  );
};

export default AdminPage;
