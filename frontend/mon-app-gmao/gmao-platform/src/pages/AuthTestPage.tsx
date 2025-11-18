// Authentication Test Page
// Simple page to test authentication functionality

import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  TextField,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  Divider,
} from '@mui/material';
import { useAuth } from '../contexts/AuthContext';
import { gmaoApi } from '../api/gmaoApi';

const AuthTestPage: React.FC = () => {
  const { user, isAuthenticated, login, logout } = useAuth();
  const [testResult, setTestResult] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const testApiConnection = async () => {
    setLoading(true);
    try {
      const health = await gmaoApi.healthCheck();
      setTestResult(`✅ API Connection: OK\nHealth: ${health.status}\nTimestamp: ${health.timestamp}`);
    } catch (error) {
      setTestResult(`❌ API Connection Failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const testLogin = async () => {
    setLoading(true);
    try {
      await login({ username: 'admin', password: 'admin123' });
      setTestResult('✅ Login successful!');
    } catch (error) {
      setTestResult(`❌ Login failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const testLogout = async () => {
    setLoading(true);
    try {
      await logout();
      setTestResult('✅ Logout successful!');
    } catch (error) {
      setTestResult(`❌ Logout failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const testProtectedEndpoint = async () => {
    setLoading(true);
    try {
      const profile = await gmaoApi.getCurrentUser();
      setTestResult(`✅ Protected endpoint access successful!\nUser: ${profile.full_name}\nRole: ${profile.role}`);
    } catch (error) {
      setTestResult(`❌ Protected endpoint failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box p={3} maxWidth={800} mx="auto">
      <Typography variant="h4" gutterBottom>
        🔐 Authentication Test Page
      </Typography>

      {/* Current Auth State */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Current Authentication State
          </Typography>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Authenticated: {isAuthenticated ? '✅ Yes' : '❌ No'}
          </Typography>
          {user && (
            <Box>
              <Typography variant="body2">
                <strong>User:</strong> {user.full_name} ({user.username})
              </Typography>
              <Typography variant="body2">
                <strong>Role:</strong> {user.role}
              </Typography>
              <Typography variant="body2">
                <strong>Email:</strong> {user.email || 'N/A'}
              </Typography>
              <Typography variant="body2">
                <strong>Department:</strong> {user.department || 'N/A'}
              </Typography>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Test Buttons */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Test Functions
          </Typography>
          <Box display="flex" flexWrap="wrap" gap={2} mb={2}>
            <Button
              variant="outlined"
              onClick={testApiConnection}
              disabled={loading}
            >
              Test API Connection
            </Button>
            <Button
              variant="outlined"
              onClick={testLogin}
              disabled={loading || isAuthenticated}
            >
              Test Login (admin)
            </Button>
            <Button
              variant="outlined"
              onClick={testProtectedEndpoint}
              disabled={loading || !isAuthenticated}
            >
              Test Protected Endpoint
            </Button>
            <Button
              variant="outlined"
              onClick={testLogout}
              disabled={loading || !isAuthenticated}
            >
              Test Logout
            </Button>
          </Box>
          
          {loading && (
            <Box display="flex" alignItems="center" gap={1} mb={2}>
              <CircularProgress size={20} />
              <Typography variant="body2">Testing...</Typography>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Test Results */}
      {testResult && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Test Results
            </Typography>
            <pre style={{ 
              whiteSpace: 'pre-wrap', 
              fontFamily: 'monospace',
              fontSize: '0.9rem',
              background: '#f5f5f5',
              padding: '12px',
              borderRadius: '4px'
            }}>
              {testResult}
            </pre>
          </CardContent>
        </Card>
      )}

      {/* Instructions */}
      <Card sx={{ mt: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            📋 Instructions
          </Typography>
          <Typography variant="body2" paragraph>
            1. <strong>Test API Connection</strong> - Verify the backend is running
          </Typography>
          <Typography variant="body2" paragraph>
            2. <strong>Test Login</strong> - Try logging in with admin credentials
          </Typography>
          <Typography variant="body2" paragraph>
            3. <strong>Test Protected Endpoint</strong> - Access user profile (requires login)
          </Typography>
          <Typography variant="body2" paragraph>
            4. <strong>Test Logout</strong> - Clear authentication state
          </Typography>
          
          <Divider sx={{ my: 2 }} />
          
          <Typography variant="body2" color="text.secondary">
            <strong>Default Credentials:</strong><br />
            Username: admin<br />
            Password: admin123
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
};

export default AuthTestPage;
