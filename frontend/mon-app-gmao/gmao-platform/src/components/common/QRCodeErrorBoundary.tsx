import { Component, ErrorInfo, ReactNode } from 'react';
import { Alert, Button, Box, Typography } from '@mui/material';
import { Refresh, Warning } from '@mui/icons-material';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onRetry?: () => void;
}

interface State {
  hasError: boolean;
  error?: Error;
  errorInfo?: ErrorInfo;
}

class QRCodeErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    // Update state so the next render will show the fallback UI
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log the error for debugging
    console.error('QR Code Error Boundary caught an error:', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  handleRetry = () => {
    // Reset the error boundary state
    this.setState({ hasError: false, error: undefined, errorInfo: undefined });
    
    // Call the retry callback if provided
    if (this.props.onRetry) {
      this.props.onRetry();
    }
  };

  render() {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default error UI
      return (
        <Alert 
          severity="error" 
          sx={{ m: 2 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={this.handleRetry}
              startIcon={<Refresh />}
            >
              Retry
            </Button>
          }
        >
          <Box>
            <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Warning fontSize="small" />
              QR Code Component Error
            </Typography>
            <Typography variant="caption" display="block" sx={{ mt: 0.5, opacity: 0.8 }}>
              {this.state.error?.message || 'An unexpected error occurred while rendering the QR code component.'}
            </Typography>
            {process.env.NODE_ENV === 'development' && this.state.errorInfo && (
              <Typography variant="caption" display="block" sx={{ mt: 1, fontFamily: 'monospace', fontSize: '0.7rem' }}>
                {this.state.errorInfo.componentStack}
              </Typography>
            )}
          </Box>
        </Alert>
      );
    }

    return this.props.children;
  }
}

export default QRCodeErrorBoundary;