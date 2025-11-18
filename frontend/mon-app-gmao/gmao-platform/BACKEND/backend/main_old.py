# main.py
import json
from fastapi import FastAPI, HTTPException, UploadFile, File
# NOUVEL IMPORT : On importe le middleware CORS
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
from uuid import uuid4

# 1. Créer une instance de l'application FastAPI
app = FastAPI()

# 2. Définir les "origines" autorisées (notre liste d'invités)
# C'est l'adresse de notre application React
origins = [
    "*",
]

# 3. Ajouter le middleware CORS à notre application
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,  # Autorise les origines spécifiées
    allow_credentials=True, # Autorise les cookies (pas nécessaire ici mais bonne pratique)
    allow_methods=["*"],    # Autorise toutes les méthodes (GET, POST, etc.)
    allow_headers=["*"],    # Autorise tous les en-têtes
)



# Le reste de votre code reste identique
def load_mock_data():
    try:
        with open("../data/mock_data.json", "r", encoding="utf-8") as file:
            return json.load(file)
    except FileNotFoundError:
        return []

equipements_data = load_mock_data()


class DemandeIntervention(BaseModel):
    guid: str
    nom_equipement: str
    anomalie_selectionnee: str
    description_supplementaire: str
    date_creation: str
    media_urls: List[str] = []

class DemandeInterventionResponse(DemandeIntervention):
    id: str
    status: str = "submitted"


@app.get("/")
def read_root():
    return {"message": "Bienvenue sur l'API de la plateforme BIM-GMAO"}

@app.get("/api/v1/equipements")
def get_all_equipements():
    return equipements_data

@app.get("/api/v1/equipements/{guid}")
def get_equipement_by_guid(guid: str):
    for equipement in equipements_data:
        if equipement["guid"] == guid:
            return equipement
    raise HTTPException(status_code=404, detail="Équipement non trouvé")
    
    
@app.get("/api/v1/anomalies/by-guid/{guid}")
def get_anomalies_for_equipment(guid: str):
    equipement = get_equipement_by_guid(guid)
    return equipement.get("anomalies_possibles", [])

# In-memory store for submitted requests (simple mock persistence)
requests_db: List[DemandeInterventionResponse] = []

@app.post("/api/v1/demandes-intervention")
def create_di(demande: DemandeIntervention):
    """
    Reçoit les données d'un formulaire de DI, les valide et les traite.
    Pour l'instant, on se contente de les afficher dans la console du serveur.
    """
    print("🎉 Nouvelle Demande d'Intervention reçue !")
    print(f"  Équipement: {demande.nom_equipement} (GUID: {demande.guid})")
    print(f"  Anomalie: {demande.anomalie_selectionnee}")
    print(f"  Description: {demande.description_supplementaire}")
    print(f"  Date: {demande.date_creation}")
    print(f"  Médias: {len(demande.media_urls)} fichier(s)")
    for i, url in enumerate(demande.media_urls):
        print(f"    - Media {i+1}: {url}")
    
    # Dans le futur, c'est ici qu'on appellerait l'API de Coswin.
    
    created = DemandeInterventionResponse(id=str(uuid4()), **demande.dict())
    requests_db.append(created)
    return {"status": "succès", "message": "Demande d'intervention reçue et traitée.", "data": created}

@app.get("/api/v1/requests/mine")
def list_my_requests():
    return requests_db

@app.get("/api/v1/requests/{req_id}")
def get_request(req_id: str):
    for r in requests_db:
        if r.id == req_id:
            return r
    raise HTTPException(status_code=404, detail="Demande introuvable")

@app.post("/api/v1/media/upload")
async def upload_media(file: UploadFile = File(...)):
    print(f"📷 Media upload received: {file.filename} ({file.content_type})")
    # Mock: we do not persist file, just return a fake URL
    # In production, you'd save the file and return the actual URL
    mock_url = f"https://api.example.com/media/{uuid4()}-{file.filename}"
    print(f"📷 Returning mock URL: {mock_url}")
    return {"url": mock_url}
