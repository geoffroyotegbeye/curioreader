from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from datetime import timedelta
from bson.objectid import ObjectId

from database.mongodb import get_database
from models.user import UserCreate, UserResponse, Token, AdminLogin
from utils.auth import (
    verify_password, get_password_hash, create_access_token, 
    ACCESS_TOKEN_EXPIRE_MINUTES, verify_admin_password
)

router = APIRouter(tags=["Authentication"])

@router.post("/auth/register", response_model=UserResponse)
async def register_user(user: UserCreate):
    """Créer un nouvel utilisateur"""
    db = get_database()
    
    # Vérifier si l'email existe déjà
    existing_user = await db.users.find_one({"email": user.email})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Un utilisateur avec cet email existe déjà"
        )
    
    # Créer le nouvel utilisateur
    hashed_password = get_password_hash(user.password)
    new_user = {
        "email": user.email,
        "name": user.name,
        "hashed_password": hashed_password,
        "isAdmin": user.isAdmin
    }
    
    result = await db.users.insert_one(new_user)
    
    # Récupérer l'utilisateur créé
    created_user = await db.users.find_one({"_id": result.inserted_id})
    
    return {
        "id": str(created_user["_id"]),
        "email": created_user["email"],
        "name": created_user["name"],
        "isAdmin": created_user["isAdmin"]
    }

@router.post("/auth/token", response_model=Token)
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends()):
    """Obtenir un token d'accès"""
    db = get_database()
    
    # Rechercher l'utilisateur
    user = await db.users.find_one({"email": form_data.username})
    
    if not user or not verify_password(form_data.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email ou mot de passe incorrect",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Créer le token d'accès
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["email"], "user_id": str(user["_id"])},
        expires_delta=access_token_expires
    )
    
    return {"access_token": access_token, "token_type": "bearer"}

@router.post("/auth/admin-login", response_model=Token)
async def admin_login(login_data: AdminLogin):
    """Connexion simplifiée pour l'administrateur"""
    import logging
    logger = logging.getLogger(__name__)
    
    logger.info(f"Tentative de connexion admin avec mot de passe: {login_data.password}")
    
    # Vérifier le mot de passe admin
    if not verify_admin_password(login_data.password):
        logger.error("Mot de passe administrateur incorrect")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Mot de passe administrateur incorrect"
        )
    
    logger.info("Mot de passe admin valide, génération du token")
    
    # Créer un token d'accès pour l'admin
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": "admin@techbooks.com", "user_id": "admin", "isAdmin": True},
        expires_delta=access_token_expires
    )
    
    logger.info(f"Token admin généré avec succès: {access_token[:20]}...")
    
    return {"access_token": access_token, "token_type": "bearer"}
