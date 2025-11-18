import React, { useState } from 'react';
import { Box, Button, TextField, Typography, Paper, List, ListItem, ListItemText } from '@mui/material';
import { gmaoApi } from '../api/gmaoApi';

const TestDatabase: React.FC = () => {
  const [name, setName] = useState('');
  const [data, setData] = useState<any[]>([]);
  const [message, setMessage] = useState('');

  const handleCreate = async () => {
    try {
      const response = await gmaoApi.testCreate({ name });
      setMessage(`Successfully created record with ID: ${response.id}`);
      handleRead(); // Refresh the list
    } catch (error) {
      setMessage(`Error: ${error.message}`);
    }
  };

  const handleRead = async () => {
    try {
      const response = await gmaoApi.testRead();
      setData(response);
    } catch (error) {
      setMessage(`Error: ${error.message}`);
    }
  };

  return (
    <Box p={3}>
      <Typography variant="h4" sx={{ mb: 2 }}>Database Test</Typography>
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="h6">Create Record</Typography>
        <TextField
          label="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          fullWidth
          margin="dense"
        />
        <Button variant="contained" onClick={handleCreate} sx={{ mt: 1 }}>Create</Button>
      </Paper>
      <Paper sx={{ p: 2 }}>
        <Typography variant="h6">Read Records</Typography>
        <Button variant="contained" onClick={handleRead} sx={{ mb: 1 }}>Fetch Data</Button>
        {message && <Typography sx={{ mb: 1 }}>{message}</Typography>}
        <List>
          {data.map((item) => (
            <ListItem key={item.id}>
              <ListItemText primary={`ID: ${item.id}, Name: ${item.name}, Timestamp: ${item.timestamp}`} />
            </ListItem>
          ))}
        </List>
      </Paper>
    </Box>
  );
};

export default TestDatabase;
