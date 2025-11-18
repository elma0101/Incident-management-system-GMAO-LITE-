import React, { useRef, useState, useCallback, useEffect } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Chip,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction
} from '@mui/material';
import {
  Clear as ClearIcon,
  Save as SaveIcon,
  Edit as EditIcon,
  Verified as VerifiedIcon,
  Person as PersonIcon,
  SupervisorAccount as SupervisorIcon,
  Group as CustomerIcon
} from '@mui/icons-material';
import SignatureCanvas from 'react-signature-canvas';
import { 
  SignatureType, 
  DigitalSignature as DigitalSignatureType, 
  SignatureData, 
  SignatureRequirement 
} from '../../types';

interface DigitalSignatureProps {
  workOrderId: string;
  signatureType?: SignatureType;
  requiredSignatures: SignatureRequirement[];
  existingSignatures: DigitalSignatureType[];
  onSignatureCapture: (signature: SignatureData) => void;
  onSignatureDelete?: (signatureId: string) => void;
  disabled?: boolean;
}

interface SignatureMetadata {
  timestamp: Date;
  deviceInfo: string;
  ipAddress?: string;
  userAgent: string;
}

const DigitalSignature: React.FC<DigitalSignatureProps> = ({
  workOrderId,
  signatureType,
  requiredSignatures,
  existingSignatures,
  onSignatureCapture,
  onSignatureDelete,
  disabled = false
}) => {
  const signatureRef = useRef<SignatureCanvas>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [signerName, setSignerName] = useState('');
  const [selectedSignatureType, setSelectedSignatureType] = useState<SignatureType>(
    signatureType || SignatureType.TECHNICIAN_COMPLETION
  );
  const [error, setError] = useState<string | null>(null);
  const [signatureMetadata, setSignatureMetadata] = useState<SignatureMetadata | null>(null);
  const [viewSignatureDialog, setViewSignatureDialog] = useState<DigitalSignatureType | null>(null);

  // Generate device and browser information
  useEffect(() => {
    const generateMetadata = (): SignatureMetadata => {
      const userAgent = navigator.userAgent;
      const platform = navigator.platform;
      const language = navigator.language;
      const timestamp = new Date();
      
      const deviceInfo = `${platform} - ${language} - ${userAgent.substring(0, 100)}`;
      
      return {
        timestamp,
        deviceInfo,
        userAgent
      };
    };

    setSignatureMetadata(generateMetadata());
  }, []);

  const getSignatureTypeIcon = (type: SignatureType) => {
    switch (type) {
      case SignatureType.TECHNICIAN_COMPLETION:
        return <PersonIcon />;
      case SignatureType.SUPERVISOR_APPROVAL:
        return <SupervisorIcon />;
      case SignatureType.CUSTOMER_ACCEPTANCE:
        return <CustomerIcon />;
      default:
        return <PersonIcon />;
    }
  };

  const getSignatureTypeLabel = (type: SignatureType) => {
    switch (type) {
      case SignatureType.TECHNICIAN_COMPLETION:
        return 'Technician Completion';
      case SignatureType.SUPERVISOR_APPROVAL:
        return 'Supervisor Approval';
      case SignatureType.CUSTOMER_ACCEPTANCE:
        return 'Customer Acceptance';
      default:
        return 'Unknown';
    }
  };

  const getSignatureTypeColor = (type: SignatureType) => {
    switch (type) {
      case SignatureType.TECHNICIAN_COMPLETION:
        return 'primary';
      case SignatureType.SUPERVISOR_APPROVAL:
        return 'warning';
      case SignatureType.CUSTOMER_ACCEPTANCE:
        return 'success';
      default:
        return 'default';
    }
  };

  const handleStartCapture = () => {
    setIsCapturing(true);
    setError(null);
  };

  const handleClearSignature = () => {
    if (signatureRef.current) {
      signatureRef.current.clear();
    }
    setError(null);
  };

  const handleSaveSignature = useCallback(() => {
    if (!signatureRef.current || !signerName.trim()) {
      setError('Please provide signer name and signature');
      return;
    }

    if (signatureRef.current.isEmpty()) {
      setError('Please provide a signature');
      return;
    }

    try {
      const signatureDataUrl = signatureRef.current.toDataURL();
      
      const signatureData: SignatureData = {
        signatureImage: signatureDataUrl,
        signerName: signerName.trim(),
        signatureType: selectedSignatureType
      };

      onSignatureCapture(signatureData);
      
      // Reset form
      setIsCapturing(false);
      setSignerName('');
      handleClearSignature();
      setError(null);
    } catch (err) {
      setError('Failed to capture signature. Please try again.');
      console.error('Signature capture error:', err);
    }
  }, [signerName, selectedSignatureType, onSignatureCapture]);

  const handleCancelCapture = () => {
    setIsCapturing(false);
    setSignerName('');
    handleClearSignature();
    setError(null);
  };

  const handleViewSignature = (signature: DigitalSignatureType) => {
    setViewSignatureDialog(signature);
  };

  const handleDeleteSignature = (signatureId: string) => {
    if (onSignatureDelete) {
      onSignatureDelete(signatureId);
    }
  };

  const isSignatureTypeCompleted = (type: SignatureType) => {
    return existingSignatures.some(sig => sig.signatureType === type);
  };

  const getRequiredSignatureStatus = () => {
    return requiredSignatures.map(req => ({
      ...req,
      completed: isSignatureTypeCompleted(req.signatureType)
    }));
  };

  const canCaptureSignature = (type: SignatureType) => {
    return !disabled && !isSignatureTypeCompleted(type);
  };

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        Digital Signatures
      </Typography>

      {/* Signature Requirements Status */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="subtitle2" gutterBottom>
            Signature Requirements
          </Typography>
          <Grid container spacing={1}>
            {getRequiredSignatureStatus().map((req) => (
              <Grid item key={req.signatureType}>
                <Chip
                  icon={getSignatureTypeIcon(req.signatureType)}
                  label={getSignatureTypeLabel(req.signatureType)}
                  color={req.completed ? 'success' : 'default'}
                  variant={req.completed ? 'filled' : 'outlined'}
                  size="small"
                />
              </Grid>
            ))}
          </Grid>
        </CardContent>
      </Card>

      {/* Existing Signatures */}
      {existingSignatures.length > 0 && (
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="subtitle2" gutterBottom>
              Captured Signatures
            </Typography>
            <List dense>
              {existingSignatures.map((signature) => (
                <ListItem key={signature.id}>
                  <ListItemText
                    primary={
                      <Box display="flex" alignItems="center" gap={1}>
                        {getSignatureTypeIcon(signature.signatureType)}
                        <Typography variant="body2">
                          {getSignatureTypeLabel(signature.signatureType)}
                        </Typography>
                        <Chip
                          icon={<VerifiedIcon />}
                          label="Verified"
                          color="success"
                          size="small"
                        />
                      </Box>
                    }
                    secondary={
                      <Box>
                        <Typography variant="caption" display="block">
                          Signed by: {signature.signerName}
                        </Typography>
                        <Typography variant="caption" display="block">
                          Date: {new Date(signature.timestamp).toLocaleString()}
                        </Typography>
                      </Box>
                    }
                  />
                  <ListItemSecondaryAction>
                    <IconButton
                      edge="end"
                      onClick={() => handleViewSignature(signature)}
                      size="small"
                    >
                      <EditIcon />
                    </IconButton>
                    {onSignatureDelete && (
                      <IconButton
                        edge="end"
                        onClick={() => handleDeleteSignature(signature.id)}
                        size="small"
                        color="error"
                      >
                        <ClearIcon />
                      </IconButton>
                    )}
                  </ListItemSecondaryAction>
                </ListItem>
              ))}
            </List>
          </CardContent>
        </Card>
      )}

      {/* Signature Capture */}
      {!isCapturing && (
        <Card>
          <CardContent>
            <Typography variant="subtitle2" gutterBottom>
              Capture New Signature
            </Typography>
            
            <FormControl fullWidth margin="normal" size="small">
              <InputLabel>Signature Type</InputLabel>
              <Select
                value={selectedSignatureType}
                onChange={(e) => setSelectedSignatureType(e.target.value as SignatureType)}
                disabled={disabled}
              >
                {requiredSignatures.map((req) => (
                  <MenuItem 
                    key={req.signatureType} 
                    value={req.signatureType}
                    disabled={!canCaptureSignature(req.signatureType)}
                  >
                    <Box display="flex" alignItems="center" gap={1}>
                      {getSignatureTypeIcon(req.signatureType)}
                      {getSignatureTypeLabel(req.signatureType)}
                      {isSignatureTypeCompleted(req.signatureType) && (
                        <Chip label="Completed" size="small" color="success" />
                      )}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Button
              variant="contained"
              onClick={handleStartCapture}
              disabled={disabled || !canCaptureSignature(selectedSignatureType)}
              startIcon={<EditIcon />}
              fullWidth
              sx={{ mt: 2 }}
            >
              Start Signature Capture
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Signature Canvas */}
      {isCapturing && (
        <Card>
          <CardContent>
            <Typography variant="subtitle2" gutterBottom>
              {getSignatureTypeLabel(selectedSignatureType)} Signature
            </Typography>

            <TextField
              fullWidth
              label="Signer Name"
              value={signerName}
              onChange={(e) => setSignerName(e.target.value)}
              margin="normal"
              size="small"
              required
            />

            <Box
              sx={{
                border: '2px dashed #ccc',
                borderRadius: 1,
                p: 1,
                mt: 2,
                mb: 2,
                backgroundColor: '#fafafa'
              }}
            >
              <Typography variant="caption" display="block" gutterBottom>
                Please sign in the area below:
              </Typography>
              <SignatureCanvas
                ref={signatureRef}
                canvasProps={{
                  width: 400,
                  height: 200,
                  className: 'signature-canvas',
                  style: {
                    border: '1px solid #ccc',
                    borderRadius: '4px',
                    backgroundColor: 'white',
                    width: '100%',
                    maxWidth: '400px'
                  }
                }}
                backgroundColor="white"
              />
            </Box>

            {signatureMetadata && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="caption" display="block">
                  Signature will be captured with the following metadata:
                </Typography>
                <Typography variant="caption" display="block" color="text.secondary">
                  Timestamp: {signatureMetadata.timestamp.toLocaleString()}
                </Typography>
                <Typography variant="caption" display="block" color="text.secondary">
                  Device: {signatureMetadata.deviceInfo}
                </Typography>
              </Box>
            )}

            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            <Box display="flex" gap={1}>
              <Button
                variant="outlined"
                onClick={handleClearSignature}
                startIcon={<ClearIcon />}
              >
                Clear
              </Button>
              <Button
                variant="contained"
                onClick={handleSaveSignature}
                startIcon={<SaveIcon />}
                disabled={!signerName.trim()}
              >
                Save Signature
              </Button>
              <Button
                variant="text"
                onClick={handleCancelCapture}
              >
                Cancel
              </Button>
            </Box>
          </CardContent>
        </Card>
      )}

      {/* Signature View Dialog */}
      <Dialog
        open={!!viewSignatureDialog}
        onClose={() => setViewSignatureDialog(null)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box display="flex" alignItems="center" gap={1}>
            {viewSignatureDialog && getSignatureTypeIcon(viewSignatureDialog.signatureType)}
            Signature Details
          </Box>
        </DialogTitle>
        <DialogContent>
          {viewSignatureDialog && (
            <Box>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2" gutterBottom>
                    Signature Information
                  </Typography>
                  <Typography variant="body2">
                    <strong>Type:</strong> {getSignatureTypeLabel(viewSignatureDialog.signatureType)}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Signer:</strong> {viewSignatureDialog.signerName}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Date:</strong> {new Date(viewSignatureDialog.timestamp).toLocaleString()}
                  </Typography>
                  {viewSignatureDialog.deviceInfo && (
                    <Typography variant="body2">
                      <strong>Device:</strong> {viewSignatureDialog.deviceInfo}
                    </Typography>
                  )}
                  {viewSignatureDialog.ipAddress && (
                    <Typography variant="body2">
                      <strong>IP Address:</strong> {viewSignatureDialog.ipAddress}
                    </Typography>
                  )}
                </Grid>
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2" gutterBottom>
                    Signature Image
                  </Typography>
                  <Box
                    component="img"
                    src={viewSignatureDialog.signatureData}
                    alt="Digital Signature"
                    sx={{
                      maxWidth: '100%',
                      height: 'auto',
                      border: '1px solid #ccc',
                      borderRadius: 1,
                      backgroundColor: 'white'
                    }}
                  />
                </Grid>
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewSignatureDialog(null)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default DigitalSignature;