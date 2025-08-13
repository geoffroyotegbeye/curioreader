import React, { useState, useEffect } from 'react';
import { BookLibrary } from '../components/BookLibrary';
import { Book } from '../types';
import { bookService } from '../services/api';
import toast from 'react-hot-toast';
import { Helmet } from 'react-helmet-async';

const LibraryPage: React.FC = () => {
  const [books, setBooks] = useState<Book[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBooks = async () => {
      try {
        setIsLoading(true);
        // Appel sans paramètres pour récupérer tous les livres
        const data = await bookService.getBooks();
        console.log('Livres récupérés:', data);
        setBooks(data);
        setError(null);
      } catch (err) {
        console.error('Erreur lors du chargement des livres:', err);
        setError('Impossible de charger les livres. Veuillez réessayer plus tard.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchBooks();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <>
      {/* SEO Metadata */}
      <Helmet>
        <title>CurioReader - Bibliothèque de Livres Programmation & IA</title>
        <meta name="description" content="Découvrez notre collection de livres techniques sur la programmation et l'intelligence artificielle. Nourrissez votre curiosité avec CurioReader!" />
        <link rel="canonical" href="https://curioreader.com/" />
        <meta name="keywords" content="livres techniques, programmation, intelligence artificielle, ebooks, bibliothèque numérique" />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            "name": "CurioReader - Bibliothèque de Livres Techniques",
            "description": "Collection de livres techniques sur la programmation et l'intelligence artificielle",
            "url": "https://curioreader.com/",
            "numberOfItems": books.length,
            "itemListElement": books.map((book, index) => ({
              "@type": "Book",
              "position": index + 1,
              "url": `https://curioreader.com/books/${book.title.toLowerCase().replace(/[^\w\s]/gi, '').replace(/\s+/g, '-')}`,
              "name": book.title,
              "author": {
                "@type": "Person",
                "name": book.author
              }
            }))
          })}
        </script>
      </Helmet>
      
      <BookLibrary books={books} />
    </>
  );
};

export default LibraryPage;
