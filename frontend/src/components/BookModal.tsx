import React from 'react';
import { Book } from '../types';
import { X, Download, BookOpen, Star, Calendar, Globe, Building2, User } from 'lucide-react';

interface BookModalProps {
  book: Book | null;
  isOpen: boolean;
  onClose: () => void;
}

export const BookModal: React.FC<BookModalProps> = ({ book, isOpen, onClose }) => {
  if (!isOpen || !book) return null;

  const handleDownload = () => {
    // Gérer les URL du backend
    let downloadUrl = book.epubUrl;
    
    // Si l'URL ne commence pas par http, ajouter le préfixe du backend
    if (downloadUrl && !downloadUrl.startsWith('http')) {
      downloadUrl = `http://localhost:8000${downloadUrl}`;
    }
    
    // Ouvrir l'URL dans un nouvel onglet pour télécharger
    window.open(downloadUrl || '#', '_blank');
  };

  const handleReadOnline = () => {
    // Gérer les URL du backend
    let readUrl = book.readOnlineUrl;
    
    // Si l'URL ne commence pas par http, ajouter le préfixe du backend
    if (readUrl && !readUrl.startsWith('http')) {
      readUrl = `http://localhost:8000${readUrl}`;
    }
    
    window.open(readUrl || '#', '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-75">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-10 p-2 bg-white rounded-full shadow-lg hover:bg-gray-50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          
          <div className="flex flex-col md:flex-row">
            <div className="md:w-1/3 p-6">
              <img 
                src={book.coverImage?.startsWith('http') ? book.coverImage : `http://localhost:8000${book.coverImage}`} 
                alt={book.title}
                className="w-full rounded-xl shadow-lg"
                onError={(e) => {
                  // Image de remplacement en cas d'erreur
                  (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x600?text=Pas+d\'image';
                }}
              />
              
              <div className="mt-6 space-y-3">
                <button
                  onClick={handleDownload}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
                >
                  <Download className="w-5 h-5" />
                  Télécharger EPUB
                </button>
                
                <button
                  onClick={handleReadOnline}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
                >
                  <BookOpen className="w-5 h-5" />
                  Lire en ligne
                </button>
              </div>
            </div>
            
            <div className="md:w-2/3 p-6">
              <div className="mb-4">
                <span className={`inline-block px-3 py-1 text-sm font-medium rounded-full ${
                  book.category === 'Programming' ? 'bg-blue-100 text-blue-800' :
                  book.category === 'AI/ML' ? 'bg-purple-100 text-purple-800' :
                  book.category === 'Data Science' ? 'bg-green-100 text-green-800' :
                  book.category === 'Web Development' ? 'bg-orange-100 text-orange-800' :
                  'bg-pink-100 text-pink-800'
                }`}>
                  {book.category}
                </span>
              </div>
              
              <h2 className="text-3xl font-bold text-gray-900 mb-4">{book.title}</h2>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  <span><strong>Auteur:</strong> {book.author}</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4" />
                  <span><strong>Éditeur:</strong> {book.publisher}</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  <span><strong>Publication:</strong> {new Date(book.publicationDate).toLocaleDateString('fr-FR')}</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4" />
                  <span><strong>Langue:</strong> {book.language}</span>
                </div>
              </div>
              
              <div className="flex items-center gap-4 mb-6">
                <div className="flex items-center gap-1">
                  <Star className="w-5 h-5 text-yellow-400 fill-current" />
                  <span className="font-semibold text-gray-700">{book.rating}/5</span>
                </div>
                <span className="text-gray-500">•</span>
                <span className="text-gray-600">{book.pages} pages</span>
              </div>
              
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Description</h3>
                <p className="text-gray-700 leading-relaxed">{book.description}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};