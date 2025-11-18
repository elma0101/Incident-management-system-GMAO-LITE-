import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Rating,
  TextField,
  FormControlLabel,
  Checkbox,
  Grid,
  Alert,
  Chip
} from '@mui/material';
import { Star, StarBorder, ThumbUp, ThumbDown } from '@mui/icons-material';
import { CustomerSatisfaction, WorkOrder } from '../../types';

interface CustomerSatisfactionModalProps {
  open: boolean;
  workOrder: WorkOrder;
  onClose: () => void;
  onSubmit: (satisfaction: CustomerSatisfaction) => void;
  customerInfo?: {
    id?: string;
    name?: string;
  };
}

export const CustomerSatisfactionModal: React.FC<CustomerSatisfactionModalProps> = ({
  open,
  workOrder,
  onClose,
  onSubmit,
  customerInfo
}) => {
  const [rating, setRating] = useState<number>(0);
  const [feedback, setFeedback] = useState('');
  const [wouldRecommend, setWouldRecommend] = useState<boolean | null>(null);
  const [followUpRequested, setFollowUpRequested] = useState(false);
  const [customerName, setCustomerName] = useState(customerInfo?.name || '');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) {
      return; // Require rating
    }

    setSubmitting(true);

    const satisfaction: CustomerSatisfaction = {
      id: `satisfaction_${Date.now()}`,
      workOrderId: workOrder.id,
      customerId: customerInfo?.id,
      customerName: customerName.trim() || undefined,
      rating,
      feedback: feedback.trim() || undefined,
      wouldRecommend: wouldRecommend ?? false,
      submittedAt: new Date(),
      followUpRequested
    };

    try {
      await onSubmit(satisfaction);
      handleClose();
    } catch (error) {
      console.error('Error submitting customer satisfaction:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    // Reset form
    setRating(0);
    setFeedback('');
    setWouldRecommend(null);
    setFollowUpRequested(false);
    setCustomerName(customerInfo?.name || '');
    onClose();
  };

  const getRatingDescription = (value: number) => {
    switch (value) {
      case 1: return 'Very Dissatisfied';
      case 2: return 'Dissatisfied';
      case 3: return 'Neutral';
      case 4: return 'Satisfied';
      case 5: return 'Very Satisfied';
      default: return 'No rating';
    }
  };

  const isFormValid = rating > 0;

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Typography variant="h6">
          Customer Satisfaction Survey
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Work Order: {workOrder.title}
        </Typography>
      </DialogTitle>

      <DialogContent>
        <Box sx={{ py: 2 }}>
          <Alert severity="info" sx={{ mb: 3 }}>
            Your feedback helps us improve our maintenance services. Please rate your satisfaction with the completed work.
          </Alert>

          <Grid container spacing={3}>
            {/* Customer Name */}
            {!customerInfo?.name && (
              <Grid item xs={12}>
                <TextField
                  label="Your Name (Optional)"
                  fullWidth
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  variant="outlined"
                />
              </Grid>
            )}

            {/* Work Order Details */}
            <Grid item xs={12}>
              <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Work Completed:
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {workOrder.description}
                </Typography>
                <Box sx={{ mt: 1, display: 'flex', gap: 1 }}>
                  <Chip label={workOrder.equipment} size="small" />
                  <Chip label={workOrder.location} size="small" />
                </Box>
              </Box>
            </Grid>

            {/* Satisfaction Rating */}
            <Grid item xs={12}>
              <Typography variant="subtitle1" gutterBottom>
                Overall Satisfaction *
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                <Rating
                  value={rating}
                  onChange={(event, newValue) => setRating(newValue || 0)}
                  size="large"
                  icon={<Star fontSize="inherit" />}
                  emptyIcon={<StarBorder fontSize="inherit" />}
                />
                <Typography variant="body2" color="text.secondary">
                  {getRatingDescription(rating)}
                </Typography>
              </Box>
              <Typography variant="caption" color="text.secondary">
                Rate your satisfaction with the maintenance work performed
              </Typography>
            </Grid>

            {/* Would Recommend */}
            <Grid item xs={12}>
              <Typography variant="subtitle2" gutterBottom>
                Would you recommend our maintenance services?
              </Typography>
              <Box sx={{ display: 'flex', gap: 2 }}>
                <Button
                  variant={wouldRecommend === true ? 'contained' : 'outlined'}
                  color="success"
                  startIcon={<ThumbUp />}
                  onClick={() => setWouldRecommend(true)}
                >
                  Yes
                </Button>
                <Button
                  variant={wouldRecommend === false ? 'contained' : 'outlined'}
                  color="error"
                  startIcon={<ThumbDown />}
                  onClick={() => setWouldRecommend(false)}
                >
                  No
                </Button>
              </Box>
            </Grid>

            {/* Feedback */}
            <Grid item xs={12}>
              <TextField
                label="Additional Feedback"
                multiline
                rows={4}
                fullWidth
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Please share any additional comments about the service you received..."
                variant="outlined"
              />
            </Grid>

            {/* Follow-up Request */}
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={followUpRequested}
                    onChange={(e) => setFollowUpRequested(e.target.checked)}
                  />
                }
                label="Request follow-up contact"
              />
              <Typography variant="caption" display="block" color="text.secondary">
                Check if you would like someone to contact you about this work
              </Typography>
            </Grid>

            {/* Privacy Notice */}
            <Grid item xs={12}>
              <Alert severity="info" variant="outlined">
                <Typography variant="caption">
                  Your feedback will be used to improve our services and may be shared with the maintenance team for quality improvement purposes.
                </Typography>
              </Alert>
            </Grid>
          </Grid>
        </Box>
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose} disabled={submitting}>
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={!isFormValid || submitting}
        >
          {submitting ? 'Submitting...' : 'Submit Feedback'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CustomerSatisfactionModal;