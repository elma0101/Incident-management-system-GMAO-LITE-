import React, { useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Paper,
  Checkbox,
  IconButton,
  Menu,
  MenuItem,
  Stack,
  TextField,
  Button,
  Box,
  Typography,
  Chip
} from '@mui/material';
import {
  MoreVert,
  Search,
  FilterList,
  FileDownload,
  Add
} from '@mui/icons-material';
import StatusChip from './StatusChip';
import { useLanguage } from '../../contexts/LanguageContext';

interface Column {
  id: string;
  label: string;
  minWidth?: number;
  align?: 'right' | 'left' | 'center';
  format?: (value: any) => string | React.ReactNode;
}

interface DataTableProps {
  columns: Column[];
  rows: any[];
  title?: string;
  searchable?: boolean;
  filterable?: boolean;
  selectable?: boolean;
  exportable?: boolean;
  creatable?: boolean;
  showDefaultActions?: boolean;
  onRowClick?: (row: any) => void;
  onCreateClick?: () => void;
  onExportClick?: () => void;
  onFilterClick?: (anchorEl: HTMLElement) => void;
  emptyMessage?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  externalSearch?: boolean;
}

const DataTable: React.FC<DataTableProps> = ({
  columns,
  rows,
  title,
  searchable = true,
  filterable = true,
  selectable = false,
  exportable = true,
  creatable = true,
  showDefaultActions = true,
  onRowClick,
  onCreateClick,
  onExportClick,
  onFilterClick,
  emptyMessage = "No items",
  searchValue,
  onSearchChange,
  externalSearch = false
}) => {
  const { t } = useLanguage();
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [menuRowId, setMenuRowId] = useState<string | null>(null);

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(+event.target.value);
    setPage(0);
  };

  const handleSelectAll = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.checked) {
      setSelectedRows(rows.map(row => row.id));
    } else {
      setSelectedRows([]);
    }
  };

  const handleSelectRow = (id: string) => {
    setSelectedRows(prev =>
      prev.includes(id)
        ? prev.filter(rowId => rowId !== id)
        : [...prev, id]
    );
  };

  const handleMenuClick = (event: React.MouseEvent<HTMLElement>, rowId: string) => {
    event.stopPropagation();
    setMenuAnchor(event.currentTarget);
    setMenuRowId(rowId);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
    setMenuRowId(null);
  };

  const filteredRows = externalSearch ? rows : rows.filter(row =>
    Object.values(row).some(value =>
      String(value).toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  const paginatedRows = filteredRows.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  return (
    <Paper sx={{ width: '100%' }}>
      {/* Table Header */}
      <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            {title}
          </Typography>

          <Stack direction="row" spacing={1} alignItems="center">
            {searchable && !externalSearch && (
              <TextField
                placeholder={t('common.searchPlaceholder')}
                size="small"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />
                }}
                sx={{ minWidth: 200 }}
              />
            )}
            
            {searchable && externalSearch && searchValue !== undefined && onSearchChange && (
              <TextField
                placeholder={t('common.searchPlaceholder')}
                size="small"
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                InputProps={{
                  startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />
                }}
                sx={{ minWidth: 200 }}
              />
            )}

            {filterable && (
              <Button
                startIcon={<FilterList />}
                variant="outlined"
                size="small"
                onClick={(e) => onFilterClick?.(e.currentTarget)}
              >
                {t('common.filters')}
              </Button>
            )}

            {exportable && (
              <Button
                startIcon={<FileDownload />}
                variant="outlined"
                size="small"
                onClick={onExportClick}
              >
                {t('common.export')}
              </Button>
            )}

            {creatable && (
              <Button
                startIcon={<Add />}
                variant="contained"
                size="small"
                onClick={onCreateClick}
              >
                {t('common.create')}
              </Button>
            )}
          </Stack>
        </Stack>
      </Box>

      {/* Table */}
      <TableContainer
        sx={{
          maxHeight: 600,
          maxWidth: 1550,
          overflow: 'auto',
          '&::-webkit-scrollbar': {
            height: 8,
            width: 8,
          },
          '&::-webkit-scrollbar-track': {
            backgroundColor: 'rgba(0,0,0,0.1)',
            borderRadius: 4,
          },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: 'rgba(0,0,0,0.3)',
            borderRadius: 4,
            '&:hover': {
              backgroundColor: 'rgba(0,0,0,0.5)',
            },
          },
        }}
      >
        <Table stickyHeader sx={{ minWidth: 650 }}>
          <TableHead>
            <TableRow>
              {selectable && (
                <TableCell padding="checkbox" sx={{ minWidth: 60, width: 60 }}>
                  <Checkbox
                    indeterminate={selectedRows.length > 0 && selectedRows.length < rows.length}
                    checked={rows.length > 0 && selectedRows.length === rows.length}
                    onChange={handleSelectAll}
                  />
                </TableCell>
              )}
              {columns.map((column) => (
                <TableCell
                  key={column.id}
                  align={column.align}
                  sx={{
                    fontWeight: 600,
                    minWidth: column.minWidth || 180,
                    whiteSpace: 'nowrap'
                  }}
                >
                  {column.label}
                </TableCell>
              ))}
              {showDefaultActions && (
                <TableCell align="center" sx={{ width: 80, minWidth: 80, whiteSpace: 'nowrap' }}>
                  {t('common.actions')}
                </TableCell>
              )}
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedRows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length + (selectable ? 1 : 0) + (showDefaultActions ? 1 : 0)}
                  align="center"
                  sx={{ py: 4 }}
                >
                  <Typography color="text.secondary">
                    {emptyMessage || t('common.noItems')}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              paginatedRows.map((row) => (
                <TableRow
                  hover
                  key={row.id}
                  onClick={() => onRowClick?.(row)}
                  sx={{ cursor: onRowClick ? 'pointer' : 'default' }}
                >
                  {selectable && (
                    <TableCell padding="checkbox" sx={{ minWidth: 60, width: 60 }}>
                      <Checkbox
                        checked={selectedRows.includes(row.id)}
                        onChange={() => handleSelectRow(row.id)}
                        onClick={(e) => e.stopPropagation()}
                      />
                    </TableCell>
                  )}
                  {columns.map((column) => {
                    const value = row[column.id];
                    return (
                      <TableCell
                        key={column.id}
                        align={column.align}
                        sx={{
                          minWidth: column.minWidth || 180,
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {column.format ? column.format(value) : value}
                      </TableCell>
                    );
                  })}
                  {showDefaultActions && (
                    <TableCell align="center" sx={{ width: 80, minWidth: 80, whiteSpace: 'nowrap' }}>
                      <IconButton
                        size="small"
                        onClick={(e) => handleMenuClick(e, row.id)}
                      >
                        <MoreVert />
                      </IconButton>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Pagination */}
      <TablePagination
        rowsPerPageOptions={[10, 25, 50, 100]}
        component="div"
        count={filteredRows.length}
        rowsPerPage={rowsPerPage}
        page={page}
        onPageChange={handleChangePage}
        onRowsPerPageChange={handleChangeRowsPerPage}
        labelRowsPerPage={t('common.rowsPerPage')}
        labelDisplayedRows={({ from, to, count }) =>
          `${t('common.totalResults')}: ${count !== -1 ? count : `more than ${to}`}`
        }
      />

      {/* Action Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={handleMenuClose}>{t('common.edit')}</MenuItem>
        <MenuItem onClick={handleMenuClose}>{t('common.view')}</MenuItem>
        <MenuItem onClick={handleMenuClose}>{t('common.delete')}</MenuItem>
      </Menu>
    </Paper>
  );
};

export default DataTable;