// src/pages/ListeEquipementsPage.js (VERSION AMÉLIORÉE)
import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom'; // Import du composant Link
import { getAllEquipements } from '../api/equipementsApi';
import { 
  Card, 
  CardContent, 
  Typography, 
  CircularProgress, 
  Alert, 
  Button, 
  Box, 
  List, 
  ListItem, 
  ListItemIcon, 
  ListItemText,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem
} from '@mui/material';

const ListeEquipementsPage = () => {
  const [equipements, setEquipements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchTerm, setSearchTerm] = useState(''); // Pour le texte de recherche
  const [selectedType, setSelectedType] = useState(''); // Pour le type IFC sélectionné

  // Créer la liste des types IFC uniques à partir des équipements
  const ifcTypes = useMemo(() => {
    const uniqueTypes = [...new Set(equipements.map(eq => eq.type_ifc))];
    return ['', ...uniqueTypes]; // Ajouter une option vide pour "Tous les types"
  }, [equipements]);

  const filteredEquipements = useMemo(() => {
    return equipements
        .filter(equipement => {
            // Filtre par le terme de recherche (insensible à la casse)
            return equipement.nom_equipement.toLowerCase().includes(searchTerm.toLowerCase());
        })
        .filter(equipement => {
            // Filtre par le type IFC (si un type est sélectionné)
            if (selectedType === '') {
                return true; // Si aucun type n'est sélectionné, on garde tout
            }
            return equipement.type_ifc === selectedType;
        });
   }, [equipements, searchTerm, selectedType]); // Dépendances du useMemo

  useEffect(() => {
    const fetchEquipements = async () => {
      try {
        setLoading(true);
        const data = await getAllEquipements();
        setEquipements(data);
        setError(null);
      } catch (err) {
        setError(err.message);
        setEquipements([]);
      } finally {
        setLoading(false);
      }
    };
    fetchEquipements();
  }, []);

  if (loading) return <CircularProgress />;
  if (error) return <Alert severity="error">Erreur : {error}</Alert>;

  return (
    <div>
        <Typography variant="h5" component="h2" gutterBottom>
            Liste des Équipements Techniques
        </Typography>

        {/* NOUVELLE SECTION : LES FILTRES */}
        <Box sx={{ display: 'flex', gap: 2, mb: 4 }}>
            <TextField
                label="Rechercher par nom"
                variant="outlined"
                fullWidth
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
            <FormControl sx={{ minWidth: 200 }}>
                <InputLabel>Filtrer par type</InputLabel>
                <Select
                    value={selectedType}
                    label="Filtrer par type"
                    onChange={(e) => setSelectedType(e.target.value)}
                >
                    {ifcTypes.map(type => (
                        <MenuItem key={type} value={type}>
                            {type === '' ? <em>Tous les types</em> : type}
                        </MenuItem>
                    ))}
                </Select>
            </FormControl>
        </Box>

        <List>
            {/* IMPORTANT : On mappe maintenant sur la liste FILTRÉE ! */}
            {filteredEquipements.map((equipement) => (
                <ListItem 
                    component={Link} 
                    to={`/equipements/${equipement.guid}`} 
                    key={equipement.guid}
                    sx={{ 
                      cursor: 'pointer',
                      '&:hover': {
                        backgroundColor: 'action.hover'
                      }
                    }}
                >
                    <ListItemText 
                        primary={equipement.nom_equipement} 
                        secondary={`Local: ${equipement.parent_geo.nom} | Type: ${equipement.type_ifc}`} 
                    />
                </ListItem>
            ))}
        </List>
        
        {/* Afficher un message si aucun résultat ne correspond aux filtres */}
        {filteredEquipements.length === 0 && !loading && (
            <Typography sx={{ mt: 2 }}>
                Aucun équipement ne correspond à vos critères de recherche.
            </Typography>
        )}
    </div>
  );
};

export default ListeEquipementsPage;