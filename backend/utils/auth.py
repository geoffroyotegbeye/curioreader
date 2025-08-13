from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
import os
from dotenv import load_dotenv

from models.user import TokenData

# Charger les variables d'environnement
load_dotenv()

# Configuration JWT
SECRET_KEY = os.getenv("SECRET_KEY", "votre_cle_secrete_a_changer_en_production")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))

# Configuration de la sécurité des mots de passe
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/token")

def verify_password(plain_password, hashed_password):
    """Vérifier si le mot de passe en clair correspond au hash"""
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    """Générer un hash pour un mot de passe"""
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    """Créer un token JWT"""
    to_encode = data.copy()
    
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    
    return encoded_jwt

async def get_current_user(token: str = Depends(oauth2_scheme)):
    """Obtenir l'utilisateur actuel à partir du token JWT"""
    from database.mongodb import get_database
    import logging
    
    # Configuration du logging
    logging.basicConfig(level=logging.INFO)
    logger = logging.getLogger(__name__)
    
    logger.info(f"Token reçu: {token[:20]}...")
    
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Identifiants invalides",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    try:
        logger.info("Décodage du token JWT...")
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        logger.info(f"Token décodé avec succès: {payload}")
        
        email: str = payload.get("sub")
        user_id: str = payload.get("user_id")
        
        logger.info(f"Email extrait du token: {email}")
        
        if email is None:
            logger.error("Email non trouvé dans le token")
            raise credentials_exception
            
        token_data = TokenData(email=email, user_id=user_id)
    except JWTError:
        raise credentials_exception
        
    # Cas spécial pour l'administrateur
    if token_data.email == "admin@techbooks.com" and payload.get("isAdmin") == True:
        logger.info("Authentification admin spéciale détectée")
        return {
            "_id": "admin",
            "email": "admin@techbooks.com",
            "name": "Administrateur",
            "isAdmin": True
        }
    
    # Recherche normale dans la base de données pour les autres utilisateurs
    db = get_database()
    user = await db.users.find_one({"email": token_data.email})
    
    if user is None:
        logger.error(f"Utilisateur {token_data.email} non trouvé dans la base de données")
        raise credentials_exception
        
    return user

async def get_admin_user(current_user = Depends(get_current_user)):
    """Vérifier si l'utilisateur est un administrateur"""
    import logging
    logger = logging.getLogger(__name__)
    
    logger.info(f"Vérification des droits admin pour l'utilisateur: {current_user}")
    
    if not current_user.get("isAdmin"):
        logger.error(f"L'utilisateur n'a pas les droits admin: {current_user}")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Vous n'avez pas les permissions nécessaires"
        )
    
    logger.info("Utilisateur admin authentifié avec succès")
    return current_user

# Fonction pour vérifier le mot de passe administrateur simple
# À utiliser uniquement pour la démo, à remplacer par une vraie authentification en production
ADMIN_PASSWORD = "admin123"  # À changer en production

def verify_admin_password(password: str) -> bool:
    """Vérifier si le mot de passe administrateur est correct"""
    return password == ADMIN_PASSWORD
