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
  PrecisionManufacturing,
  Inventory,
  Assessment,
  AdminPanelSettings,
  Analytics,
  ExpandLess,
  ExpandMore,
  Settings,
  ContactSupport,
  Business
} from '@mui/icons-material';
import { NavigationSection } from '../../types';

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

const navigationItems: NavigationItem[] = [
  {
    id: NavigationSection.CALENDAR,
    label: 'Calendar',
    icon: <CalendarMonth />
  },
  {
    id: NavigationSection.WORK_CARDS,
    label: 'Work Cards',
    icon: <Assignment />
  },
  {
    id: NavigationSection.TASKS,
    label: 'Tasks',
    icon: <Task />
  },
  {
    id: NavigationSection.MACHINES,
    label: 'Machines',
    icon: <PrecisionManufacturing />
  },
  {
    id: NavigationSection.ASSETS,
    label: 'Assets',
    icon: <Business />
  },
  {
    id: NavigationSection.INVENTORY,
    label: 'Inventory',
    icon: <Inventory />,
    children: [
      {
        id: 'stock' as NavigationSection,
        label: 'Stock',
        icon: <Inventory />
      },
      {
        id: 'storing' as NavigationSection,
        label: 'Storing',
        icon: <Inventory />
      },
      {
        id: 'deliveries' as NavigationSection,
        label: 'Deliveries',
        icon: <Inventory />
      }
    ]
  },
  {
    id: NavigationSection.REPORTS,
    label: 'Reports',
    icon: <Assessment />,
    children: [
      {
        id: 'analytics' as NavigationSection,
        label: 'Analytics',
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
    label: 'Administration',
    icon: <AdminPanelSettings />,
    children: [
      {
        id: 'employees' as NavigationSection,
        label: 'Employees',
        icon: <AdminPanelSettings />
      },
      {
        id: 'employee_roles' as NavigationSection,
        label: 'Employee Roles',
        icon: <AdminPanelSettings />
      },
      {
        id: 'users' as NavigationSection,
        label: 'Users',
        icon: <AdminPanelSettings />
      },
      {
        id: 'locations' as NavigationSection,
        label: 'Locations',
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
        <ListItem disablePadding>
          <ListItemButton>
            <ListItemIcon>
              <Settings />
            </ListItemIcon>
            <ListItemText primary="Settings" />
          </ListItemButton>
        </ListItem>
        <ListItem disablePadding>
          <ListItemButton>
            <ListItemIcon>
              <ContactSupport />
            </ListItemIcon>
            <ListItemText primary="Contact us" />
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