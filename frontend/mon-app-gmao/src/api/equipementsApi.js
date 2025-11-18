// src/api/equipementsApi.js

const API_BASE_URL = "http://127.0.0.1:8000/api/v1"; // L'URL de notre backend

export const getAllEquipements = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/equipements`);
    if (!response.ok) {
      throw new Error("La réponse du réseau n'était pas ok");
    }
    return await response.json();
  } catch (error) {
    console.error("Erreur lors de la récupération des équipements:", error);
    throw error; // On propage l'erreur pour que le composant puisse la gérer
  }
};


export const getEquipementByGuid = async (guid) => {
    try {
        const response = await fetch(`${API_BASE_URL}/equipements/${guid}`);
        if (!response.ok) {
            if(response.status === 404){
                throw new Error("Équipement non trouvé");
            }
            throw new Error("La réponse du réseau n'était pas ok");
        }
        return await response.json();
    } catch (error) {
        console.error(`Erreur lors de la récupération de l'équipement ${guid}:`, error);
        throw error;
    }
};


export const submitDI = async (diData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/demandes-intervention`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(diData),
    });
    if (!response.ok) {
      throw new Error("Erreur lors de la soumission de la DI.");
    }
    return await response.json();
  } catch (error) {
    console.error("Erreur dans submitDI:", error);
    throw error;
  }
};