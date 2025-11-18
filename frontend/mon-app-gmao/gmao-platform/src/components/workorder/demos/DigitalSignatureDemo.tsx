import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  Button,
  Alert,
  Divider,
  Grid,
  Card,
  CardContent
} from '@mui/material';
import {
  Refresh as RefreshIcon,
  CheckCircle as CheckCircleIcon
} from '@mui/icons-material';
import DigitalSignature from '../DigitalSignature';
import {
  SignatureType,
  DigitalSignature as DigitalSignatureType,
  SignatureRequirement,
  SignatureData
} from '../../../types';

const DigitalSignatureDemo: React.FC = () => {
  const [signatures, setSignatures] = useState<DigitalSignatureType[]>([
    {
      id: 'demo-sig-1',
      workOrderId: 'demo-work-order',
      signatureType: SignatureType.TECHNICIAN_COMPLETION,
      signerName: 'John Technician',
      signerId: 'tech-001',
      signatureData: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
      timestamp: new Date('2024-01-15T10:30:00Z'),
      deviceInfo: 'Windows 10 - Chrome 120.0.0.0',
      ipAddress: '192.168.1.100'
    }
  ]);

  const [lastCapturedSignature, setLastCapturedSignature] = useState<SignatureData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const requiredSignatures: SignatureRequirement[] = [
    {
      signatureType: SignatureType.TECHNICIAN_COMPLETION,
      required: true,
      description: 'Technician must sign to confirm work completion'
    },
    {
      signatureType: SignatureType.SUPERVISOR_APPROVAL,
      required: true,
      description: 'Supervisor must approve the completed work'
    },
    {
      signatureType: SignatureType.CUSTOMER_ACCEPTANCE,
      required: false,
      description: 'Customer signature for acceptance (optional)'
    }
  ];

  const handleSignatureCapture = (signatureData: SignatureData) => {
    try {
      // Simulate API call delay
      setTimeout(() => {
        const newSignature: DigitalSignatureType = {
          id: `sig-${Date.now()}`,
          workOrderId: 'demo-work-order',
          signatureType: signatureData.signatureType,
          signerName: signatureData.signerName,
          signerId: `user-${Date.now()}`,
          signatureData: signatureData.signatureImage,
          timestamp: new Date(),
          deviceInfo: `${navigator.platform} - ${navigator.language} - ${navigator.userAgent.substring(0, 50)}...`,
          ipAddress: '192.168.1.100'
        };

        setSignatures(prev => [...prev, newSignature]);
        setLastCapturedSignature(signatureData);
        setError(null);
      }, 500);
    } catch (err) {
      setError('Failed to save signature. Please try again.');
      console.error('Signature save error:', err);
    }
  };

  const handleSignatureDelete = (signatureId: string) => {
    setSignatures(prev => prev.filter(sig => sig.id !== signatureId));
    setError(null);
  };

  const handleReset = () => {
    setSignatures([]);
    setLastCapturedSignature(null);
    setError(null);
  };

  const getCompletionStatus = () => {
    const requiredTypes = requiredSignatures
      .filter(req => req.required)
      .map(req => req.signatureType);
    
    const completedRequired = requiredTypes.filter(type =>
      signatures.some(sig => sig.signatureType === type)
    );

    return {
      completed: completedRequired.length,
      total: requiredTypes.length,
      isComplete: completedRequired.length === requiredTypes.length
    };
  };

  const completionStatus = getCompletionStatus();

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        Digital Signature Component Demo
      </Typography>
      
      <Typography variant="body1" color="text.secondary" paragraph>
        This demo showcases the DigitalSignature component functionality including signature capture,
        verification, and management for work order completion workflows.
      </Typography>

      <Grid container spacing={3}>
        {/* Demo Controls */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Demo Controls
              </Typography>
              <Box display="flex" gap={2} alignItems="center">
                <Button
                  variant="outlined"
                  onClick={handleReset}
                  startIcon={<RefreshIcon />}
                >
                  Reset Demo
                </Button>
                
                <Box display="flex" alignItems="center" gap={1}>
                  <CheckCircleIcon 
                    color={completionStatus.isComplete ? 'success' : 'disabled'} 
                  />
                  <Typography variant="body2">
                    Completion Status: {completionStatus.completed}/{completionStatus.total} required signatures
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Status Alerts */}
        <Grid item xs={12}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          
          {lastCapturedSignature && (
            <Alert severity="success" sx={{ mb: 2 }}>
              Successfully captured {lastCapturedSignature.signatureType} signature from {lastCapturedSignature.signerName}
            </Alert>
          )}
          
          {completionStatus.isComplete && (
            <Alert severity="success" sx={{ mb: 2 }}>
              All required signatures have been captured! Work order is ready for completion.
            </Alert>
          )}
        </Grid>

        {/* Digital Signature Component */}
        <Grid item xs={12}>
          <Paper elevation={2} sx={{ p: 3 }}>
            <DigitalSignature
              workOrderId="demo-work-order"
              requiredSignatures={requiredSignatures}
              existingSignatures={signatures}
              onSignatureCapture={handleSignatureCapture}
              onSignatureDelete={handleSignatureDelete}
            />
          </Paper>
        </Grid>

        {/* Feature Showcase */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Component Features
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2" gutterBottom>
                    Signature Capture
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    • HTML5 Canvas-based signature capture
                    • Real-time signature validation
                    • Clear and save functionality
                    • Touch and mouse support
                  </Typography>
                </Grid>
                
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2" gutterBottom>
                    Multiple Signature Types
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    • Technician completion signatures
                    • Supervisor approval signatures
                    • Customer acceptance signatures
                    • Role-based signature requirements
                  </Typography>
                </Grid>
                
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2" gutterBottom>
                    Signature Verification
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    • Timestamp and device metadata capture
                    • Signature image storage and display
                    • Signer identity verification
                    • Audit trail maintenance
                  </Typography>
                </Grid>
                
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2" gutterBottom>
                    User Experience
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    • Intuitive signature workflow
                    • Real-time validation feedback
                    • Responsive design for mobile devices
                    • Accessibility compliance
                  </Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Usage Instructions */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                How to Use
              </Typography>
              <Typography variant="body2" component="div">
                <ol>
                  <li>Select the signature type from the dropdown (Technician, Supervisor, or Customer)</li>
                  <li>Click "Start Signature Capture" to begin the signing process</li>
                  <li>Enter the signer's name in the text field</li>
                  <li>Draw the signature in the canvas area using mouse or touch</li>
                  <li>Use "Clear" to erase and start over, or "Save Signature" to capture</li>
                  <li>View existing signatures and their details using the view button</li>
                  <li>Delete signatures if needed (when delete functionality is enabled)</li>
                </ol>
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
};

export default DigitalSignatureDemo;