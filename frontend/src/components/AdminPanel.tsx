import React, { useState } from 'react';
import { Book } from '../types';
import { AddBookModal } from './AddBookModal';
import { EditBookModal } from './EditBookModal';
import { ConfirmModal } from './ConfirmModal';
import { Pagination } from './Pagination';
import { Plus, Edit2, Trash2, BookOpen } from 'lucide-react';
import toast from 'react-hot-toast';

interface AdminPanelProps {
  books: Book[];
  onAddBook: (bookData: FormData) => void;
  onEditBook: (id: string, bookData: FormData) => void;
  onDeleteBook: (bookId: string) => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({ books, onAddBook, onEditBook, onDeleteBook }) => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [bookToDelete, setBookToDelete] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const booksPerPage = 10;

  const totalPages = Math.ceil(books.length / booksPerPage);
  const startIndex = (currentPage - 1) * booksPerPage;
  const paginatedBooks = books.slice(startIndex, startIndex + booksPerPage);

  const handleEditClick = (book: Book) => {
    setSelectedBook(book);
    setIsEditModalOpen(true);
  };

  const handleDeleteClick = (bookId: string) => {
    setBookToDelete(bookId);
    setIsConfirmModalOpen(true);
  };

  const handleConfirmDelete = () => {
    if (bookToDelete) {
      onDeleteBook(bookToDelete);
      toast.success('Livre supprimé avec succès');
      setBookToDelete(null);
    }
  };

  const handleAddBook = (bookData: FormData) => {
    onAddBook(bookData);
    setIsAddModalOpen(false);
  };

  const handleEditBook = (id: string, bookData: FormData) => {
    onEditBook(id, bookData);
    setIsEditModalOpen(false);
    setSelectedBook(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Panneau d'Administration
            </h1>
            <p className="text-gray-600">
              Gérez votre bibliothèque de livres
            </p>
          </div>
          
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg transition-colors duration-200 flex items-center gap-2 shadow-lg"
          >
            <Plus className="w-5 h-5" />
            Ajouter un livre
          </button>
        </div>

        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-gray-500" />
              <h2 className="text-lg font-semibold text-gray-900">
                Livres ({books.length}) 
                {totalPages > 1 && (
                  <span className="ml-2 text-sm font-normal text-gray-500">
                    - Page {currentPage} sur {totalPages}
                  </span>
                )}
              </h2>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Livre
                  </th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Auteur
                  </th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Catégorie
                  </th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Note
                  </th>
                  <th className="text-right py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {paginatedBooks.map(book => (
                  <tr key={book.id} className="hover:bg-gray-50 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <img 
                          src={book.coverImage && !book.coverImage.startsWith('http') 
                            ? `http://localhost:8000${book.coverImage}` 
                            : book.coverImage || '/placeholder-cover.png'} 
                          alt={book.title}
                          className="w-12 h-16 object-cover rounded"
                          onError={(e) => {
                            // Fallback en cas d'erreur de chargement
                            (e.target as HTMLImageElement).src = '/placeholder-cover.png';
                          }}
                        />
                        <div>
                          <div className="font-medium text-gray-900 line-clamp-1">
                            {book.title}
                          </div>
                          <div className="text-sm text-gray-500">
                            {book.pages} pages
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-sm text-gray-900">
                      {book.author}
                    </td>
                    <td className="py-4 px-6">
                      <span className={`inline-flex px-3 py-1 text-xs font-medium rounded-full ${
                        book.category === 'Programming' ? 'bg-blue-100 text-blue-800' :
                        book.category === 'AI/ML' ? 'bg-purple-100 text-purple-800' :
                        book.category === 'Data Science' ? 'bg-green-100 text-green-800' :
                        book.category === 'Web Development' ? 'bg-orange-100 text-orange-800' :
                        'bg-pink-100 text-pink-800'
                      }`}>
                        {book.category}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-sm text-gray-900">
                      {new Date(book.publicationDate).getFullYear()}
                    </td>
                    <td className="py-4 px-6 text-sm text-gray-900">
                      ⭐ {book.rating}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => handleEditClick(book)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Modifier"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(book._id || book.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Supprimer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
          
          {paginatedBooks.length === 0 && (
            <div className="text-center py-16">
              <div className="text-6xl text-gray-300 mb-4">📚</div>
              <h3 className="text-xl font-medium text-gray-900 mb-2">Aucun livre</h3>
              <p className="text-gray-500 mb-6">
                Commencez par ajouter votre premier livre à la bibliothèque.
              </p>
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200"
              >
                Ajouter un livre
              </button>
            </div>
          )}
        </div>

        <AddBookModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onAddBook={handleAddBook}
        />

        <EditBookModal
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false);
            setSelectedBook(null);
          }}
          onEditBook={handleEditBook}
          book={selectedBook}
        />

        <ConfirmModal
          isOpen={isConfirmModalOpen}
          onClose={() => {
            setIsConfirmModalOpen(false);
            setBookToDelete(null);
          }}
          onConfirm={handleConfirmDelete}
          title="Supprimer le livre"
          message="Êtes-vous sûr de vouloir supprimer ce livre ? Cette action est irréversible."
          confirmText="Supprimer"
          type="danger"
        />
      </div>
    </div>
  );
};