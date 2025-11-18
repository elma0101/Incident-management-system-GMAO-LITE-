// src/components/Header.js
import React from 'react';
import { AppBar, Toolbar, Typography, Button } from '@mui/material';
import { Link } from 'react-router-dom';
import HomeIcon from '@mui/icons-material/Home';

const Header = () => {
  return (
    <AppBar position="static" sx={{ mb: 4 }}>
      <Toolbar>
        <HomeIcon sx={{ mr: 2 }} />
        <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
          Plateforme BIM-GMAO
        </Typography>
        <Button color="inherit" component={Link} to="/">
          Liste des Équipements
        </Button>
        {/* On pourra ajouter d'autres liens ici plus tard */}
      </Toolbar>
    </AppBar>
  );
};

export default Header;