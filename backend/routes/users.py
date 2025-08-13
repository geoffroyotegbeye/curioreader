from fastapi import APIRouter, Depends, HTTPException, status
from typing import List
from bson.objectid import ObjectId

from database.mongodb import get_database
from models.user import UserResponse, UserCreate
from utils.auth import get_current_user, get_admin_user, get_password_hash

router = APIRouter(tags=["Users"])

@router.get("/", response_model=List[UserResponse])
async def get_all_users(current_user: dict = Depends(get_admin_user)):
    """Récupérer tous les utilisateurs (admin uniquement)"""
    db = get_database()
    
    users = await db.users.find().to_list(length=100)
    
    return [
        {
            "id": str(user["_id"]),
            "email": user["email"],
            "name": user["name"],
            "isAdmin": user["isAdmin"]
        } for user in users
    ]

@router.get("/me", response_model=UserResponse)
async def get_current_user_info(current_user: dict = Depends(get_current_user)):
    """Récupérer les informations de l'utilisateur connecté"""
    return {
        "id": str(current_user["_id"]),
        "email": current_user["email"],
        "name": current_user["name"],
        "isAdmin": current_user["isAdmin"]
    }

@router.get("/{user_id}", response_model=UserResponse)
async def get_user(user_id: str, current_user: dict = Depends(get_admin_user)):
    """Récupérer un utilisateur par son ID (admin uniquement)"""
    db = get_database()
    
    try:
        user = await db.users.find_one({"_id": ObjectId(user_id)})
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="ID d'utilisateur invalide"
        )
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur non trouvé"
        )
    
    return {
        "id": str(user["_id"]),
        "email": user["email"],
        "name": user["name"],
        "isAdmin": user["isAdmin"]
    }

@router.put("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: str,
    user_data: UserCreate,
    current_user: dict = Depends(get_admin_user)
):
    """Mettre à jour un utilisateur (admin uniquement)"""
    db = get_database()
    
    # Vérifier si l'utilisateur existe
    try:
        existing_user = await db.users.find_one({"_id": ObjectId(user_id)})
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="ID d'utilisateur invalide"
        )
    
    if not existing_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur non trouvé"
        )
    
    # Vérifier si l'email est déjà utilisé par un autre utilisateur
    if user_data.email != existing_user["email"]:
        email_exists = await db.users.find_one({
            "email": user_data.email,
            "_id": {"$ne": ObjectId(user_id)}
        })
        
        if email_exists:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cet email est déjà utilisé par un autre utilisateur"
            )
    
    # Préparer les données de mise à jour
    update_data = {
        "email": user_data.email,
        "name": user_data.name,
        "isAdmin": user_data.isAdmin
    }
    
    # Mettre à jour le mot de passe si fourni
    if user_data.password:
        update_data["hashed_password"] = get_password_hash(user_data.password)
    
    # Mettre à jour l'utilisateur
    await db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$set": update_data}
    )
    
    # Récupérer l'utilisateur mis à jour
    updated_user = await db.users.find_one({"_id": ObjectId(user_id)})
    
    return {
        "id": str(updated_user["_id"]),
        "email": updated_user["email"],
        "name": updated_user["name"],
        "isAdmin": updated_user["isAdmin"]
    }

@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(
    user_id: str,
    current_user: dict = Depends(get_admin_user)
):
    """Supprimer un utilisateur (admin uniquement)"""
    db = get_database()
    
    # Vérifier si l'utilisateur existe
    try:
        existing_user = await db.users.find_one({"_id": ObjectId(user_id)})
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="ID d'utilisateur invalide"
        )
    
    if not existing_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur non trouvé"
        )
    
    # Empêcher la suppression de son propre compte
    if str(existing_user["_id"]) == str(current_user["_id"]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Vous ne pouvez pas supprimer votre propre compte"
        )
    
    # Supprimer l'utilisateur
    await db.users.delete_one({"_id": ObjectId(user_id)})
    
    return None
