import React, { useEffect, useState } from 'react';
import { checkApiHealth } from '../api/gmaoApi';

const ApiTest: React.FC = () => {
  const [status, setStatus] = useState<string>('Testing...');

  useEffect(() => {
    const testConnection = async () => {
      try {
        const healthData = await checkApiHealth();
        setStatus(`API Connection Successful: ${JSON.stringify(healthData, null, 2)}`);
      } catch (error: any) {
        setStatus(`API Connection Failed: ${error?.message || 'Unknown error'}`);
      }
    };

    testConnection();
  }, []);

  return (
    <div style={{ padding: 20 }}>
      <h2>API Connection Test</h2>
      <pre>{status}</pre>
    </div>
  );
};

export default ApiTest;
