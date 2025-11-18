import React, { useState, useCallback } from 'react';
import { IconButton, Tooltip, CircularProgress, Alert, Snackbar, Button } from '@mui/material';
import { QrCode, Refresh } from '@mui/icons-material';
import { gmaoApi } from '../../api/gmaoApi';
import { QRCodeData } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import QRCodeErrorBoundary from '../common/QRCodeErrorBoundary';

interface QRCodeButtonProps {
  machineId: string;
  machineCode?: string;
  machineName?: string;
  onQRCodeGenerated?: (qrCodeData: QRCodeData) => void;
  disabled?: boolean;
}

const QRCodeButton: React.FC<QRCodeButtonProps> = ({
  machineId,
  onQRCodeGenerated,
  disabled = false
}) => {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const handleQRCodeClick = useCallback(async (isRetry = false) => {
    if (loading || disabled) return;

    setLoading(true);
    if (!isRetry) {
      setError(null);
      setRetryCount(0);
    }

    try {
      // First try to get existing QR code, if not found, generate new one
      let qrCodeData: QRCodeData;
      
      try {
        qrCodeData = await gmaoApi.getQRCode(machineId);
      } catch (getError) {
        // If QR code doesn't exist, generate a new one
        console.log('QR code not found, generating new one...');
        qrCodeData = await gmaoApi.generateQRCode(machineId);
      }

      // Call the callback with the QR code data
      onQRCodeGenerated?.(qrCodeData);
      
      // Reset error state on success
      setError(null);
      setRetryCount(0);
      
    } catch (err) {
      console.error('QR Code operation failed:', err);
      
      // Enhanced error handling with specific error types
      let errorMessage = t('qrCode.errorGenerate');
      
      if (err instanceof Error) {
        if (err.message.includes('network') || err.message.includes('fetch')) {
          errorMessage = t('common.networkError') || 'Network error. Please check your connection.';
        } else if (err.message.includes('Authentication')) {
          errorMessage = t('common.authError') || 'Authentication required. Please log in again.';
        } else if (err.message.includes('Equipment not found')) {
          errorMessage = t('machines.equipmentNotFound') || 'Equipment not found. Please refresh the page.';
        } else if (err.message.includes('timeout')) {
          errorMessage = t('common.timeoutError') || 'Request timed out. Please try again.';
        } else {
          errorMessage = err.message;
        }
      }
      
      setError(errorMessage);
      setRetryCount(prev => prev + 1);
    } finally {
      setLoading(false);
    }
  }, [machineId, onQRCodeGenerated, disabled, loading, t]);

  const handleRetry = useCallback(() => {
    handleQRCodeClick(true);
  }, [handleQRCodeClick]);

  const handleCloseError = () => {
    setError(null);
  };

  return (
    <QRCodeErrorBoundary onRetry={() => handleQRCodeClick()}>
      <Tooltip 
        title={loading ? t('machines.generatingQRCode') : t('machines.generateQRCode')}
        arrow
      >
        <span>
          <IconButton
            size="small"
            onClick={() => handleQRCodeClick()}
            disabled={loading || disabled}
            sx={{
              color: 'primary.main',
              '&:hover': {
                backgroundColor: 'primary.light',
                color: 'primary.contrastText',
              },
              '&:disabled': {
                color: 'action.disabled',
              },
            }}
          >
            {loading ? (
              <CircularProgress size={20} />
            ) : (
              <QrCode fontSize="small" />
            )}
          </IconButton>
        </span>
      </Tooltip>

      {/* Enhanced Error Snackbar with Retry */}
      <Snackbar
        open={!!error}
        autoHideDuration={error?.includes('Authentication') ? null : 8000}
        onClose={handleCloseError}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert 
          onClose={handleCloseError} 
          severity="error" 
          sx={{ width: '100%' }}
          action={
            retryCount < 3 && !error?.includes('Authentication') && !error?.includes('Equipment not found') ? (
              <Button
                color="inherit"
                size="small"
                onClick={handleRetry}
                disabled={loading}
                startIcon={loading ? <CircularProgress size={12} /> : <Refresh />}
              >
                {loading ? t('common.retrying') || 'Retrying...' : t('common.retry')}
              </Button>
            ) : undefined
          }
        >
          {error}
          {retryCount > 0 && retryCount < 3 && (
            <div style={{ fontSize: '0.75rem', marginTop: '4px', opacity: 0.8 }}>
              {t('common.retryAttempt') || 'Retry attempt'}: {retryCount}/3
            </div>
          )}
        </Alert>
      </Snackbar>
    </QRCodeErrorBoundary>
  );
};

export default QRCodeButton;