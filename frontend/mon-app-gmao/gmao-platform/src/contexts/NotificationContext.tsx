import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Snackbar, Alert } from '@mui/material';
import { io, Socket } from 'socket.io-client';

// Work Order notification event types
export enum WorkOrderNotificationEvent {
  WORK_ORDER_ASSIGNED = 'work_order.assigned',
  WORK_ORDER_STARTED = 'work_order.started',
  WORK_ORDER_PAUSED = 'work_order.paused',
  WORK_ORDER_RESUMED = 'work_order.resumed',
  WORK_ORDER_COMPLETED = 'work_order.completed',
  WORK_ORDER_VERIFIED = 'work_order.verified',
  WORK_ORDER_OVERDUE = 'work_order.overdue',
  WORK_ORDER_CANCELLED = 'work_order.cancelled',
  MATERIAL_CONSUMED = 'work_order.material_consumed',
  SIGNATURE_REQUIRED = 'work_order.signature_required',
  SIGNATURE_COMPLETED = 'work_order.signature_completed'
}

// Notification priority levels
export enum NotificationPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent'
}

// Notification categories for filtering
export enum NotificationCategory {
  WORK_ORDER = 'work_order',
  TASK = 'task',
  SYSTEM = 'system',
  MAINTENANCE = 'maintenance'
}

export interface NotificationMessage {
  id: string;
  event: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  title: string;
  message: string;
  timestamp: string;
  data: any;
  read: boolean;
  userId?: string;
  workOrderId?: string;
  taskId?: string;
}

export interface NotificationPreferences {
  workOrderAssignments: boolean;
  workOrderUpdates: boolean;
  materialAlerts: boolean;
  signatureRequests: boolean;
  overdueAlerts: boolean;
  systemNotifications: boolean;
  soundEnabled: boolean;
  desktopNotifications: boolean;
}

export interface NotificationFilter {
  categories: NotificationCategory[];
  priorities: NotificationPriority[];
  read?: boolean;
  dateRange?: {
    start: Date;
    end: Date;
  };
}

interface NotificationContextValue {
  // Connection state
  isConnected: boolean;
  connectionError: string | null;
  
  // Messages
  lastMessage: NotificationMessage | null;
  messages: NotificationMessage[];
  unreadCount: number;
  
  // Filtering and preferences
  preferences: NotificationPreferences;
  filter: NotificationFilter;
  filteredMessages: NotificationMessage[];
  
  // Actions
  connect: () => void;
  disconnect: () => void;
  markAsRead: (messageId: string) => void;
  markAllRead: () => void;
  deleteMessage: (messageId: string) => void;
  clearAll: () => void;
  updatePreferences: (preferences: Partial<NotificationPreferences>) => void;
  updateFilter: (filter: Partial<NotificationFilter>) => void;
  
  // Offline support
  queuedMessages: NotificationMessage[];
  syncOfflineMessages: () => void;
}

const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

export const useNotifications = (): NotificationContextValue => {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return ctx;
};

// Configuration
const SOCKET_URL = 'http://localhost:8000';
const STORAGE_KEYS = {
  PREFERENCES: 'notification_preferences',
  OFFLINE_QUEUE: 'notification_offline_queue',
  MESSAGES: 'notification_messages'
};

// Default preferences
const DEFAULT_PREFERENCES: NotificationPreferences = {
  workOrderAssignments: true,
  workOrderUpdates: true,
  materialAlerts: true,
  signatureRequests: true,
  overdueAlerts: true,
  systemNotifications: true,
  soundEnabled: true,
  desktopNotifications: false
};

// Default filter
const DEFAULT_FILTER: NotificationFilter = {
  categories: Object.values(NotificationCategory),
  priorities: Object.values(NotificationPriority)
};

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [lastMessage, setLastMessage] = useState<NotificationMessage | null>(null);
  const [messages, setMessages] = useState<NotificationMessage[]>([]);
  const [queuedMessages, setQueuedMessages] = useState<NotificationMessage[]>([]);
  const [preferences, setPreferences] = useState<NotificationPreferences>(DEFAULT_PREFERENCES);
  const [filter, setFilter] = useState<NotificationFilter>(DEFAULT_FILTER);

  // Load preferences and messages from localStorage
  useEffect(() => {
    const savedPreferences = localStorage.getItem(STORAGE_KEYS.PREFERENCES);
    if (savedPreferences) {
      try {
        setPreferences({ ...DEFAULT_PREFERENCES, ...JSON.parse(savedPreferences) });
      } catch (error) {
        console.warn('Failed to load notification preferences:', error);
      }
    }

    const savedMessages = localStorage.getItem(STORAGE_KEYS.MESSAGES);
    if (savedMessages) {
      try {
        const parsed = JSON.parse(savedMessages);
        setMessages(parsed.slice(0, 100)); // Limit to 100 messages
      } catch (error) {
        console.warn('Failed to load saved messages:', error);
      }
    }

    const savedQueue = localStorage.getItem(STORAGE_KEYS.OFFLINE_QUEUE);
    if (savedQueue) {
      try {
        setQueuedMessages(JSON.parse(savedQueue));
      } catch (error) {
        console.warn('Failed to load offline queue:', error);
      }
    }
  }, []);

  // Save messages to localStorage when they change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(messages));
  }, [messages]);

  // Save queued messages to localStorage when they change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.OFFLINE_QUEUE, JSON.stringify(queuedMessages));
  }, [queuedMessages]);

  // Calculate unread count
  const unreadCount = useMemo(() => {
    return messages.filter(msg => !msg.read).length;
  }, [messages]);

  // Filter messages based on current filter
  const filteredMessages = useMemo(() => {
    return messages.filter(msg => {
      // Category filter
      if (!filter.categories.includes(msg.category)) return false;
      
      // Priority filter
      if (!filter.priorities.includes(msg.priority)) return false;
      
      // Read status filter
      if (filter.read !== undefined && msg.read !== filter.read) return false;
      
      // Date range filter
      if (filter.dateRange) {
        const msgDate = new Date(msg.timestamp);
        if (msgDate < filter.dateRange.start || msgDate > filter.dateRange.end) return false;
      }
      
      return true;
    });
  }, [messages, filter]);

  // Add new messages with deduplication
  const addMessage = (newMessage: NotificationMessage) => {
    setMessages(prev => {
      // Check for duplicates by ID
      if (prev.some(msg => msg.id === newMessage.id)) {
        return prev;
      }
      
      // Add to beginning and limit to 100 messages
      return [newMessage, ...prev].slice(0, 100);
    });
  };

  // Queue message for offline sync
  const queueMessage = (message: NotificationMessage) => {
    setQueuedMessages(prev => [...prev, message]);
  };

  // Handle incoming socket messages
  const handleSocketMessage = (data: any) => {
    try {
      const message: NotificationMessage = {
        id: data.id || `${Date.now()}-${Math.random()}`,
        event: data.event,
        category: data.category || NotificationCategory.SYSTEM,
        priority: data.priority || NotificationPriority.MEDIUM,
        title: data.title || 'Notification',
        message: data.message || '',
        timestamp: data.timestamp || new Date().toISOString(),
        data: data.data || {},
        read: false,
        userId: data.userId,
        workOrderId: data.workOrderId,
        taskId: data.taskId
      };

      // Check preferences before showing notification
      if (shouldShowNotification(message)) {
        setLastMessage(message);
        addMessage(message);
        
        // Show snackbar for high priority notifications
        if (message.priority === NotificationPriority.HIGH || message.priority === NotificationPriority.URGENT) {
          setSnackbarOpen(true);
        }
        
        // Play sound if enabled
        if (preferences.soundEnabled) {
          playNotificationSound(message.priority);
        }
        
        // Show desktop notification if enabled and supported
        if (preferences.desktopNotifications && 'Notification' in window) {
          showDesktopNotification(message);
        }
      }
    } catch (error) {
      console.error('Failed to process notification message:', error);
    }
  };

  // Check if notification should be shown based on preferences
  const shouldShowNotification = (message: NotificationMessage): boolean => {
    switch (message.event) {
      case WorkOrderNotificationEvent.WORK_ORDER_ASSIGNED:
        return preferences.workOrderAssignments;
      case WorkOrderNotificationEvent.WORK_ORDER_STARTED:
      case WorkOrderNotificationEvent.WORK_ORDER_COMPLETED:
      case WorkOrderNotificationEvent.WORK_ORDER_PAUSED:
      case WorkOrderNotificationEvent.WORK_ORDER_RESUMED:
        return preferences.workOrderUpdates;
      case WorkOrderNotificationEvent.MATERIAL_CONSUMED:
        return preferences.materialAlerts;
      case WorkOrderNotificationEvent.SIGNATURE_REQUIRED:
      case WorkOrderNotificationEvent.SIGNATURE_COMPLETED:
        return preferences.signatureRequests;
      case WorkOrderNotificationEvent.WORK_ORDER_OVERDUE:
        return preferences.overdueAlerts;
      default:
        return preferences.systemNotifications;
    }
  };

  // Play notification sound based on priority
  const playNotificationSound = (priority: NotificationPriority) => {
    try {
      const audio = new Audio();
      switch (priority) {
        case NotificationPriority.URGENT:
          audio.src = '/sounds/urgent-notification.mp3';
          break;
        case NotificationPriority.HIGH:
          audio.src = '/sounds/high-notification.mp3';
          break;
        default:
          audio.src = '/sounds/default-notification.mp3';
          break;
      }
      audio.play().catch(() => {
        // Ignore audio play errors (user interaction required)
      });
    } catch (error) {
      console.warn('Failed to play notification sound:', error);
    }
  };

  // Show desktop notification
  const showDesktopNotification = (message: NotificationMessage) => {
    if (Notification.permission === 'granted') {
      new Notification(message.title, {
        body: message.message,
        icon: '/favicon.ico',
        tag: message.id
      });
    } else if (Notification.permission === 'default') {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          showDesktopNotification(message);
        }
      });
    }
  };

  // Connect to socket
  const connect = () => {
    if (socketRef.current?.connected) return;

    try {
      const socket = io(SOCKET_URL, {
        transports: ['websocket', 'polling'],
        timeout: 5000,
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000
      });

      socket.on('connect', () => {
        setIsConnected(true);
        setConnectionError(null);
        console.log('Connected to notification server');
        
        // Sync offline messages when reconnected
        syncOfflineMessages();
      });

      socket.on('disconnect', () => {
        setIsConnected(false);
        console.log('Disconnected from notification server');
      });

      socket.on('connect_error', (error) => {
        setConnectionError(error.message);
        console.error('Connection error:', error);
      });

      // Listen for work order notifications
      socket.on('work_order_notification', handleSocketMessage);
      socket.on('task_notification', handleSocketMessage);
      socket.on('system_notification', handleSocketMessage);

      socketRef.current = socket;
    } catch (error) {
      setConnectionError('Failed to initialize socket connection');
      console.error('Socket initialization error:', error);
    }
  };

  // Disconnect from socket
  const disconnect = () => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    }
  };

  // Mark message as read
  const markAsRead = (messageId: string) => {
    setMessages(prev => 
      prev.map(msg => 
        msg.id === messageId ? { ...msg, read: true } : msg
      )
    );
  };

  // Mark all messages as read
  const markAllRead = () => {
    setMessages(prev => prev.map(msg => ({ ...msg, read: true })));
  };

  // Delete message
  const deleteMessage = (messageId: string) => {
    setMessages(prev => prev.filter(msg => msg.id !== messageId));
  };

  // Clear all messages
  const clearAll = () => {
    setMessages([]);
    setQueuedMessages([]);
    localStorage.removeItem(STORAGE_KEYS.MESSAGES);
    localStorage.removeItem(STORAGE_KEYS.OFFLINE_QUEUE);
  };

  // Update preferences
  const updatePreferences = (newPreferences: Partial<NotificationPreferences>) => {
    const updated = { ...preferences, ...newPreferences };
    setPreferences(updated);
    localStorage.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify(updated));
  };

  // Update filter
  const updateFilter = (newFilter: Partial<NotificationFilter>) => {
    setFilter(prev => ({ ...prev, ...newFilter }));
  };

  // Sync offline messages
  const syncOfflineMessages = () => {
    if (queuedMessages.length > 0 && isConnected) {
      queuedMessages.forEach(message => {
        addMessage(message);
      });
      setQueuedMessages([]);
    }
  };

  // Handle snackbar close
  const handleSnackbarClose = () => {
    setSnackbarOpen(false);
  };

  // Initialize connection on mount
  useEffect(() => {
    connect();
    
    // Load initial notifications from API
    const loadInitialNotifications = async () => {
      try {
        const response = await fetch(`${SOCKET_URL}/api/v1/notifications`);
        if (response.ok) {
          const notifications = await response.json();
          if (Array.isArray(notifications)) {
            notifications.forEach(notification => {
              const message: NotificationMessage = {
                id: notification.id,
                event: notification.event,
                category: notification.category || NotificationCategory.SYSTEM,
                priority: notification.priority || NotificationPriority.MEDIUM,
                title: notification.title,
                message: notification.message,
                timestamp: notification.timestamp,
                data: notification.data || {},
                read: notification.read || false,
                userId: notification.userId,
                workOrderId: notification.workOrderId,
                taskId: notification.taskId
              };
              addMessage(message);
            });
          }
        }
      } catch (error) {
        console.warn('Failed to load initial notifications:', error);
      }
    };

    loadInitialNotifications();

    return () => disconnect();
  }, []);

  // Auto-sync offline messages when connection is restored
  useEffect(() => {
    if (isConnected) {
      syncOfflineMessages();
    }
  }, [isConnected]);

  const value = useMemo(() => ({
    isConnected,
    connectionError,
    lastMessage,
    messages,
    unreadCount,
    preferences,
    filter,
    filteredMessages,
    connect,
    disconnect,
    markAsRead,
    markAllRead,
    deleteMessage,
    clearAll,
    updatePreferences,
    updateFilter,
    queuedMessages,
    syncOfflineMessages
  }), [
    isConnected,
    connectionError,
    lastMessage,
    messages,
    unreadCount,
    preferences,
    filter,
    filteredMessages,
    queuedMessages
  ]);

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <Snackbar 
        open={snackbarOpen} 
        autoHideDuration={6000} 
        onClose={handleSnackbarClose}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert 
          onClose={handleSnackbarClose} 
          severity={lastMessage?.priority === NotificationPriority.URGENT ? 'error' : 'info'}
          variant="filled" 
          sx={{ width: '100%' }}
        >
          {lastMessage?.title || 'New notification'}
        </Alert>
      </Snackbar>
    </NotificationContext.Provider>
  );
};


