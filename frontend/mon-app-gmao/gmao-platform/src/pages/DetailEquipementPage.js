// src/pages/DetailEquipementPage.js
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getEquipementByGuid,submitDI } from '../api/equipementsApi';
import { Card, CardContent, Typography, CircularProgress, Alert, Button,Box ,List, ListItem, ListItemIcon, ListItemText} from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'; 
import Diform from '../components/Diform';

const DetailEquipementPage = () => {

  const { guid } = useParams(); // Récupère le paramètre "guid" depuis l'URL
  const [equipement, setEquipement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submissionStatus, setSubmissionStatus] = useState(null);

  useEffect(() => {
    const fetchEquipement = async () => {
      try {
        setLoading(true);
        const data = await getEquipementByGuid(guid);
        setEquipement(data);
        setError(null);
      } catch (err) {
        setError(err.message);
        setEquipement(null);
      } finally {
        setLoading(false);
      }
    };

    fetchEquipement();
  }, [guid]); // L'effet se relance si le guid dans l'URL change


  const handleDISubmit = async (formData) => {
    try {
      const result = await submitDI(formData);
      console.log("Réponse de l'API:", result);
      setSubmissionStatus({ success: true, message: "Votre demande a été envoyée avec succès !" });
      // On cache le message après quelques secondes
      setTimeout(() => setSubmissionStatus(null), 5000);
    } catch (error) {
      setSubmissionStatus({ success: false, message: "Échec de l'envoi. Veuillez réessayer." });
      setTimeout(() => setSubmissionStatus(null), 5000);
    }
  };

  if (loading) {
    return <CircularProgress />; // Un joli spinner de chargement de Material-UI
  }

  if (error) {
    return <Alert severity="error">Erreur : {error}</Alert>; // Une belle alerte de Material-UI
  }

  if (!equipement) {
    return <Typography>Aucun équipement à afficher.</Typography>;
  }

  return (
    <div>
        <Button component={Link} to="/" variant="outlined" style={{ marginBottom: '20px' }}>
          Retour à la liste
        </Button>
        <Card sx={{ mb: 4 }} >
          <CardContent>
            <Typography variant="h5" component="div">
              {equipement.nom_equipement}
            </Typography>
            <Typography sx={{ mb: 1.5 }} color="text.secondary">
              GUID: {equipement.guid}
            </Typography>
            <Typography variant="body1">
              <strong>Type IFC:</strong> {equipement.type_ifc}
            </Typography>
            <Typography variant="body1">
              <strong>Localisation:</strong> {equipement.parent_geo.nom} ({equipement.parent_geo.etage})
            </Typography>
          </CardContent>
        </Card>

        <Box sx={{ mt: 4 }}>
                <Typography variant="h6" gutterBottom>
                    Anomalies Fréquentes pour ce Type d'Équipement
                </Typography>
                <List dense>
                    {equipement.anomalies_possibles && equipement.anomalies_possibles.map((ano, index) => (
                        <ListItem key={index}>
                            <ListItemIcon>
                                <CheckCircleOutlineIcon color="primary" />
                            </ListItemIcon>
                            <ListItemText primary={ano} />
                        </ListItem>
                    ))}
                </List>
        </Box>

        {/* On ajoute notre formulaire en lui passant les bonnes props */}
        <Diform equipement={equipement} onSubmit={handleDISubmit} />

        {/* Affichage conditionnel du message de succès ou d'erreur */}
        {submissionStatus && (
            <Alert severity={submissionStatus.success ? "success" : "error"} sx={{ mt: 2 }}>
                {submissionStatus.message}
            </Alert>
        )}
    </div>
  );
};

export default DetailEquipementPage;