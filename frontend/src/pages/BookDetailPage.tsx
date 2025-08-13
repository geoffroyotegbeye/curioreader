import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Book } from '../types';
import { bookService } from '../services/api';
import { Helmet } from 'react-helmet-async';
import { ArrowLeft, BookOpen } from 'lucide-react';

const BookDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [book, setBook] = useState<Book | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBookBySlug = async () => {
      if (!slug) return;
      
      try {
        setIsLoading(true);
        // On récupère tous les livres et on filtre par slug
        const books = await bookService.getBooks();
        const foundBook = books.find(b => {
          // Création du slug à partir du titre
          const bookSlug = b.title.toLowerCase().replace(/[^\w\s]/gi, '').replace(/\s+/g, '-');
          return bookSlug === slug;
        });
        
        if (foundBook) {
          // Ajout des propriétés nécessaires pour le SEO
          foundBook.slug = slug;
          foundBook.coverUrl = foundBook.coverImage;
          foundBook.publishedDate = foundBook.publicationDate;
          foundBook.keywords = [foundBook.title, foundBook.author, foundBook.category, 'livre technique', 'programmation'];
          
          setBook(foundBook);
          setError(null);
        } else {
          setError('Livre non trouvé');
        }
      } catch (err) {
        console.error('Erreur lors du chargement du livre:', err);
        setError('Impossible de charger les détails du livre. Veuillez réessayer plus tard.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchBookBySlug();
  }, [slug]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="flex flex-col items-center justify-center h-screen">
        <h2 className="text-xl font-bold text-red-600 mb-4">{error || 'Livre non trouvé'}</h2>
        <Link to="/" className="text-blue-500 hover:underline flex items-center gap-2">
          <ArrowLeft size={16} /> Retour à la bibliothèque
        </Link>
      </div>
    );
  }

  // Création du chemin pour lire le livre
  const readPath = `/read/${slug}`;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* SEO Metadata */}
      <Helmet>
        <title>{`${book.title} par ${book.author} | CurioReader`}</title>
        <meta name="description" content={`${book.description?.substring(0, 160)}...`} />
        <meta property="og:title" content={`${book.title} | CurioReader`} />
        <meta property="og:description" content={book.description} />
        <meta property="og:image" content={book.coverImage?.startsWith("http") ? book.coverImage : `http://localhost:8000${book.coverImage}`} />
        <meta property="og:type" content="book" />
        <meta property="og:url" content={window.location.href} />
        <link rel="canonical" href={window.location.href} />
        <meta name="keywords" content={`${book.title}, ${book.author}, ${book.category}, livre technique, programmation, ebook, CurioReader`} />
        <meta name="author" content={book.author} />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Book",
            "name": book.title,
            "author": {
              "@type": "Person",
              "name": book.author
            },
            "description": book.description,
            "image": book.coverImage?.startsWith("http") ? book.coverImage : `http://localhost:8000${book.coverImage}`,
            "publisher": {
              "@type": "Organization",
              "name": "CurioReader"
            },
            "genre": book.category,
            "datePublished": book.publishedDate || new Date().toISOString().split('T')[0]
          })}
        </script>
      </Helmet>

      <div className="mb-6">
        <Link to="/" className="text-blue-600 hover:underline flex items-center gap-2">
          <ArrowLeft size={16} /> Retour à la bibliothèque
        </Link>
      </div>

      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        <div className="md:flex">
          <div className="md:w-1/3 p-4 flex justify-center">
            <img 
              src={book.coverImage?.startsWith("http") ? book.coverImage : `http://localhost:8000${book.coverImage}`} 
              alt={`Couverture de ${book.title}`} 
              className="w-full max-w-xs object-cover rounded-md shadow-md"
              onError={(e) => {
                (e.target as HTMLImageElement).src = "https://via.placeholder.com/300x450?text=Pas+d'image";
              }}
            />
          </div>
          <div className="md:w-2/3 p-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">{book.title}</h1>
            <p className="text-gray-600 mb-4">par <span className="font-semibold">{book.author}</span></p>
            
            <div className="mb-4">
              <span className="inline-block bg-blue-100 text-blue-800 text-sm font-medium px-3 py-1 rounded-full">
                {book.category}
              </span>
            </div>
            
            <div className="mb-6">
              <h2 className="text-lg font-semibold mb-2">Description</h2>
              <p className="text-gray-700">{book.description}</p>
            </div>
            
            <Link 
              to={readPath}
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 transition-colors"
            >
              <BookOpen className="mr-2" size={18} />
              Lire ce livre
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookDetailPage;
