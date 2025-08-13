import React, { useState, useEffect, useRef } from 'react';
import { Book } from '../types';
import { X, Save, FileText, Image } from 'lucide-react';

interface EditBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEditBook: (id: string, bookData: FormData) => void;
  book: Book | null;
}

// Interface pour les événements de progression du téléchargement
interface UploadProgressEvent {
  loaded: number;
  total: number;
  progress: number;
}

export const EditBookModal: React.FC<EditBookModalProps> = ({ isOpen, onClose, onEditBook, book }) => {
  const [formData, setFormData] = useState({
    title: '',
    author: '',
    language: 'English',
    publisher: '',
    publicationDate: '',
    description: '',
    category: 'Programming' as Book['category'],
    rating: 0,
    pages: 0
  });
  
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [epubFile, setEpubFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string>('');
  const [currentEpubName, setCurrentEpubName] = useState<string>('');
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const epubInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (book) {
      setFormData({
        title: book.title,
        author: book.author,
        language: book.language,
        publisher: book.publisher,
        publicationDate: book.publicationDate,
        description: book.description,
        category: book.category,
        rating: book.rating,
        pages: book.pages
      });
      
      // Si une image de couverture existe, définir l'aperçu
      if (book.coverImage) {
        setCoverPreview(book.coverImage.startsWith('http') ? book.coverImage : `http://localhost:8000${book.coverImage}`);
      } else {
        setCoverPreview('');
      }
      
      // Si un fichier EPUB existe, extraire et afficher son nom
      if (book.epubUrl) {
        // Extraire le nom du fichier depuis l'URL
        const epubPath = book.epubUrl;
        const fileName = epubPath.split('/').pop() || 'Fichier EPUB';
        setCurrentEpubName(fileName);
      } else {
        setCurrentEpubName('');
      }
    }
  }, [book]);

  if (!isOpen || !book) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.author.trim() || !book) return;
    
    // Créer un objet FormData pour l'envoi des fichiers
    const bookFormData = new FormData();
    
    // Ajouter les champs textuels
    Object.entries(formData).forEach(([key, value]) => {
      bookFormData.append(key, value.toString());
    });
    
    // Ajouter les fichiers s'ils existent
    if (coverFile) {
      bookFormData.append('cover_image', coverFile);
    }
    
    // Si un fichier EPUB est sélectionné, activer la barre de progression
    if (epubFile) {
      setIsUploading(true);
      setUploadProgress(0);
      bookFormData.append('epub_file', epubFile);
      
      // Simuler une progression initiale pour donner un feedback immédiat
      const simulateInitialProgress = () => {
        let progress = 0;
        const interval = setInterval(() => {
          progress += 5;
          if (progress <= 20) {
            setUploadProgress(progress);
          } else {
            clearInterval(interval);
          }
        }, 100);
        return interval;
      };
      
      const initialProgressInterval = simulateInitialProgress();
      
      try {
        // Envoyer les données au parent avec l'ID du livre
        await onEditBook(book._id || book.id, bookFormData);
        clearInterval(initialProgressInterval);
        setUploadProgress(100); // Compléter la progression
        
        // Attendre un peu pour montrer la progression complète
        setTimeout(() => {
          setIsUploading(false);
          onClose();
        }, 500);
      } catch (error) {
        console.error('Erreur lors de la mise à jour du livre:', error);
        clearInterval(initialProgressInterval);
        setIsUploading(false);
        // Ne pas fermer le modal en cas d'erreur
      }
    } else {
      // Si pas de fichier EPUB, procéder normalement sans barre de progression
      try {
        await onEditBook(book._id || book.id, bookFormData);
        onClose();
      } catch (error) {
        console.error('Erreur lors de la mise à jour du livre:', error);
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'rating' || name === 'pages' ? Number(value) : value
    }));
  };
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, fileType: 'cover' | 'epub') => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      
      if (fileType === 'cover') {
        setCoverFile(file);
        // Créer une URL pour la prévisualisation
        const objectUrl = URL.createObjectURL(file);
        setCoverPreview(objectUrl);
      } else {
        setEpubFile(file);
      }
    }
  };
  
  const triggerFileInput = (inputRef: React.RefObject<HTMLInputElement>) => {
    inputRef.current?.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-75">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-2xl font-bold text-gray-900">Modifier le livre</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Titre *
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Auteur *
              </label>
              <input
                type="text"
                name="author"
                value={formData.author}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Éditeur
              </label>
              <input
                type="text"
                name="publisher"
                value={formData.publisher}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Date de publication
              </label>
              <input
                type="date"
                name="publicationDate"
                value={formData.publicationDate}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Langue
              </label>
              <select
                name="language"
                value={formData.language}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="English">English</option>
                <option value="French">Français</option>
                <option value="Spanish">Español</option>
                <option value="German">Deutsch</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Catégorie
              </label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="Programming">Programming</option>
                <option value="AI/ML">AI/ML</option>
                <option value="Data Science">Data Science</option>
                <option value="Web Development">Web Development</option>
                <option value="Mobile Development">Mobile Development</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Note (0-5)
              </label>
              <input
                type="number"
                name="rating"
                min="0"
                max="5"
                step="0.1"
                value={formData.rating}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nombre de pages
              </label>
              <input
                type="number"
                name="pages"
                min="0"
                value={formData.pages}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Image de couverture
            </label>
            <input
              type="file"
              accept="image/*"
              ref={coverInputRef}
              onChange={(e) => handleFileChange(e, 'cover')}
              className="hidden"
            />
            <div className="flex items-center space-x-4">
              <button
                type="button"
                onClick={() => triggerFileInput(coverInputRef)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg font-medium transition-colors flex items-center gap-2"
              >
                <Image className="w-4 h-4" />
                {coverFile ? 'Changer l\'image' : 'Changer l\'image'}
              </button>
              {coverFile && (
                <span className="text-sm text-gray-600">{coverFile.name}</span>
              )}
            </div>
            {coverPreview && (
              <div className="mt-3">
                <img 
                  src={coverPreview} 
                  alt="Prévisualisation" 
                  className="h-32 object-contain rounded-lg border border-gray-300" 
                />
              </div>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Fichier EPUB
            </label>
            <input
              type="file"
              accept=".epub"
              ref={epubInputRef}
              onChange={(e) => handleFileChange(e, 'epub')}
              className="hidden"
            />
            <div className="flex items-center space-x-4">
              <button
                type="button"
                onClick={() => triggerFileInput(epubInputRef)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg font-medium transition-colors flex items-center gap-2"
                disabled={isUploading}
              >
                <FileText className="w-4 h-4" />
                {epubFile ? 'Changer le fichier' : 'Changer le fichier EPUB'}
              </button>
              {epubFile && (
                <span className="text-sm text-gray-600">{epubFile.name}</span>
              )}
              {!epubFile && currentEpubName && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">Fichier actuel :</span>
                  <span className="text-sm font-medium text-blue-600">{currentEpubName}</span>
                </div>
              )}
            </div>
            
            {/* Barre de progression pour le téléchargement */}
            {isUploading && (
              <div className="mt-3">
                <div className="w-full bg-gray-200 rounded-full h-2.5 mb-1">
                  <div 
                    className="bg-blue-600 h-2.5 rounded-full transition-all duration-300" 
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Téléchargement en cours...</span>
                  <span>{uploadProgress}%</span>
                </div>
              </div>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Description du livre..."
            />
          </div>
          
          <div className="flex justify-end gap-4 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg font-medium transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              Sauvegarder
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};