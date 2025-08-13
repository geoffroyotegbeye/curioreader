export interface Book {
  id: string;
  _id?: string; // Pour la compatibilité avec MongoDB
  title: string;
  author: string;
  language: string;
  publisher: string;
  publicationDate: string;
  description: string;
  coverImage: string;
  coverUrl?: string; // Alias pour coverImage, pour la compatibilité avec le SEO
  category: 'Programming' | 'AI/ML' | 'Data Science' | 'Web Development' | 'Mobile Development';
  epubUrl?: string;
  readOnlineUrl?: string;
  rating: number;
  pages: number;
  publishedDate?: string; // Alias pour publicationDate, pour la compatibilité avec le SEO
  slug?: string; // URL slug pour le livre
  keywords?: string[]; // Mots-clés pour le SEO
}

export interface User {
  id: string;
  name: string;
  email: string;
  isAdmin: boolean;
}