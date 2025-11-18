import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  Button,
  Grid,
  Alert,
  Divider
} from '@mui/material';
import { Refresh as RefreshIcon } from '@mui/icons-material';
import MaintenanceHistory from '../MaintenanceHistory';
import { MaintenanceRecord, MaterialUsage } from '../../../types';

// Mock data for demonstration
const mockMaterialUsage: MaterialUsage[] = [
  {
    materialId: 'mat1',
    materialName: 'Filtre à huile moteur',
    quantity: 2,
    unit: 'pcs',
    warehouseId: 'wh1',
    warehouseName: 'Entrepôt principal'
  },
  {
    materialId: 'mat2',
    materialName: 'Huile moteur 5W30',
    quantity: 5,
    unit: 'L',
    warehouseId: 'wh1',
    warehouseName: 'Entrepôt principal'
  },
  {
    materialId: 'mat3',
    materialName: 'Filtre à air',
    quantity: 1,
    unit: 'pcs',
    warehouseId: 'wh1',
    warehouseName: 'Entrepôt principal'
  }
];

const mockMaintenanceRecords: MaintenanceRecord[] = [
  {
    id: 'maint1',
    equipmentId: 'compressor-001',
    date: new Date('2024-01-20T10:00:00Z'),
    type: 'preventive',
    description: 'Maintenance préventive trimestrielle - Changement d\'huile, filtres et vérification générale',
    technician: 'Jean Dupont',
    technicianId: 'tech1',
    duration: 180,
    cost: 285.50,
    partsUsed: mockMaterialUsage,
    notes: 'Maintenance effectuée selon le planning. Tous les paramètres sont dans les normes. Prochaine maintenance programmée dans 3 mois.',
    workOrderId: 'wo-2024-001',
    status: 'completed',
    completedAt: new Date('2024-01-20T13:00:00Z'),
    nextMaintenanceDate: new Date('2024-04-20T10:00:00Z')
  },
  {
    id: 'maint2',
    equipmentId: 'compressor-001',
    date: new Date('2024-01-15T14:30:00Z'),
    type: 'corrective',
    description: 'Réparation suite à fuite d\'huile détectée lors de l\'inspection quotidienne',
    technician: 'Marie Martin',
    technicianId: 'tech2',
    duration: 240,
    cost: 420.75,
    partsUsed: [
      {
        materialId: 'mat4',
        materialName: 'Joint d\'étanchéité carter',
        quantity: 1,
        unit: 'pcs',
        warehouseId: 'wh1',
        warehouseName: 'Entrepôt principal'
      },
      {
        materialId: 'mat5',
        materialName: 'Pâte d\'étanchéité',
        quantity: 1,
        unit: 'tube',
        warehouseId: 'wh1',
        warehouseName: 'Entrepôt principal'
      }
    ],
    notes: 'Joint défaillant identifié et remplacé. Test d\'étanchéité effectué avec succès. Aucune autre anomalie détectée.',
    workOrderId: 'wo-2024-002',
    status: 'completed',
    completedAt: new Date('2024-01-15T18:30:00Z')
  },
  {
    id: 'maint3',
    equipmentId: 'compressor-001',
    date: new Date('2024-01-08T09:15:00Z'),
    type: 'emergency',
    description: 'Intervention d\'urgence - Arrêt automatique du compresseur suite à surchauffe',
    technician: 'Pierre Durand',
    technicianId: 'tech3',
    duration: 300,
    cost: 650.00,
    partsUsed: [
      {
        materialId: 'mat6',
        materialName: 'Ventilateur de refroidissement',
        quantity: 1,
        unit: 'pcs',
        warehouseId: 'wh1',
        warehouseName: 'Entrepôt principal'
      }
    ],
    notes: 'Ventilateur de refroidissement défaillant remplacé. Nettoyage complet du système de refroidissement effectué. Tests de fonctionnement OK.',
    workOrderId: 'wo-2024-003',
    status: 'completed',
    completedAt: new Date('2024-01-08T14:15:00Z')
  },
  {
    id: 'maint4',
    equipmentId: 'compressor-001',
    date: new Date('2023-12-15T11:00:00Z'),
    type: 'preventive',
    description: 'Maintenance préventive mensuelle - Inspection générale et graissage',
    technician: 'Sophie Leroy',
    technicianId: 'tech4',
    duration: 90,
    cost: 125.00,
    partsUsed: [
      {
        materialId: 'mat7',
        materialName: 'Graisse haute température',
        quantity: 2,
        unit: 'cartouches',
        warehouseId: 'wh1',
        warehouseName: 'Entrepôt principal'
      }
    ],
    notes: 'Inspection visuelle OK. Graissage des points de lubrification effectué. Niveaux d\'huile vérifiés.',
    workOrderId: 'wo-2023-045',
    status: 'completed',
    completedAt: new Date('2023-12-15T12:30:00Z')
  },
  {
    id: 'maint5',
    equipmentId: 'compressor-001',
    date: new Date('2023-11-28T16:45:00Z'),
    type: 'corrective',
    description: 'Remplacement du manomètre de pression défaillant',
    technician: 'Antoine Moreau',
    technicianId: 'tech5',
    duration: 60,
    cost: 95.30,
    partsUsed: [
      {
        materialId: 'mat8',
        materialName: 'Manomètre 0-10 bars',
        quantity: 1,
        unit: 'pcs',
        warehouseId: 'wh1',
        warehouseName: 'Entrepôt principal'
      }
    ],
    notes: 'Manomètre remplacé et étalonné. Vérification du système de sécurité pression.',
    workOrderId: 'wo-2023-042',
    status: 'completed',
    completedAt: new Date('2023-11-28T17:45:00Z')
  },
  {
    id: 'maint6',
    equipmentId: 'compressor-001',
    date: new Date('2024-02-15T08:00:00Z'),
    type: 'preventive',
    description: 'Maintenance préventive programmée - Inspection complète et remplacement filtres',
    technician: 'Jean Dupont',
    technicianId: 'tech1',
    duration: 120,
    partsUsed: [
      {
        materialId: 'mat1',
        materialName: 'Filtre à huile moteur',
        quantity: 1,
        unit: 'pcs',
        warehouseId: 'wh1',
        warehouseName: 'Entrepôt principal'
      },
      {
        materialId: 'mat3',
        materialName: 'Filtre à air',
        quantity: 1,
        unit: 'pcs',
        warehouseId: 'wh1',
        warehouseName: 'Entrepôt principal'
      }
    ],
    notes: 'Maintenance programmée dans le cadre du planning préventif.',
    workOrderId: 'wo-2024-008',
    status: 'scheduled'
  },
  {
    id: 'maint7',
    equipmentId: 'compressor-001',
    date: new Date('2024-01-25T13:20:00Z'),
    type: 'corrective',
    description: 'Réparation en cours - Problème de vibrations anormales',
    technician: 'Marie Martin',
    technicianId: 'tech2',
    duration: 180,
    partsUsed: [],
    notes: 'Diagnostic en cours. Suspicion de déséquilibrage du rotor.',
    workOrderId: 'wo-2024-005',
    status: 'in_progress'
  }
];

const MaintenanceHistoryDemo: React.FC = () => {
  const [records, setRecords] = useState<MaintenanceRecord[]>(mockMaintenanceRecords);
  const [loading, setLoading] = useState(false);

  const handleRefresh = () => {
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      setLoading(false);
      console.log('Maintenance history refreshed');
    }, 1000);
  };

  const addNewRecord = () => {
    const newRecord: MaintenanceRecord = {
      id: `maint-${Date.now()}`,
      equipmentId: 'compressor-001',
      date: new Date(),
      type: 'preventive',
      description: 'Nouvelle intervention de maintenance',
      technician: 'Nouveau Technicien',
      technicianId: 'tech-new',
      duration: 60,
      cost: 100.00,
      partsUsed: [],
      notes: 'Intervention ajoutée pour démonstration',
      status: 'completed',
      completedAt: new Date()
    };

    setRecords(prev => [newRecord, ...prev]);
  };

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Démonstration - Historique de Maintenance
      </Typography>
      
      <Typography variant="body1" paragraph color="text.secondary">
        Cette démonstration présente le composant MaintenanceHistory qui affiche l'historique 
        complet des interventions de maintenance pour un équipement donné.
      </Typography>

      <Alert severity="info" sx={{ mb: 3 }}>
        <Typography variant="body2">
          <strong>Fonctionnalités démontrées :</strong>
          <br />• Affichage chronologique des interventions de maintenance
          <br />• Filtrage par type, technicien, statut et période
          <br />• Recherche textuelle dans les descriptions et notes
          <br />• Vue détaillée avec pièces utilisées et coûts
          <br />• Différents types de maintenance (préventive, corrective, urgence)
          <br />• Statuts d'intervention (terminé, en cours, planifié, annulé)
        </Typography>
      </Alert>

      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Paper elevation={2} sx={{ p: 2, mb: 2 }}>
            <Typography variant="h6" gutterBottom>
              Équipement : Compresseur Principal (COMP-001)
            </Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              Historique des {records.length} dernières interventions de maintenance
            </Typography>
            
            <Box display="flex" gap={2} mb={2}>
              <Button
                variant="outlined"
                startIcon={<RefreshIcon />}
                onClick={handleRefresh}
                disabled={loading}
              >
                Simuler actualisation
              </Button>
              <Button
                variant="contained"
                onClick={addNewRecord}
              >
                Ajouter intervention
              </Button>
            </Box>
          </Paper>
        </Grid>

        <Grid item xs={12}>
          <MaintenanceHistory
            equipmentId="compressor-001"
            maintenanceRecords={records}
            loading={loading}
            onRefresh={handleRefresh}
          />
        </Grid>

        <Grid item xs={12}>
          <Paper elevation={1} sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Guide d'utilisation
            </Typography>
            <Divider sx={{ mb: 2 }} />
            
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" gutterBottom>
                  Navigation et affichage
                </Typography>
                <Typography variant="body2" paragraph>
                  • Cliquez sur une ligne pour voir les détails complets
                  <br />• Les interventions sont triées par date (plus récentes en premier)
                  <br />• Les icônes indiquent le type de maintenance
                  <br />• Les puces colorées montrent le statut et le type
                </Typography>

                <Typography variant="subtitle2" gutterBottom>
                  Filtrage et recherche
                </Typography>
                <Typography variant="body2" paragraph>
                  • Utilisez l'icône filtre pour ouvrir les options de filtrage
                  <br />• Recherchez dans les descriptions, noms de techniciens ou pièces
                  <br />• Filtrez par type, technicien, statut ou période
                  <br />• Combinez plusieurs filtres pour affiner les résultats
                </Typography>
              </Grid>

              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" gutterBottom>
                  Informations détaillées
                </Typography>
                <Typography variant="body2" paragraph>
                  • Vue étendue avec description complète et notes
                  <br />• Liste des pièces utilisées avec quantités
                  <br />• Informations techniques (ID intervention, ordre de travail)
                  <br />• Dates de réalisation et prochaine maintenance
                </Typography>

                <Typography variant="subtitle2" gutterBottom>
                  Types de maintenance
                </Typography>
                <Typography variant="body2" paragraph>
                  • <strong>Préventive :</strong> Maintenance planifiée régulière
                  <br />• <strong>Corrective :</strong> Réparation suite à défaillance
                  <br />• <strong>Urgence :</strong> Intervention d'urgence critique
                </Typography>
              </Grid>
            </Grid>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
};

export default MaintenanceHistoryDemo;