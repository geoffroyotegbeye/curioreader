import os
import shutil
import uuid
from fastapi import UploadFile, HTTPException
from pathlib import Path
from PIL import Image
import ebooklib
from ebooklib import epub

# Chemins pour les uploads
UPLOAD_DIR = Path("uploads")
COVERS_DIR = UPLOAD_DIR / "covers"
BOOKS_DIR = UPLOAD_DIR / "books"

# Créer les dossiers s'ils n'existent pas
COVERS_DIR.mkdir(parents=True, exist_ok=True)
BOOKS_DIR.mkdir(parents=True, exist_ok=True)

# Extensions autorisées
ALLOWED_COVER_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_BOOK_EXTENSIONS = {".epub"}

def validate_cover_file(file: UploadFile) -> bool:
    """Valider le fichier image de couverture"""
    # Vérifier l'extension
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_COVER_EXTENSIONS:
        return False
    
    # Vérifier le type MIME
    content_type = file.content_type
    if not content_type.startswith("image/"):
        return False
    
    return True

def validate_epub_file(file: UploadFile) -> bool:
    """Valider le fichier EPUB"""
    # Vérifier l'extension
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_BOOK_EXTENSIONS:
        return False
    
    # Vérifier le type MIME
    content_type = file.content_type
    if content_type != "application/epub+zip":
        # Certains serveurs peuvent envoyer un type MIME différent
        if not (content_type == "application/octet-stream" and ext == ".epub"):
            return False
    
    return True

async def save_cover_image(file: UploadFile, book_title: str) -> str:
    """Sauvegarder l'image de couverture et retourner le chemin"""
    if not validate_cover_file(file):
        raise HTTPException(status_code=400, detail="Format d'image non valide. Utilisez JPG, PNG ou WebP.")
    
    # Créer un nom de fichier unique basé sur le titre du livre
    safe_title = book_title.lower().replace(" ", "-")
    unique_filename = f"{safe_title}-{uuid.uuid4().hex[:8]}"
    ext = os.path.splitext(file.filename)[1].lower()
    filename = f"{unique_filename}{ext}"
    
    file_path = COVERS_DIR / filename
    
    # Sauvegarder le fichier
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Optimiser l'image (redimensionner si nécessaire)
    try:
        with Image.open(file_path) as img:
            # Redimensionner si l'image est trop grande
            if max(img.size) > 1200:
                img.thumbnail((1200, 1200))
                img.save(file_path)
    except Exception:
        # Si l'optimisation échoue, continuer avec l'image originale
        pass
    
    # Retourner le chemin relatif pour l'accès via l'API
    return f"/uploads/covers/{filename}"

async def save_epub_file(file: UploadFile, book_title: str) -> dict:
    """Sauvegarder le fichier EPUB et retourner les informations"""
    if not validate_epub_file(file):
        raise HTTPException(status_code=400, detail="Format de livre non valide. Utilisez EPUB.")
    
    # Créer un nom de fichier unique basé sur le titre du livre
    safe_title = book_title.lower().replace(" ", "-")
    unique_filename = f"{safe_title}-{uuid.uuid4().hex[:8]}.epub"
    
    file_path = BOOKS_DIR / unique_filename
    
    # Sauvegarder le fichier
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Obtenir la taille du fichier
    file_size = os.path.getsize(file_path)
    
    # Retourner les informations du fichier
    return {
        "epub_url": f"/uploads/books/{unique_filename}",
        "read_online_url": f"/reader/{safe_title}",
        "file_size": file_size
    }

def delete_file(file_path: str) -> bool:
    """Supprimer un fichier"""
    # Vérifier que le chemin est dans le dossier uploads
    if not file_path.startswith("/uploads/"):
        return False
    
    # Convertir le chemin relatif en chemin absolu
    abs_path = Path(file_path.lstrip("/"))
    
    if abs_path.exists():
        os.remove(abs_path)
        return True
    
    return False
