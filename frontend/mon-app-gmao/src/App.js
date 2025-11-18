// src/App.js
import React from 'react';
import { Routes, Route } from 'react-router-dom';
import ListeEquipementsPage from './pages/ListeEquipementsPage';
import DetailEquipementPage from './pages/DetailEquipementPage'; // On va créer ce fichier juste après
import { Container, Typography } from '@mui/material';
import Header from './components/Header';
import './App.css';

function App() {
  return (
    <div> 
      <Header />
      <Container maxWidth="lg">
        <main>
          <Routes>
            <Route path="/" element={<ListeEquipementsPage />} />
            <Route path="/equipements/:guid" element={<DetailEquipementPage />} />
          </Routes>
        </main>
      </Container>
    </div>
  );
}

export default App;