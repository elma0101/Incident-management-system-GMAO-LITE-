#!/usr/bin/env python3
"""
Script temporaire pour supprimer une demande d'intervention spécifique
"""

import sys
import os
sys.path.append(os.path.dirname(__file__))

from backend.database import SessionLocal, DemandeInterventionDB

def delete_request(request_id: str):
    """Supprimer une demande d'intervention par ID"""
    db = SessionLocal()
    try:
        # Trouver la demande
        db_request = db.query(DemandeInterventionDB).filter(DemandeInterventionDB.id == request_id).first()
        
        if db_request:
            print(f"Suppression de la demande: {db_request.nom_equipement} - {db_request.anomalie_selectionnee}")
            print(f"ID: {db_request.id}")
            print(f"Créée le: {db_request.created_at}")
            
            # Supprimer
            db.delete(db_request)
            db.commit()
            print("✅ Demande supprimée avec succès!")
            return True
        else:
            print(f"❌ Demande avec l'ID {request_id} introuvable")
            return False
            
    except Exception as e:
        print(f"❌ Erreur lors de la suppression: {e}")
        db.rollback()
        return False
    finally:
        db.close()

if __name__ == "__main__":
    # Supprimer la demande la plus ancienne pour la chaudière BO-01
    request_id = "8e88d285-3242-4d25-ba55-95882042c7f1"
    delete_request(request_id)