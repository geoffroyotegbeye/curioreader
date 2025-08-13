import React from "react";
import { Book } from "../types";
import { Star, Download, BookOpen, Info } from "lucide-react";
import { Link } from "react-router-dom";

interface BookCardProps {
  book: Book;
  onClick: () => void;
}

export const BookCard: React.FC<BookCardProps> = ({ book, onClick }) => {
  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();

    // Gérer les URL du backend
    let downloadUrl = book.epubUrl;

    // Si l'URL ne commence pas par http, ajouter le préfixe du backend
    if (downloadUrl && !downloadUrl.startsWith("http")) {
      downloadUrl = `http://localhost:8000${downloadUrl}`;
    }

    // Ouvrir l'URL dans un nouvel onglet pour télécharger
    window.open(downloadUrl || "#", "_blank");
  };

  // Générer le slug pour les URLs
  const generateSlug = (title: string): string => {
    return title.toLowerCase().replace(/[^\w\s]/gi, '').replace(/\s+/g, '-');
  };

  // Stocker le slug dans l'objet book pour réutilisation
  book.slug = generateSlug(book.title);
  
  // Alias pour la compatibilité SEO
  book.coverUrl = book.coverImage;
  book.publishedDate = book.publicationDate;

  const handleReadOnline = (e: React.MouseEvent) => {
    e.stopPropagation();
    // Utiliser le slug généré
    const readUrl = `/read/${book.slug}`;
    window.open(readUrl, "_blank");
  };

  // Pas besoin de handleViewDetails car nous utilisons Link directement

  return (
    <div
      className="group relative flex flex-col  w-60 bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300 cursor-pointer"
      onClick={onClick}
    >
      {/* Image de couverture */}
      <div className="relative flex justify-center items-center bg-gray-100  p-2 h-64">
        <img
          src={
            book.coverImage?.startsWith("http")
              ? book.coverImage
              : `http://localhost:8000${book.coverImage}`
          }
          alt={book.title}
          className="max-h-full max-w-full object-contain"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              "https://via.placeholder.com/300x450?text=Pas+d'image";
          }}
        />

        {/* Catégorie */}
        <span
          className={`absolute top-3 right-3 px-2 py-1 text-xs font-semibold rounded-full ${
            book.category === "Programming"
              ? "bg-blue-100 text-blue-800"
              : book.category === "AI/ML"
              ? "bg-purple-100 text-purple-800"
              : book.category === "Data Science"
              ? "bg-green-100 text-green-800"
              : book.category === "Web Development"
              ? "bg-orange-100 text-orange-800"
              : "bg-pink-100 text-pink-800"
          }`}
        >
          {book.category}
        </span>

        {/* Boutons flottants */}

        <div className="absolute bottom-4 left-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <button
            onClick={handleDownload}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2 px-3 rounded-lg transition-colors duration-200 flex items-center justify-center gap-1"
          >
            <Download className="w-4 h-4" />
            EPUB
          </button>

          <button
            onClick={handleReadOnline}
            className="flex-1 bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium py-2 px-3 rounded-lg transition-colors duration-200 flex items-center justify-center gap-1"
          >
            <BookOpen className="w-4 h-4" />
            Lire
          </button>
        </div>
      </div>

      {/* Infos du livre */}
      <div className="p-3 flex flex-col gap-1">
        <h3 className="text-sm font-semibold line-clamp-2">{book.title}</h3>
        <p className="text-xs text-gray-500">{book.author}</p>
        <span className="text-xs text-gray-400">{book.pages} pages</span>
        <p className="text-xs text-gray-400">
          {book.publisher} • {new Date(book.publicationDate).getFullYear()}
        </p>
        
        {/* Lien vers la page de détail - améliore le SEO */}
        <Link 
          to={`/books/${book.slug}`}
          className="mt-2 flex items-center justify-center w-full text-xs text-blue-600 hover:text-blue-800 hover:underline py-1"
          onClick={(e) => e.stopPropagation()}
        >
          <Info className="w-3 h-3 mr-1" />
          Détails du livre
        </Link>
      </div>
    </div>
  );
};
