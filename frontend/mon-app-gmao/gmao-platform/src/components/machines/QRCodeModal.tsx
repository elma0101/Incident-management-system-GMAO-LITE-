import React, { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  IconButton,
  Stack,
  Chip,
  Divider,
  CircularProgress,
  Alert,
  Tooltip,
  Paper,
  Snackbar
} from '@mui/material';
import {
  Close,
  LocationOn,
  QrCode,
  PictureAsPdf,
  Image as ImageIcon,
  Refresh
} from '@mui/icons-material';
// Note: saveAs is imported via the utility function
import * as QRCode from 'qrcode';
import { QRCodeData } from '../../types';
import { gmaoApi } from '../../api/gmaoApi';
import { useLanguage } from '../../contexts/LanguageContext';
import QRCodeErrorBoundary from '../common/QRCodeErrorBoundary';
import { 
  safeGenerateQRCode, 
  generateQRCodeFilename, 
  downloadBlobAsFile, 
  dataUrlToBlob 
} from '../../utils/qrCodeUtils';

interface QRCodeModalProps {
  open: boolean;
  onClose: () => void;
  qrCodeData: QRCodeData;
  machineInfo: {
    id: string;
    code: string;
    name: string;
    location?: string;
    type?: string;
    status?: string;
  };
}

const QRCodeModal: React.FC<QRCodeModalProps> = ({
  open,
  onClose,
  qrCodeData,
  machineInfo
}) => {
  const { t } = useLanguage();
  const [qrCodeImageUrl, setQrCodeImageUrl] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const generateQRCodeImage = useCallback(async (isRetry = false) => {
    try {
      setLoading(true);
      if (!isRetry) {
        setError(null);
        setRetryCount(0);
      }

      // Validate QR code content before generation
      if (!qrCodeData?.qrCodeContent) {
        throw new Error('No QR code content available');
      }

      // Generate QR code using safe utility with enhanced options
      const qrCodeDataUrl = await safeGenerateQRCode(qrCodeData.qrCodeContent, {
        width: 300,
        margin: 2,
        errorCorrectionLevel: 'M', // Medium error correction for better scanning
        rendererOpts: {
          quality: 0.92
        }
      });

      setQrCodeImageUrl(qrCodeDataUrl);
      setError(null);
      setRetryCount(0);
    } catch (err) {
      console.error('Failed to generate QR code image:', err);
      
      let errorMessage = t('qrCode.errorGenerate');
      if (err instanceof Error) {
        if (err.message.includes('content')) {
          errorMessage = t('qrCode.errorInvalidContent') || 'Invalid QR code content';
        } else if (err.message.includes('size') || err.message.includes('large')) {
          errorMessage = t('qrCode.errorContentTooLarge') || 'QR code content is too large';
        } else {
          errorMessage = err.message;
        }
      }
      
      setError(errorMessage);
      setRetryCount(prev => prev + 1);
    } finally {
      setLoading(false);
    }
  }, [qrCodeData?.qrCodeContent, t]);

  // Generate QR code image when modal opens or data changes
  useEffect(() => {
    if (open && qrCodeData?.qrCodeContent) {
      generateQRCodeImage();
    }
  }, [open, qrCodeData, generateQRCodeImage]);

  const handleRetryGeneration = useCallback(() => {
    generateQRCodeImage(true);
  }, [generateQRCodeImage]);

  const handleDownloadPng = async () => {
    try {
      setDownloadingPng(true);
      setError(null);
      
      let blob: Blob;
      
      if (qrCodeImageUrl) {
        // Convert existing data URL to blob using utility function
        blob = await dataUrlToBlob(qrCodeImageUrl);
      } else {
        // Fallback: generate QR code directly for download with high quality
        const dataUrl = await QRCode.toDataURL(qrCodeData.qrCodeContent, {
          width: 512, // Higher resolution for download (512x512)
          margin: 3,
          color: {
            dark: '#000000',
            light: '#FFFFFF'
          },
          errorCorrectionLevel: 'M' as const, // Medium error correction for reliability
          type: 'image/png' as const
        });
        
        // Convert data URL to blob using utility function
        blob = await dataUrlToBlob(dataUrl);
      }
      
      // Generate proper filename with machine code and timestamp
      const filename = generateQRCodeFilename(machineInfo.code, new Date(), 'png');
      
      // Download the file using utility function with callbacks
      await downloadBlobAsFile(
        blob,
        filename,
        (downloadedFilename) => {
          setSuccessMessage(
            t('qrCode.downloadSuccess') || 
            `QR code downloaded successfully as ${downloadedFilename}`
          );
        },
        (downloadError) => {
          throw downloadError; // Re-throw to be caught by outer catch block
        }
      );
      
    } catch (err) {
      console.error('Failed to download PNG:', err);
      
      let errorMessage = t('qrCode.errorDownload') || 'Failed to download QR code';
      
      if (err instanceof Error) {
        if (err.message.includes('network') || err.message.includes('fetch')) {
          errorMessage = t('common.networkError') || 'Network error during download';
        } else if (err.message.includes('blob') || err.message.includes('file')) {
          errorMessage = t('qrCode.errorFileGeneration') || 'Failed to generate download file';
        } else if (err.message.includes('empty')) {
          errorMessage = t('qrCode.errorEmptyFile') || 'Generated file is empty';
        } else if (err.message.includes('Invalid')) {
          errorMessage = t('qrCode.errorInvalidData') || 'Invalid QR code data for download';
        } else {
          errorMessage = err.message;
        }
      }
      
      setError(errorMessage);
    } finally {
      setDownloadingPng(false);
    }
  };

  const handleDownloadPdf = async () => {
    try {
      setDownloadingPdf(true);
      setError(null);
      
      // Try to use backend PDF download endpoint first
      if (qrCodeData.downloadUrl) {
        try {
          const response = await fetch(qrCodeData.downloadUrl, {
            headers: {
              'Accept': 'application/pdf',
              'Authorization': `Bearer ${gmaoApi.getToken()}`
            }
          });
          
          if (response.ok) {
            const blob = await response.blob();
            
            // Validate that we received a PDF
            if (blob.type !== 'application/pdf' && blob.size > 0) {
              console.warn('Expected PDF but received:', blob.type);
            }
            
            // Generate proper filename for PDF
            const filename = generateQRCodeFilename(machineInfo.code, new Date(), 'pdf');
            
            // Download using utility function
            await downloadBlobAsFile(
              blob,
              filename,
              (downloadedFilename) => {
                setSuccessMessage(
                  t('qrCode.downloadSuccess') || 
                  `QR code PDF downloaded successfully as ${downloadedFilename}`
                );
              },
              (downloadError) => {
                throw downloadError; // Re-throw to be caught by outer catch block
              }
            );
            
            return; // Success, exit function
          } else {
            throw new Error(`PDF download failed: ${response.status} ${response.statusText}`);
          }
        } catch (pdfError) {
          console.warn('PDF download from server failed, falling back to PNG:', pdfError);
          
          // Show warning that PDF is not available
          setError(
            t('qrCode.pdfNotAvailable') || 
            'PDF download not available from server, downloading as PNG instead'
          );
          
          // Small delay to show the message before starting PNG download
          setTimeout(async () => {
            try {
              await handleDownloadPng();
            } catch (fallbackError) {
              console.error('PNG fallback also failed:', fallbackError);
              setError(
                t('qrCode.errorDownloadFallback') || 
                'Both PDF and PNG download failed. Please try again.'
              );
            }
          }, 1500);
          
          return;
        }
      }
      
      // No download URL available, fallback to PNG
      setError(
        t('qrCode.pdfNotAvailable') || 
        'PDF download not available, downloading as PNG instead'
      );
      
      // Small delay to show the message
      setTimeout(async () => {
        try {
          await handleDownloadPng();
        } catch (fallbackError) {
          console.error('PNG fallback failed:', fallbackError);
          setError(
            t('qrCode.errorDownloadFallback') || 
            'Download failed. Please try again.'
          );
        }
      }, 1500);
      
    } catch (err) {
      console.error('Failed to download PDF:', err);
      
      let errorMessage = t('qrCode.errorDownload') || 'Failed to download QR code PDF';
      
      if (err instanceof Error) {
        if (err.message.includes('network') || err.message.includes('fetch')) {
          errorMessage = t('common.networkError') || 'Network error during download';
        } else if (err.message.includes('401') || err.message.includes('403')) {
          errorMessage = t('auth.errorUnauthorized') || 'Authentication required for download';
        } else if (err.message.includes('404')) {
          errorMessage = t('qrCode.errorNotFound') || 'QR code file not found on server';
        } else {
          errorMessage = err.message;
        }
      }
      
      setError(errorMessage);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleClose = () => {
    setError(null);
    setSuccessMessage(null);
    setRetryCount(0);
    onClose();
  };

  // Parse QR code content to display machine information
  const parsedContent = React.useMemo(() => {
    try {
      return JSON.parse(qrCodeData.qrCodeContent);
    } catch {
      return null;
    }
  }, [qrCodeData.qrCodeContent]);

  return (
    <QRCodeErrorBoundary onRetry={handleRetryGeneration}>
      <Dialog
        open={open}
        onClose={handleClose}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 2 }
        }}
      >
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <QrCode color="primary" />
          <Typography variant="h6">
            QR Code - {machineInfo.name}
          </Typography>
        </Stack>
        <IconButton onClick={handleClose} size="small">
          <Close />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={3}>
          {/* Error Alert with Retry */}
          {error && (
            <Alert 
              severity="error" 
              onClose={() => setError(null)}
              sx={{ mb: 2 }}
              action={
                retryCount < 3 && !error.includes('Authentication') && !error.includes('Invalid') ? (
                  <Button
                    color="inherit"
                    size="small"
                    onClick={handleRetryGeneration}
                    disabled={loading}
                    startIcon={loading ? <CircularProgress size={12} /> : <Refresh />}
                  >
                    {loading ? t('common.retrying') || 'Retrying...' : t('common.retry')}
                  </Button>
                ) : undefined
              }
            >
              <Box>
                {error}
                {retryCount > 0 && retryCount < 3 && (
                  <Typography variant="caption" display="block" sx={{ mt: 0.5, opacity: 0.8 }}>
                    {t('common.retryAttempt') || 'Retry attempt'}: {retryCount}/3
                  </Typography>
                )}
              </Box>
            </Alert>
          )}

          {/* Machine Information */}
          <Paper sx={{ p: 2, bgcolor: 'background.default' }}>
            <Typography variant="subtitle2" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <LocationOn fontSize="small" color="primary" />
              Machine Information
            </Typography>
            
            <Stack spacing={1}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="body2" color="text.secondary">Code:</Typography>
                <Typography variant="body2" fontWeight="medium">{machineInfo.code}</Typography>
              </Stack>
              
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="body2" color="text.secondary">Name:</Typography>
                <Typography variant="body2" fontWeight="medium">{machineInfo.name}</Typography>
              </Stack>
              
              {machineInfo.location && (
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="body2" color="text.secondary">Location:</Typography>
                  <Typography variant="body2" fontWeight="medium">{machineInfo.location}</Typography>
                </Stack>
              )}
              
              {machineInfo.type && (
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="body2" color="text.secondary">Type:</Typography>
                  <Typography variant="body2" fontWeight="medium">{machineInfo.type}</Typography>
                </Stack>
              )}
              
              {machineInfo.status && (
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="body2" color="text.secondary">Status:</Typography>
                  <Chip
                    label={machineInfo.status}
                    size="small"
                    color={
                      machineInfo.status === 'operational' || machineInfo.status === 'active'
                        ? 'success'
                        : machineInfo.status === 'maintenance' || machineInfo.status === 'under_maintenance'
                        ? 'warning'
                        : 'error'
                    }
                    variant="filled"
                  />
                </Stack>
              )}
            </Stack>
          </Paper>

          <Divider />

          {/* QR Code Display */}
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 2 }}>
            <Typography variant="subtitle1" gutterBottom>
              QR Code
            </Typography>
            
            {loading ? (
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 4 }}>
                <CircularProgress size={40} />
                <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                  Generating QR code...
                </Typography>
              </Box>
            ) : qrCodeImageUrl ? (
              <Box
                sx={{
                  p: 2,
                  bgcolor: 'white',
                  borderRadius: 1,
                  border: 1,
                  borderColor: 'divider',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center'
                }}
              >
                <img
                  src={qrCodeImageUrl}
                  alt={`QR Code for ${machineInfo.name}`}
                  style={{
                    width: '250px',
                    height: '250px',
                    display: 'block'
                  }}
                />
              </Box>
            ) : (
              <Alert 
                severity="warning" 
                action={
                  <Button
                    color="inherit"
                    size="small"
                    onClick={handleRetryGeneration}
                    disabled={loading}
                    startIcon={<Refresh />}
                  >
                    {t('common.retry')}
                  </Button>
                }
              >
                <Box>
                  <Typography variant="body2">
                    {t('qrCode.errorGenerate')}
                  </Typography>
                  <Typography variant="caption" display="block" sx={{ mt: 0.5 }}>
                    {t('qrCode.clickRetryGenerate') || 'Click retry to generate the QR code again'}
                  </Typography>
                </Box>
              </Alert>
            )}
            
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, textAlign: 'center' }}>
              Scan this QR code to access machine information
            </Typography>
          </Box>

          {/* QR Code Content Information */}
          {parsedContent && (
            <Paper sx={{ p: 2, bgcolor: 'background.default' }}>
              <Typography variant="subtitle2" gutterBottom>
                QR Code Content
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>
                {JSON.stringify(parsedContent, null, 2)}
              </Typography>
            </Paper>
          )}

          {/* Generation Information */}
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="caption" color="text.secondary">
              Generated on: {new Date(qrCodeData.createdAt).toLocaleString()}
            </Typography>
          </Box>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ p: 2, gap: 1 }}>
        <Button
          variant="outlined"
          onClick={handleClose}
          sx={{ minWidth: 100 }}
        >
          Close
        </Button>
        
        <Tooltip title="Download as PNG image">
          <Button
            variant="contained"
            startIcon={downloadingPng ? <CircularProgress size={16} /> : <ImageIcon />}
            onClick={handleDownloadPng}
            disabled={loading || downloadingPng || !qrCodeImageUrl}
            sx={{ minWidth: 120 }}
          >
            {downloadingPng ? 'Downloading...' : 'PNG'}
          </Button>
        </Tooltip>
        
        <Tooltip title="Download as PDF document">
          <Button
            variant="contained"
            startIcon={downloadingPdf ? <CircularProgress size={16} /> : <PictureAsPdf />}
            onClick={handleDownloadPdf}
            disabled={loading || downloadingPdf || !qrCodeImageUrl}
            sx={{ minWidth: 120 }}
          >
            {downloadingPdf ? 'Downloading...' : 'PDF'}
          </Button>
        </Tooltip>
      </DialogActions>

      {/* Success Message Snackbar */}
      <Snackbar
        open={!!successMessage}
        autoHideDuration={4000}
        onClose={() => setSuccessMessage(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert 
          onClose={() => setSuccessMessage(null)} 
          severity="success" 
          sx={{ width: '100%' }}
        >
          {successMessage}
        </Alert>
      </Snackbar>
      </Dialog>
    </QRCodeErrorBoundary>
  );
};

export default QRCodeModal;