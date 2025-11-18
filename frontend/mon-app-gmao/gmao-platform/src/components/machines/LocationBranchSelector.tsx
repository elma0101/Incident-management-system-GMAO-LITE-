import React, { useState } from 'react';
import { List, ListItemButton, ListItemText, Collapse, Box } from '@mui/material';
import { ExpandMore, ChevronRight } from '@mui/icons-material';
import { LocationNode } from '../../types';

interface LocationBranchSelectorProps {
  node: LocationNode;
  selected: string;
  onSelect: (code: string) => void;
  depth?: number;
}

const LocationBranchSelector: React.FC<LocationBranchSelectorProps> = ({ node, selected, onSelect, depth = 0 }) => {
  const [isOpen, setIsOpen] = useState(false);
  const hasChildren = !!node.children && node.children.length > 0;

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsOpen(!isOpen);
  };

  return (
    <>
      <ListItemButton
        dense
        selected={selected === node.code}
        onClick={() => onSelect(node.code)}
        sx={{ pl: 1 + depth * 2 }}
      >
        {hasChildren ? (
          isOpen ? <ExpandMore onClick={handleToggle} /> : <ChevronRight onClick={handleToggle} />
        ) : (
          <Box sx={{ width: 24 }} />
        )}
        <ListItemText primary={node.nom} sx={{ ml: 1 }} />
      </ListItemButton>
      {hasChildren && (
        <Collapse in={isOpen} timeout="auto" unmountOnExit>
          <List dense disablePadding>
            {node.children!.map(child => (
              <LocationBranchSelector
                key={child.code}
                node={child}
                selected={selected}
                onSelect={onSelect}
                depth={depth + 1}
              />
            ))}
          </List>
        </Collapse>
      )}
    </>
  );
};

export default LocationBranchSelector;
