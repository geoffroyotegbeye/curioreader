from motor.motor_asyncio import AsyncIOMotorClient
from pymongo.errors import ConnectionFailure
import os
from dotenv import load_dotenv

# Charger les variables d'environnement
load_dotenv()

# Configuration MongoDB
MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
MONGODB_DB = os.getenv("MONGODB_DB", "techbooks")

# Variable globale pour le client MongoDB
client = None
db = None

async def connect_to_mongo():
    """Établir la connexion à MongoDB au démarrage de l'application"""
    global client, db
    try:
        client = AsyncIOMotorClient(MONGODB_URL)
        # Vérifier la connexion
        await client.admin.command('ping')
        db = client[MONGODB_DB]
        print(f"Connecté à MongoDB: {MONGODB_URL}, base de données: {MONGODB_DB}")
        
        # Créer les index nécessaires
        await db.users.create_index("email", unique=True)
        await db.books.create_index("title")
        
    except ConnectionFailure:
        print("Échec de la connexion à MongoDB")
        raise

async def close_mongo_connection():
    """Fermer la connexion à MongoDB à l'arrêt de l'application"""
    global client
    if client:
        client.close()
        print("Connexion MongoDB fermée")

def get_database():
    """Fonction pour obtenir l'instance de la base de données"""
    return db
