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
  Divider,
  Alert
} from '@mui/material';
import { Star, StarBorder } from '@mui/icons-material';
import { QualityRating, WorkOrder } from '../../types';

interface QualityRatingModalProps {
  open: boolean;
  workOrder: WorkOrder;
  onClose: () => void;
  onSubmit: (rating: QualityRating) => void;
  currentUser: {
    id: string;
    name: string;
  };
}

export const QualityRatingModal: React.FC<QualityRatingModalProps> = ({
  open,
  workOrder,
  onClose,
  onSubmit,
  currentUser
}) => {
  const [overallRating, setOverallRating] = useState<number>(0);
  const [workQuality, setWorkQuality] = useState<number>(0);
  const [timeliness, setTimeliness] = useState<number>(0);
  const [communication, setCommunication] = useState<number>(0);
  const [problemSolving, setProblemSolving] = useState<number>(0);
  const [comments, setComments] = useState('');
  const [followUpRequired, setFollowUpRequired] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (overallRating === 0) {
      return; // Require at least overall rating
    }

    setSubmitting(true);

    const rating: QualityRating = {
      id: `rating_${Date.now()}`,
      workOrderId: workOrder.id,
      ratedBy: currentUser.id,
      ratedAt: new Date(),
      overallRating,
      workQuality,
      timeliness,
      communication,
      problemSolving,
      comments: comments.trim() || undefined,
      followUpRequired
    };

    try {
      await onSubmit(rating);
      handleClose();
    } catch (error) {
      console.error('Error submitting quality rating:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    // Reset form
    setOverallRating(0);
    setWorkQuality(0);
    setTimeliness(0);
    setCommunication(0);
    setProblemSolving(0);
    setComments('');
    setFollowUpRequired(false);
    onClose();
  };

  const isFormValid = overallRating > 0;

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Typography variant="h6">
          Rate Work Order Quality
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Work Order: {workOrder.title}
        </Typography>
      </DialogTitle>

      <DialogContent>
        <Box sx={{ py: 2 }}>
          <Alert severity="info" sx={{ mb: 3 }}>
            Please rate the quality of work performed for this work order. Your feedback helps improve our maintenance processes.
          </Alert>

          <Grid container spacing={3}>
            {/* Overall Rating */}
            <Grid item xs={12}>
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle1" gutterBottom>
                  Overall Rating *
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Rating
                    value={overallRating}
                    onChange={(event, newValue) => setOverallRating(newValue || 0)}
                    size="large"
                    icon={<Star fontSize="inherit" />}
                    emptyIcon={<StarBorder fontSize="inherit" />}
                  />
                  <Typography variant="body2" color="text.secondary">
                    {overallRating === 0 && 'No rating'}
                    {overallRating === 1 && 'Poor'}
                    {overallRating === 2 && 'Fair'}
                    {overallRating === 3 && 'Good'}
                    {overallRating === 4 && 'Very Good'}
                    {overallRating === 5 && 'Excellent'}
                  </Typography>
                </Box>
              </Box>
            </Grid>

            <Grid item xs={12}>
              <Divider />
            </Grid>

            {/* Detailed Ratings */}
            <Grid item xs={12} md={6}>
              <Typography variant="subtitle2" gutterBottom>
                Work Quality
              </Typography>
              <Rating
                value={workQuality}
                onChange={(event, newValue) => setWorkQuality(newValue || 0)}
                icon={<Star fontSize="inherit" />}
                emptyIcon={<StarBorder fontSize="inherit" />}
              />
              <Typography variant="caption" display="block" color="text.secondary">
                Technical execution and attention to detail
              </Typography>
            </Grid>

            <Grid item xs={12} md={6}>
              <Typography variant="subtitle2" gutterBottom>
                Timeliness
              </Typography>
              <Rating
                value={timeliness}
                onChange={(event, newValue) => setTimeliness(newValue || 0)}
                icon={<Star fontSize="inherit" />}
                emptyIcon={<StarBorder fontSize="inherit" />}
              />
              <Typography variant="caption" display="block" color="text.secondary">
                Completion within expected timeframe
              </Typography>
            </Grid>

            <Grid item xs={12} md={6}>
              <Typography variant="subtitle2" gutterBottom>
                Communication
              </Typography>
              <Rating
                value={communication}
                onChange={(event, newValue) => setCommunication(newValue || 0)}
                icon={<Star fontSize="inherit" />}
                emptyIcon={<StarBorder fontSize="inherit" />}
              />
              <Typography variant="caption" display="block" color="text.secondary">
                Updates and information sharing
              </Typography>
            </Grid>

            <Grid item xs={12} md={6}>
              <Typography variant="subtitle2" gutterBottom>
                Problem Solving
              </Typography>
              <Rating
                value={problemSolving}
                onChange={(event, newValue) => setProblemSolving(newValue || 0)}
                icon={<Star fontSize="inherit" />}
                emptyIcon={<StarBorder fontSize="inherit" />}
              />
              <Typography variant="caption" display="block" color="text.secondary">
                Handling of unexpected issues
              </Typography>
            </Grid>

            <Grid item xs={12}>
              <Divider />
            </Grid>

            {/* Comments */}
            <Grid item xs={12}>
              <TextField
                label="Comments"
                multiline
                rows={4}
                fullWidth
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Additional feedback about the work performed..."
                variant="outlined"
              />
            </Grid>

            {/* Follow-up Required */}
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={followUpRequired}
                    onChange={(e) => setFollowUpRequired(e.target.checked)}
                  />
                }
                label="Follow-up required"
              />
              <Typography variant="caption" display="block" color="text.secondary">
                Check if this work order requires additional attention or follow-up actions
              </Typography>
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
          {submitting ? 'Submitting...' : 'Submit Rating'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default QualityRatingModal;