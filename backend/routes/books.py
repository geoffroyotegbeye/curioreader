from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from fastapi.responses import JSONResponse
from typing import List, Optional
from bson.objectid import ObjectId
import json

from database.mongodb import get_database
from models.book import BookCreate, BookResponse, BookInDB, BookFile
from utils.auth import get_current_user, get_admin_user
from utils.file_handler import save_cover_image, save_epub_file, delete_file

router = APIRouter(tags=["Books"])

@router.get("/", response_model=List[BookResponse])
async def get_all_books(
    category: Optional[str] = None,
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 100
):
    """Récupérer tous les livres avec filtres optionnels"""
    db = get_database()
    
    # Construire le filtre
    filter_query = {}
    
    if category:
        filter_query["category"] = category
    
    if search:
        filter_query["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"author": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}}
        ]
    
    # Récupérer les livres
    cursor = db.books.find(filter_query).skip(skip).limit(limit)
    books = await cursor.to_list(length=limit)
    
    # Transformer les résultats
    return [
        {
            "id": str(book["_id"]),
            "title": book["title"],
            "author": book["author"],
            "language": book["language"],
            "publisher": book["publisher"],
            "publicationDate": book["publicationDate"],
            "description": book["description"],
            "coverImage": book["coverImage"],
            "category": book["category"],
            "rating": book["rating"],
            "pages": book["pages"],
            "epubUrl": book.get("epubUrl"),
            "readOnlineUrl": book.get("readOnlineUrl")
        } for book in books
    ]

@router.get("/{book_id}", response_model=BookResponse)
async def get_book(book_id: str):
    """Récupérer un livre par son ID"""
    db = get_database()
    
    try:
        book = await db.books.find_one({"_id": ObjectId(book_id)})
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="ID de livre invalide"
        )
    
    if not book:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Livre non trouvé"
        )
    
    # Transformer le résultat
    return {
        "id": str(book["_id"]),
        "title": book["title"],
        "author": book["author"],
        "language": book["language"],
        "publisher": book["publisher"],
        "publicationDate": book["publicationDate"],
        "description": book["description"],
        "coverImage": book["coverImage"],
        "category": book["category"],
        "rating": book["rating"],
        "pages": book["pages"],
        "epubUrl": book.get("epubUrl"),
        "readOnlineUrl": book.get("readOnlineUrl")
    }

@router.post("/", response_model=BookResponse)
async def create_book(
    title: str = Form(...),
    author: str = Form(...),
    language: str = Form(...),
    publisher: str = Form(...),
    publicationDate: str = Form(...),
    description: str = Form(...),
    category: str = Form(...),
    rating: float = Form(...),
    pages: int = Form(...),
    cover_file: UploadFile = File(...),
    epub_file: Optional[UploadFile] = File(None),
    current_user: dict = Depends(get_admin_user)
):
    """Créer un nouveau livre avec upload de fichiers"""
    import logging
    logger = logging.getLogger(__name__)
    
    logger.info(f"Début de la création d'un livre: {title} par {author}")
    logger.info(f"Fichier de couverture reçu: {cover_file.filename}, type: {cover_file.content_type}")
    if epub_file:
        logger.info(f"Fichier EPUB reçu: {epub_file.filename}, type: {epub_file.content_type}")
    
    db = get_database()
    
    # Sauvegarder l'image de couverture
    cover_path = await save_cover_image(cover_file, title)
    
    # Préparer les données du livre
    book_data = {
        "title": title,
        "author": author,
        "language": language,
        "publisher": publisher,
        "publicationDate": publicationDate,
        "description": description,
        "coverImage": cover_path,
        "category": category,
        "rating": rating,
        "pages": pages
    }
    
    # Sauvegarder le fichier EPUB si fourni
    if epub_file:
        epub_info = await save_epub_file(epub_file, title)
        book_data["epubUrl"] = epub_info["epub_url"]
        book_data["readOnlineUrl"] = epub_info["read_online_url"]
    
    # Insérer le livre dans la base de données
    result = await db.books.insert_one(book_data)
    
    # Récupérer le livre créé
    created_book = await db.books.find_one({"_id": result.inserted_id})
    
    return {
        "id": str(created_book["_id"]),
        **created_book
    }

@router.put("/{book_id}", response_model=BookResponse)
async def update_book(
    book_id: str,
    title: str = Form(...),
    author: str = Form(...),
    language: str = Form(...),
    publisher: str = Form(...),
    publicationDate: str = Form(...),
    description: str = Form(...),
    category: str = Form(...),
    rating: float = Form(...),
    pages: int = Form(...),
    cover_file: Optional[UploadFile] = File(None),
    epub_file: Optional[UploadFile] = File(None),
    current_user: dict = Depends(get_admin_user)
):
    """Mettre à jour un livre existant"""
    db = get_database()
    
    # Vérifier si le livre existe
    try:
        existing_book = await db.books.find_one({"_id": ObjectId(book_id)})
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="ID de livre invalide"
        )
    
    if not existing_book:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Livre non trouvé"
        )
    
    # Préparer les données de mise à jour
    update_data = {
        "title": title,
        "author": author,
        "language": language,
        "publisher": publisher,
        "publicationDate": publicationDate,
        "description": description,
        "category": category,
        "rating": rating,
        "pages": pages
    }
    
    # Traiter l'image de couverture si fournie
    if cover_file and cover_file.filename:
        # Supprimer l'ancienne image si elle existe
        if "coverImage" in existing_book:
            delete_file(existing_book["coverImage"])
        
        # Sauvegarder la nouvelle image
        cover_path = await save_cover_image(cover_file, title)
        update_data["coverImage"] = cover_path
    else:
        # Conserver l'image existante
        update_data["coverImage"] = existing_book.get("coverImage", "")
    
    # Traiter le fichier EPUB si fourni
    if epub_file and epub_file.filename:
        # Supprimer l'ancien fichier si il existe
        if "epubUrl" in existing_book:
            delete_file(existing_book["epubUrl"])
        
        # Sauvegarder le nouveau fichier
        epub_info = await save_epub_file(epub_file, title)
        update_data["epubUrl"] = epub_info["epub_url"]
        update_data["readOnlineUrl"] = epub_info["read_online_url"]
    else:
        # Conserver les URLs existantes
        update_data["epubUrl"] = existing_book.get("epubUrl")
        update_data["readOnlineUrl"] = existing_book.get("readOnlineUrl")
    
    # Mettre à jour le livre
    await db.books.update_one(
        {"_id": ObjectId(book_id)},
        {"$set": update_data}
    )
    
    # Récupérer le livre mis à jour
    updated_book = await db.books.find_one({"_id": ObjectId(book_id)})
    
    return {
        "id": str(updated_book["_id"]),
        **updated_book
    }

@router.delete("/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_book(
    book_id: str,
    current_user: dict = Depends(get_admin_user)
):
    """Supprimer un livre"""
    db = get_database()
    
    # Vérifier si le livre existe
    try:
        existing_book = await db.books.find_one({"_id": ObjectId(book_id)})
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="ID de livre invalide"
        )
    
    if not existing_book:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Livre non trouvé"
        )
    
    # Supprimer les fichiers associés
    if "coverImage" in existing_book:
        delete_file(existing_book["coverImage"])
    
    if "epubUrl" in existing_book:
        delete_file(existing_book["epubUrl"])
    
    # Supprimer le livre de la base de données
    await db.books.delete_one({"_id": ObjectId(book_id)})
    
    return None
