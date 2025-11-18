// Mock API for equipements - Legacy support
// This file provides mock data and functions for the legacy equipment pages

// Mock equipment data
const mockEquipements = [
  {
    guid: "eq-001",
    nom_equipement: "CCTV Fisheye Camera (111)",
    type_ifc: "IfcSecurityDevice",
    parent_geo: {
      nom: "Building 1",
      etage: "Ground Floor"
    },
    anomalies_possibles: [
      "Câble défectueux",
      "Objectif sale",
      "Problème de connectivité réseau",
      "Alimentation défaillante",
      "Image floue"
    ]
  },
  {
    guid: "eq-002", 
    nom_equipement: "Machine Assembly Line 1",
    type_ifc: "IfcMachine",
    parent_geo: {
      nom: "Workshop 1",
      etage: "First Floor"
    },
    anomalies_possibles: [
      "Vibrations anormales",
      "Surchauffe",
      "Bruit excessif",
      "Arrêt inattendu",
      "Problème de calibrage"
    ]
  },
  {
    guid: "eq-003",
    nom_equipement: "HVAC Unit North Wing",
    type_ifc: "IfcHvacUnit", 
    parent_geo: {
      nom: "Building 2",
      etage: "Roof"
    },
    anomalies_possibles: [
      "Filtre encrassé",
      "Fuite de réfrigérant",
      "Ventilateur défaillant",
      "Thermostat défectueux",
      "Conduits obstrués"
    ]
  },
  {
    guid: "eq-004",
    nom_equipement: "Fire Safety Panel",
    type_ifc: "IfcFireSafetyDevice",
    parent_geo: {
      nom: "Building 1", 
      etage: "Ground Floor"
    },
    anomalies_possibles: [
      "Alarme défectueuse",
      "Détecteur de fumée sale",
      "Batterie faible",
      "Problème de communication",
      "Faux positifs"
    ]
  }
];

// Simulate API delay
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Get all equipements
export const getAllEquipements = async () => {
  await delay(500); // Simulate network delay
  return mockEquipements;
};

// Get equipement by GUID
export const getEquipementByGuid = async (guid) => {
  await delay(300); // Simulate network delay
  
  const equipement = mockEquipements.find(eq => eq.guid === guid);
  
  if (!equipement) {
    throw new Error(`Équipement avec GUID ${guid} non trouvé`);
  }
  
  return equipement;
};

// Submit DI (Demande d'Intervention)
export const submitDI = async (formData) => {
  await delay(800); // Simulate network delay
  
  // Simulate random success/failure for demo purposes
  const success = Math.random() > 0.1; // 90% success rate
  
  if (!success) {
    throw new Error("Erreur de communication avec le serveur");
  }
  
  // Return mock response
  return {
    success: true,
    id: `DI-${Date.now()}`,
    message: "Demande d'intervention créée avec succès",
    data: {
      ...formData,
      status: "En attente",
      created_at: new Date().toISOString(),
      priority: formData.anomalie_selectionnee?.includes("urgent") ? "Haute" : "Normale"
    }
  };
};