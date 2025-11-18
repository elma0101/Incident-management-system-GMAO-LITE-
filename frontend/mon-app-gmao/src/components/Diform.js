// src/components/DI_Form.js
import React, { useState } from 'react';
import {
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Box,
  Typography
} from '@mui/material';

const Diform = ({ equipement, onSubmit }) => {
  // Les états locaux pour gérer les valeurs du formulaire
  const [anomalie, setAnomalie] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault(); // Empêche le rechargement de la page
    if (!anomalie) {
      alert("Veuillez sélectionner une anomalie.");
      return;
    }
    // Appelle la fonction onSubmit passée en props avec les données du formulaire
    onSubmit({
      guid: equipement.guid,
      nom_equipement: equipement.nom_equipement,
      anomalie_selectionnee: anomalie,
      description_supplementaire: description,
      date_creation: new Date().toISOString()
    });
    
    // Réinitialiser le formulaire après soumission
    setAnomalie('');
    setDescription('');
  };

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ mt: 4, p: 2, border: '1px solid #ccc', borderRadius: '4px' }}>
      <Typography variant="h6" gutterBottom>Créer une Demande d'Intervention</Typography>
      <FormControl fullWidth margin="normal">
        <InputLabel id="anomalie-select-label">Anomalie Constatée</InputLabel>
        <Select
          labelId="anomalie-select-label"
          id="anomalie-select"
          value={anomalie}
          label="Anomalie Constatée"
          onChange={(e) => setAnomalie(e.target.value)}
          required
        >
          {/* On vérifie que la liste d'anomalies existe avant de mapper */}
          {equipement.anomalies_possibles && equipement.anomalies_possibles.map((ano, index) => (
            <MenuItem key={index} value={ano}>{ano}</MenuItem>
          ))}
        </Select>
      </FormControl>
      <TextField
        label="Description supplémentaire (optionnel)"
        multiline
        rows={4}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        fullWidth
        margin="normal"
      />
      <Button type="submit" variant="contained" color="primary" sx={{ mt: 2 }}>
        Soumettre la Demande
      </Button>
    </Box>
  );
};

export default Diform;