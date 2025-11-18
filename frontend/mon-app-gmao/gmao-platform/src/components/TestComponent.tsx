// Test component to verify changes are being applied
import React from 'react';
import { Button, Box } from '@mui/material';

const TestComponent: React.FC = () => {
  const handleClick = () => {
    alert('TEST: Component is working and updated!');
    console.log('TEST: Button clicked - changes are being applied');
  };

  return (
    <Box sx={{ p: 2, bgcolor: 'warning.light', color: 'warning.contrastText', m: 1 }}>
      <Button 
        variant="contained" 
        color="error" 
        onClick={handleClick}
        sx={{ mr: 2 }}
      >
        🧪 TEST BUTTON - Click Me!
      </Button>
      <span>If you see this, the frontend is updating!</span>
    </Box>
  );
};

export default TestComponent;
