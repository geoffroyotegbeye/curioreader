from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import HTMLResponse
import os
from pathlib import Path
from database.mongodb import get_database
from utils.auth import get_current_user
from bson import ObjectId

router = APIRouter()

# Chemin vers le dossier des fichiers EPUB
EPUB_DIR = Path("uploads/epubs")

@router.get("/{book_slug}", response_class=HTMLResponse)
async def read_book(book_slug: str):
    """
    Affiche le lecteur EPUB pour un livre spécifique
    """
    # Récupérer le livre à partir du slug
    db = get_database()
    book = None
    
    # Chercher le livre par son slug (titre formaté)
    books = await db.books.find({}).to_list(length=None)
    for b in books:
        # Créer un slug à partir du titre du livre
        safe_title = b["title"].lower().replace(" ", "-")
        if safe_title == book_slug:
            book = b
            break
    
    if not book:
        raise HTTPException(status_code=404, detail="Livre non trouvé")
    
    # Récupérer le chemin du fichier EPUB
    epub_path = book.get("epubUrl", "")
    if not epub_path:
        raise HTTPException(status_code=404, detail="Fichier EPUB non disponible pour ce livre")
    
    # Enlever le préfixe du chemin
    if epub_path.startswith("/"):
        epub_path = epub_path[1:]
    
    # Construire le HTML pour le lecteur EPUB.js
    reader_html = f"""
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Lecture - {book["title"]}</title>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.1.5/jszip.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/epubjs/dist/epub.min.js"></script>
    <style>
        body {{
            margin: 0;
            padding: 0;
            font-family: 'Georgia', serif;
            background-color: #f7f3e9;
            overflow: hidden;
        }}
        #viewer {{
            width: 100vw;
            height: 100vh;
            overflow: hidden;
            padding-top: 60px; 
            padding-bottom: 60px; 
            box-sizing: border-box;
        }}
        .title-bar {{
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            background: rgba(255, 255, 255, 0.95);
            padding: 8px 20px;
            text-align: center;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            z-index: 10;
            transition: transform 0.3s;
            height: 50px;
        }}
        .title-bar.hidden {{
            transform: translateY(-100%);
        }}
        .title-bar h1 {{
            margin: 0;
            font-size: 16px;
            font-weight: bold;
            color: #333;
        }}
        .title-bar p {{
            margin: 3px 0 0;
            font-size: 13px;
            color: #666;
        }}
        /* Boutons latéraux */
        .nav-btn {{
            position: fixed;
            top: 0;
            bottom: 0;
            width: 15%;
            background: transparent;
            border: none;
            cursor: pointer;
            z-index: 5;
            transition: background 0.2s;
        }}
        .nav-btn:hover {{
            background: rgba(0,0,0,0.05);
        }}
        #prev-btn {{
            left: 0;
        }}
        #next-btn {{
            right: 0;
        }}
        /* Contrôles flottants */
        #controls {{
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            z-index: 10;
            display: flex;
            gap: 15px;
            background: rgba(255, 255, 255, 0.9);
            padding: 8px 16px;
            border-radius: 25px;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.15);
            height: 40px;
        }}
        button {{
            background-color: #4a6cf7;
            color: white;
            border: none;
            padding: 6px 14px;
            border-radius: 20px;
            cursor: pointer;
            font-size: 13px;
            font-weight: 500;
        }}
        button:hover {{
            background-color: #3a5cd7;
        }}
    </style>
</head>
<body>
    <div class="title-bar" id="title-bar">
        <h1>{book["title"]}</h1>
        <p>par {book["author"]}</p>
    </div>

    <!-- Zones cliquables invisibles pour navigation -->
    <button id="prev-btn" class="nav-btn"></button>
    <button id="next-btn" class="nav-btn"></button>

    <div id="viewer"></div>

    <!-- Contrôles flottants -->
    <div id="controls">
        <button id="prev">◀ Précédent</button>
        <button id="next">Suivant ▶</button>
    </div>

    <script>
        // Identifiant unique pour ce livre (utiliser le slug)
        const bookId = '{book_slug}';
        const storageKey = 'epub-position-' + bookId;
        
        // Charger le livre
        const epubPath = "http://localhost:8000/{epub_path}";
        const book = ePub(epubPath);
        const rendition = book.renderTo("viewer", {{
            width: "100%",
            height: "100%",
            spread: "auto"
        }});
        
        // Récupérer la position sauvegardée si elle existe
        let savedPosition = localStorage.getItem(storageKey);
        
        // Afficher le livre à la position sauvegardée ou au début
        if (savedPosition) {{
            try {{
                savedPosition = JSON.parse(savedPosition);
                rendition.display(savedPosition.cfi);
                console.log('Position restaurée:', savedPosition.cfi);
            }} catch (e) {{
                console.error('Erreur lors de la restauration de la position:', e);
                rendition.display();
            }}
        }} else {{
            rendition.display();
        }}
        
        // Sauvegarder la position à chaque changement de page
        rendition.on('relocated', function(location) {{
            // Sauvegarder la position actuelle
            const position = {{
                cfi: location.start.cfi,
                href: location.start.href,
                percentage: book.locations.percentageFromCfi(location.start.cfi)
            }};
            
            localStorage.setItem(storageKey, JSON.stringify(position));
            console.log('Position sauvegardée:', position.cfi, 'Progression:', Math.round(position.percentage * 100) + '%');
        }});

        // Boutons
        document.getElementById("prev").onclick = () => rendition.prev();
        document.getElementById("next").onclick = () => rendition.next();
        document.getElementById("prev-btn").onclick = () => rendition.prev();
        document.getElementById("next-btn").onclick = () => rendition.next();

        // Navigation clavier
        document.addEventListener("keyup", e => {{
            if (e.key === "ArrowLeft") rendition.prev();
            if (e.key === "ArrowRight") rendition.next();
        }});

        // Cacher/afficher la barre de titre au scroll
        let titleBar = document.getElementById("title-bar");
        let timeout;
        document.addEventListener("mousemove", () => {{
            titleBar.classList.remove("hidden");
            clearTimeout(timeout);
            timeout = setTimeout(() => titleBar.classList.add("hidden"), 2000);
        }});
    </script>
</body>
</html>
"""

    
    return reader_html