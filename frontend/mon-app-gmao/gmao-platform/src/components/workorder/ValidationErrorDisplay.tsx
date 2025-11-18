import React from 'react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  ValidationError, 
  ValidationWarning, 
  ValidationResult 
} from '../../services/workOrderValidation';
import { 
  ErrorRecoveryResult, 
  RecoveryAction 
} from '../../services/workOrderErrorRecovery';
import { AlertTriangle, XCircle, Info, RefreshCw, Undo, Settings, SkipForward } from 'lucide-react';

interface ValidationErrorDisplayProps {
  validationResult?: ValidationResult | null;
  errorRecoveryResult?: ErrorRecoveryResult | null;
  onRecoveryAction?: (action: RecoveryAction) => void;
  onDismiss?: () => void;
  className?: string;
}

export const ValidationErrorDisplay: React.FC<ValidationErrorDisplayProps> = ({
  validationResult,
  errorRecoveryResult,
  onRecoveryAction,
  onDismiss,
  className = ''
}) => {
  const hasErrors = validationResult?.errors.length || 0 > 0;
  const hasWarnings = validationResult?.warnings.length || 0 > 0;
  const hasRecoveryActions = errorRecoveryResult?.actions.length || 0 > 0;

  if (!hasErrors && !hasWarnings && !errorRecoveryResult) {
    return null;
  }

  const getActionIcon = (actionType: string) => {
    switch (actionType) {
      case 'retry':
        return <RefreshCw className="h-4 w-4" />;
      case 'rollback':
        return <Undo className="h-4 w-4" />;
      case 'manual':
        return <Settings className="h-4 w-4" />;
      case 'skip':
        return <SkipForward className="h-4 w-4" />;
      default:
        return <Info className="h-4 w-4" />;
    }
  };

  const getActionVariant = (actionType: string) => {
    switch (actionType) {
      case 'retry':
        return 'default';
      case 'rollback':
        return 'destructive';
      case 'manual':
        return 'secondary';
      case 'skip':
        return 'outline';
      default:
        return 'default';
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Validation Errors */}
      {hasErrors && (
        <Alert variant="destructive">
          <XCircle className="h-4 w-4" />
          <AlertTitle>Validation Errors</AlertTitle>
          <AlertDescription>
            <div className="mt-2 space-y-2">
              {validationResult!.errors.map((error: ValidationError, index: number) => (
                <div key={index} className="flex items-start space-x-2">
                  <Badge variant="destructive" className="text-xs">
                    {error.code}
                  </Badge>
                  <div className="flex-1">
                    <div className="font-medium text-sm">{error.field}</div>
                    <div className="text-sm text-muted-foreground">{error.message}</div>
                  </div>
                </div>
              ))}
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Validation Warnings */}
      {hasWarnings && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Warnings</AlertTitle>
          <AlertDescription>
            <div className="mt-2 space-y-2">
              {validationResult!.warnings.map((warning: ValidationWarning, index: number) => (
                <div key={index} className="flex items-start space-x-2">
                  <Badge variant="secondary" className="text-xs">
                    {warning.code}
                  </Badge>
                  <div className="flex-1">
                    <div className="font-medium text-sm">{warning.field}</div>
                    <div className="text-sm text-muted-foreground">{warning.message}</div>
                  </div>
                </div>
              ))}
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Error Recovery */}
      {errorRecoveryResult && (
        <Alert variant={errorRecoveryResult.recovered ? "default" : "destructive"}>
          <Info className="h-4 w-4" />
          <AlertTitle>
            {errorRecoveryResult.recovered ? 'Recovery Successful' : 'Error Recovery Options'}
          </AlertTitle>
          <AlertDescription>
            <div className="mt-2">
              <p className="text-sm mb-3">{errorRecoveryResult.message}</p>
              
              {hasRecoveryActions && (
                <div className="space-y-2">
                  <div className="text-sm font-medium">Available Actions:</div>
                  <div className="flex flex-wrap gap-2">
                    {errorRecoveryResult.actions.map((action: RecoveryAction, index: number) => (
                      <Button
                        key={index}
                        variant={getActionVariant(action.type)}
                        size="sm"
                        onClick={() => onRecoveryAction?.(action)}
                        className="flex items-center space-x-1"
                      >
                        {getActionIcon(action.type)}
                        <span>{action.description}</span>
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Dismiss Button */}
      {onDismiss && (
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={onDismiss}>
            Dismiss
          </Button>
        </div>
      )}
    </div>
  );
};

export default ValidationErrorDisplay;