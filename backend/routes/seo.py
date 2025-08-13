from fastapi import APIRouter, Request, Response
from datetime import datetime
from database.mongodb import db
import xml.etree.ElementTree as ET
from xml.dom import minidom
import os
from fastapi.responses import FileResponse

router = APIRouter()

@router.get("/sitemap.xml", response_class=Response)
async def generate_sitemap(request: Request):
    """
    Génère dynamiquement un sitemap.xml à partir des livres dans la base de données
    """
    # Créer la structure XML de base
    urlset = ET.Element("urlset")
    urlset.set("xmlns", "http://www.sitemaps.org/schemas/sitemap/0.9")  
    
    # URL de base du site
    base_url = str(request.base_url).rstrip('/')
    today = datetime.now().strftime("%Y-%m-%d")
    
    # Ajouter la page d'accueil
    home_url = ET.SubElement(urlset, "url")
    ET.SubElement(home_url, "loc").text = base_url
    ET.SubElement(home_url, "lastmod").text = today
    ET.SubElement(home_url, "changefreq").text = "weekly"
    ET.SubElement(home_url, "priority").text = "1.0"
    
    # Récupérer tous les livres
    books = await db["books"].find().to_list(1000)
    
    # Ajouter une URL pour chaque livre
    for book in books:
        # Créer un slug à partir du titre
        slug = book["title"].lower().replace(" ", "-").replace("'", "").replace('"', "")
        book_url = ET.SubElement(urlset, "url")
        ET.SubElement(book_url, "loc").text = f"{base_url}/books/{slug}"
        ET.SubElement(book_url, "lastmod").text = today
        ET.SubElement(book_url, "changefreq").text = "monthly"
        ET.SubElement(book_url, "priority").text = "0.8"
    
    # Convertir l'arbre XML en chaîne et formater
    xml_str = ET.tostring(urlset, encoding="utf-8")
    pretty_xml = minidom.parseString(xml_str).toprettyxml(indent="  ")
    
    # Retourner le sitemap XML
    return Response(content=pretty_xml, media_type="application/xml")

@router.get("/robots.txt", response_class=Response)
async def get_robots(request: Request):
    """
    Génère dynamiquement un fichier robots.txt
    """
    base_url = str(request.base_url).rstrip('/')
    robots_content = f"""User-agent: *
Allow: /
Sitemap: {base_url}/sitemap.xml

# Permettre à tous les robots d'indexer le site
User-agent: *
Disallow:

# Permettre à Google de tout indexer
User-agent: Googlebot
Allow: /

# Permettre à Bing de tout indexer
User-agent: Bingbot
Allow: /
"""
    return Response(content=robots_content, media_type="text/plain")
