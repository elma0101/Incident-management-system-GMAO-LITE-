import React, { useState } from 'react';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Collapse,
  Divider,
  Box,
  Typography,
  IconButton
} from '@mui/material';
import {
  CalendarMonth,
  Assignment,
  Task,
  PrecisionManufacturing as Precision,
  Inventory,
  Assessment,
  AdminPanelSettings,
  Analytics,
  ExpandLess,
  ExpandMore,
  Settings,
  Logout,
  ContactSupport,
  Business
} from '@mui/icons-material';
import { NavigationSection } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';

interface SidebarNavigationProps {
  open: boolean;
  onClose: () => void;
  selectedSection: NavigationSection;
  onSectionChange: (section: NavigationSection) => void;
}

interface NavigationItem {
  id: NavigationSection;
  label: string;
  icon: React.ReactElement;
  children?: NavigationItem[];
}

const getNavigationItems = (t: (key: string) => string): NavigationItem[] => [
  {
    id: NavigationSection.CALENDAR,
    label: t('nav.calendar'),
    icon: <CalendarMonth />
  },
  {
    id: NavigationSection.WORK_CARDS,
    label: t('nav.workCards'),
    icon: <Assignment />
  },
  {
    id: NavigationSection.PERSONAL_WORK_CARD,
    label: t('nav.personalWorkCard'),
    icon: <Assignment />
  },
  {
    id: 'requests' as NavigationSection,
    label: t('nav.requests'),
    icon: <Assignment />
  },
  {
    id: 'submit_request' as NavigationSection,
    label: t('nav.submitRequest'),
    icon: <ContactSupport />
  },
  {
    id: NavigationSection.TASKS,
    label: t('nav.tasks'),
    icon: <Task />
  },
  {
    id: NavigationSection.MACHINES,
    label: t('nav.machines'),
    icon: <Precision />
  },
  {
    id: NavigationSection.INVENTORY,
    label: t('nav.inventory'),
    icon: <Inventory />,
    children: [
      {
        id: 'stock' as NavigationSection,
        label: t('nav.stock'),
        icon: <Inventory />
      },
      {
        id: 'storing' as NavigationSection,
        label: t('nav.steering'),
        icon: <Inventory />
      },
      {
        id: 'deliveries' as NavigationSection,
        label: t('nav.deliveries'),
        icon: <Inventory />
      }
    ]
  },
  {
    id: NavigationSection.REPORTS,
    label: t('nav.reports'),
    icon: <Assessment />,
    children: [
      {
        id: 'analytics' as NavigationSection,
        label: t('nav.analytics'),
        icon: <Analytics />
      },
      {
        id: 'repair_history_machines' as NavigationSection,
        label: 'Repair History by machines',
        icon: <Assessment />
      },
      {
        id: 'repair_history_tasks' as NavigationSection,
        label: 'Repair History by tasks',
        icon: <Assessment />
      }
    ]
  },
  {
    id: NavigationSection.ADMINISTRATION,
    label: t('nav.administration'),
    icon: <AdminPanelSettings />,
    children: [
      {
        id: 'employees' as NavigationSection,
        label: t('nav.employees'),
        icon: <AdminPanelSettings />
      },
      {
        id: 'employee_roles' as NavigationSection,
        label: t('nav.employeeRoles'),
        icon: <AdminPanelSettings />
      },
      {
        id: 'users' as NavigationSection,
        label: t('nav.users'),
        icon: <AdminPanelSettings />
      },
      {
        id: 'locations' as NavigationSection,
        label: t('nav.locations'),
        icon: <AdminPanelSettings />
      }
    ]
  }
];

const SidebarNavigation: React.FC<SidebarNavigationProps> = ({
  open,
  onClose,
  selectedSection,
  onSectionChange
}) => {
  const [expandedItems, setExpandedItems] = useState<string[]>([]);
  const { logout } = useAuth();
  const { t } = useLanguage();
  
  const navigationItems = getNavigationItems(t);

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      onClose();
    }
  };

  const handleToggleExpand = (itemId: string) => {
    setExpandedItems(prev =>
      prev.includes(itemId)
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  const renderNavigationItem = (item: NavigationItem, level = 0) => {
    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = expandedItems.includes(item.id);
    const isSelected = selectedSection === item.id;

    return (
      <React.Fragment key={item.id}>
        <ListItem disablePadding>
          <ListItemButton
            selected={isSelected}
            onClick={() => {
              if (hasChildren) {
                handleToggleExpand(item.id);
              } else {
                onSectionChange(item.id);
              }
            }}
            sx={{
              pl: 2 + level * 2,
              '&.Mui-selected': {
                backgroundColor: 'primary.main',
                color: 'primary.contrastText',
                '& .MuiListItemIcon-root': {
                  color: 'primary.contrastText'
                },
                '&:hover': {
                  backgroundColor: 'primary.dark'
                }
              }
            }}
          >
            <ListItemIcon sx={{ minWidth: 40 }}>
              {item.icon}
            </ListItemIcon>
            <ListItemText 
              primary={item.label}
              primaryTypographyProps={{
                fontSize: '0.875rem',
                fontWeight: isSelected ? 600 : 400
              }}
            />
            {hasChildren && (
              isExpanded ? <ExpandLess /> : <ExpandMore />
            )}
          </ListItemButton>
        </ListItem>
        {hasChildren && (
          <Collapse in={isExpanded} timeout="auto" unmountOnExit>
            <List component="div" disablePadding>
              {item.children!.map(child => renderNavigationItem(child, level + 1))}
            </List>
          </Collapse>
        )}
      </React.Fragment>
    );
  };

  return (
    <Drawer
      variant="persistent"
      anchor="left"
      open={open}
      sx={{
        width: 280,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: 280,
          boxSizing: 'border-box',
          backgroundColor: 'background.paper',
          borderRight: '1px solid',
          borderColor: 'divider'
        }
      }}
    >
      <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
        <Business color="primary" />
        <Typography variant="h6" sx={{ fontWeight: 600, color: 'primary.main' }}>
          Fabrico
        </Typography>
      </Box>
      
      <Divider />
      
      <List sx={{ flexGrow: 1, py: 1 }}>
        {navigationItems.map(item => renderNavigationItem(item))}
      </List>
      
      <Divider />
      
      <List>
        {/* Logout button (placed above Settings) */}
        <ListItem disablePadding>
          <ListItemButton onClick={handleLogout}>
            <ListItemIcon>
              <Logout />
            </ListItemIcon>
            <ListItemText primary={t('nav.logout')} />
          </ListItemButton>
        </ListItem>

        <ListItem disablePadding>
          <ListItemButton>
            <ListItemIcon>
              <Settings />
            </ListItemIcon>
            <ListItemText primary={t('nav.settings')} />
          </ListItemButton>
        </ListItem>
        <ListItem disablePadding>
          <ListItemButton>
            <ListItemIcon>
              <ContactSupport />
            </ListItemIcon>
            <ListItemText primary={t('nav.contactUs')} />
          </ListItemButton>
        </ListItem>
      </List>
      
      <Box sx={{ p: 2, borderTop: '1px solid', borderColor: 'divider' }}>
        <Typography variant="caption" color="text.secondary">
          Fabrico v.3.19.0
        </Typography>
      </Box>
    </Drawer>
  );
};

export default SidebarNavigation;
