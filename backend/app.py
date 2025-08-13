from fastapi import FastAPI, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
import os
import time
from dotenv import load_dotenv

from routes import books, users, auth, reader, seo
from database.mongodb import connect_to_mongo, close_mongo_connection

# Charger les variables d'environnement
load_dotenv()

# Créer les dossiers nécessaires s'ils n'existent pas
os.makedirs("uploads/books", exist_ok=True)
os.makedirs("uploads/covers", exist_ok=True)

app = FastAPI(
    title="CurioReader API",
    description="API pour la gestion de livres techniques et scientifiques",
    version="1.0.0"
)

# Configuration CORS pour permettre les requêtes du frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # URL du frontend Vite
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Middleware pour logger les requêtes
@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    response.headers["X-Process-Time"] = str(process_time)
    print(f"[{request.method}] {request.url.path} - {process_time:.4f}s")
    return response

# Événements de démarrage et d'arrêt pour la connexion MongoDB
app.add_event_handler("startup", connect_to_mongo)
app.add_event_handler("shutdown", close_mongo_connection)

# Inclure les routes
app.include_router(auth.router, prefix="/api", tags=["Authentication"])
app.include_router(users.router, prefix="/api/users", tags=["Users"])
app.include_router(books.router, prefix="/api/books", tags=["Books"])
app.include_router(reader.router, prefix="/reader", tags=["Reader"])
app.include_router(seo.router, tags=["SEO"])

# Monter les dossiers statiques pour accéder aux fichiers uploadés
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

@app.get("/")
async def root():
    return {"message": "Bienvenue sur l'API CurioReader", "version": "1.0.0"}

@app.get("/api/health")
async def health_check():
    return {"status": "ok", "timestamp": time.time()}

if __name__ == "__main__":
    import uvicorn
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("app:app", host=host, port=port, reload=True)
