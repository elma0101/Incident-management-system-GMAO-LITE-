import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  LinearProgress,
  Alert,
  Tabs,
  Tab,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Warning as WarningIcon,
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
} from '@mui/icons-material';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ChartTooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import { MaterialUsageReport } from '../../../services/workOrderReportingService';

interface MaterialUsageReportViewProps {
  report: MaterialUsageReport;
}

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`material-tabpanel-${index}`}
      aria-labelledby={`material-tab-${index}`}
      {...other}
    >
      {value === index && <Box>{children}</Box>}
    </div>
  );
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

export const MaterialUsageReportView: React.FC<MaterialUsageReportViewProps> = ({ report }) => {
  const [activeTab, setActiveTab] = useState(0);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const getWasteColor = (wastePercentage: number) => {
    if (wastePercentage > 15) return 'error';
    if (wastePercentage > 10) return 'warning';
    return 'success';
  };

  const getInventoryStatusColor = (item: any) => {
    if (item.needsReorder) return 'error';
    if (item.remainingStock <= item.reorderPoint * 1.2) return 'warning';
    return 'success';
  };

  const topMaterialsData = report.topMaterials.slice(0, 10).map((material, index) => ({
    ...material,
    color: COLORS[index % COLORS.length],
  }));

  return (
    <Box>
      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Total Material Cost
              </Typography>
              <Typography variant="h3" color="primary">
                {formatCurrency(report.totalMaterialCost)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Materials Used
              </Typography>
              <Typography variant="h3" color="info.main">
                {report.materialConsumption.length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Avg Cost per Use
              </Typography>
              <Typography variant="h3" color="success.main">
                {formatCurrency(
                  report.materialConsumption.reduce((sum, m) => sum + m.averageCostPerUse, 0) /
                    report.materialConsumption.length || 0
                )}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Items Need Reorder
              </Typography>
              <Typography variant="h3" color="warning.main">
                {report.inventoryImpact.filter(item => item.needsReorder).length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Alerts for Critical Items */}
      {report.inventoryImpact.some(item => item.needsReorder) && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          <Typography variant="subtitle2" gutterBottom>
            Critical Inventory Levels Detected
          </Typography>
          <Typography variant="body2">
            {report.inventoryImpact.filter(item => item.needsReorder).length} materials need immediate reordering.
            Check the Inventory Impact tab for details.
          </Typography>
        </Alert>
      )}

      {/* Tabs */}
      <Paper>
        <Tabs value={activeTab} onChange={handleTabChange} variant="scrollable" scrollButtons="auto">
          <Tab label="Overview" />
          <Tab label="Cost Analysis" />
          <Tab label="Waste Analysis" />
          <Tab label="Top Materials" />
          <Tab label="Inventory Impact" />
        </Tabs>

        <TabPanel value={activeTab} index={0}>
          <Box p={3}>
            <Grid container spacing={3}>
              {/* Cost Trends */}
              <Grid item xs={12} lg={8}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Cost Trends Over Time
                    </Typography>
                    <ResponsiveContainer width="100%" height={400}>
                      <AreaChart data={report.costTrends}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis
                          dataKey="date"
                          tickFormatter={(value) => new Date(value).toLocaleDateString()}
                        />
                        <YAxis tickFormatter={(value) => `$${value}`} />
                        <ChartTooltip
                          labelFormatter={(value) => new Date(value).toLocaleDateString()}
                          formatter={(value: number, name: string) => [formatCurrency(value), name]}
                        />
                        <Legend />
                        <Area
                          type="monotone"
                          dataKey="totalCost"
                          stackId="1"
                          stroke="#8884d8"
                          fill="#8884d8"
                          name="Total Cost"
                        />
                        <Area
                          type="monotone"
                          dataKey="materialCost"
                          stackId="2"
                          stroke="#82ca9d"
                          fill="#82ca9d"
                          name="Material Cost"
                        />
                        <Area
                          type="monotone"
                          dataKey="laborCost"
                          stackId="3"
                          stroke="#ffc658"
                          fill="#ffc658"
                          name="Labor Cost"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </Grid>

              {/* Top Materials Pie Chart */}
              <Grid item xs={12} lg={4}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Top Materials by Cost
                    </Typography>
                    <ResponsiveContainer width="100%" height={400}>
                      <PieChart>
                        <Pie
                          data={topMaterialsData.slice(0, 6)}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ materialName, totalCost }) => 
                            `${materialName}: ${formatCurrency(totalCost)}`
                          }
                          outerRadius={120}
                          fill="#8884d8"
                          dataKey="totalCost"
                        >
                          {topMaterialsData.slice(0, 6).map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <ChartTooltip formatter={(value: number) => formatCurrency(value)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </Box>
        </TabPanel>

        <TabPanel value={activeTab} index={1}>
          <Box p={3}>
            <Grid container spacing={3}>
              {/* Material Consumption Table */}
              <Grid item xs={12}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Material Consumption Analysis
                    </Typography>
                    <TableContainer>
                      <Table>
                        <TableHead>
                          <TableRow>
                            <TableCell>Material</TableCell>
                            <TableCell align="right">Total Quantity</TableCell>
                            <TableCell align="right">Total Cost</TableCell>
                            <TableCell align="right">Usage Count</TableCell>
                            <TableCell align="right">Avg Cost per Use</TableCell>
                            <TableCell align="right">Efficiency</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {report.materialConsumption
                            .sort((a, b) => b.totalCost - a.totalCost)
                            .slice(0, 20)
                            .map((material) => (
                              <TableRow key={material.materialId}>
                                <TableCell>
                                  <Typography variant="body2" fontWeight="medium">
                                    {material.materialName}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    ID: {material.materialId}
                                  </Typography>
                                </TableCell>
                                <TableCell align="right">{material.totalQuantity}</TableCell>
                                <TableCell align="right">
                                  {formatCurrency(material.totalCost)}
                                </TableCell>
                                <TableCell align="right">{material.usageCount}</TableCell>
                                <TableCell align="right">
                                  {formatCurrency(material.averageCostPerUse)}
                                </TableCell>
                                <TableCell align="right">
                                  <Box display="flex" alignItems="center" justifyContent="flex-end">
                                    <LinearProgress
                                      variant="determinate"
                                      value={Math.min(material.totalCost / 1000 * 100, 100)}
                                      sx={{ width: 60, mr: 1 }}
                                    />
                                    <Typography variant="body2">
                                      {((material.totalCost / report.totalMaterialCost) * 100).toFixed(1)}%
                                    </Typography>
                                  </Box>
                                </TableCell>
                              </TableRow>
                            ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </Box>
        </TabPanel>

        <TabPanel value={activeTab} index={2}>
          <Box p={3}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Material Waste Analysis
                </Typography>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Material</TableCell>
                        <TableCell align="right">Planned Qty</TableCell>
                        <TableCell align="right">Actual Qty</TableCell>
                        <TableCell align="right">Waste %</TableCell>
                        <TableCell align="right">Waste Cost</TableCell>
                        <TableCell align="center">Status</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {report.wasteAnalysis
                        .sort((a, b) => b.wastePercentage - a.wastePercentage)
                        .map((waste) => (
                          <TableRow key={waste.materialId}>
                            <TableCell>
                              <Typography variant="body2" fontWeight="medium">
                                {waste.materialName}
                              </Typography>
                            </TableCell>
                            <TableCell align="right">{waste.plannedQuantity}</TableCell>
                            <TableCell align="right">{waste.actualQuantity}</TableCell>
                            <TableCell align="right">
                              <Chip
                                label={`${waste.wastePercentage.toFixed(1)}%`}
                                color={getWasteColor(waste.wastePercentage) as any}
                                size="small"
                              />
                            </TableCell>
                            <TableCell align="right">
                              {formatCurrency(waste.wasteCost)}
                            </TableCell>
                            <TableCell align="center">
                              {waste.wastePercentage > 15 && (
                                <Tooltip title="High waste detected">
                                  <WarningIcon color="error" />
                                </Tooltip>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </Box>
        </TabPanel>

        <TabPanel value={activeTab} index={3}>
          <Box p={3}>
            <Grid container spacing={3}>
              {/* Top Materials Bar Chart */}
              <Grid item xs={12} lg={8}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Top Materials by Usage Frequency
                    </Typography>
                    <ResponsiveContainer width="100%" height={400}>
                      <BarChart data={report.topMaterials.slice(0, 10)}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis
                          dataKey="materialName"
                          angle={-45}
                          textAnchor="end"
                          height={100}
                        />
                        <YAxis />
                        <ChartTooltip />
                        <Legend />
                        <Bar dataKey="frequency" fill="#8884d8" name="Usage Frequency" />
                        <Bar dataKey="efficiency" fill="#82ca9d" name="Efficiency %" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </Grid>

              {/* Top Materials Table */}
              <Grid item xs={12} lg={4}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Material Rankings
                    </Typography>
                    <TableContainer>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Rank</TableCell>
                            <TableCell>Material</TableCell>
                            <TableCell align="right">Frequency</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {report.topMaterials.slice(0, 10).map((material, index) => (
                            <TableRow key={material.materialId}>
                              <TableCell>
                                <Chip
                                  label={index + 1}
                                  color={index < 3 ? 'primary' : 'default'}
                                  size="small"
                                />
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2" noWrap>
                                  {material.materialName}
                                </Typography>
                              </TableCell>
                              <TableCell align="right">{material.frequency}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </Box>
        </TabPanel>

        <TabPanel value={activeTab} index={4}>
          <Box p={3}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Inventory Impact Analysis
                </Typography>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Material</TableCell>
                        <TableCell align="right">Consumed</TableCell>
                        <TableCell align="right">Remaining Stock</TableCell>
                        <TableCell align="right">Reorder Point</TableCell>
                        <TableCell align="center">Status</TableCell>
                        <TableCell align="center">Action Required</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {report.inventoryImpact
                        .sort((a, b) => (b.needsReorder ? 1 : 0) - (a.needsReorder ? 1 : 0))
                        .map((item) => (
                          <TableRow key={item.materialId}>
                            <TableCell>
                              <Typography variant="body2" fontWeight="medium">
                                {item.materialName}
                              </Typography>
                            </TableCell>
                            <TableCell align="right">{item.consumedQuantity}</TableCell>
                            <TableCell align="right">{item.remainingStock}</TableCell>
                            <TableCell align="right">{item.reorderPoint}</TableCell>
                            <TableCell align="center">
                              <Chip
                                label={
                                  item.needsReorder
                                    ? 'Critical'
                                    : item.remainingStock <= item.reorderPoint * 1.2
                                    ? 'Low'
                                    : 'Good'
                                }
                                color={getInventoryStatusColor(item) as any}
                                size="small"
                              />
                            </TableCell>
                            <TableCell align="center">
                              {item.needsReorder && (
                                <Chip
                                  label="Reorder Now"
                                  color="error"
                                  size="small"
                                  icon={<WarningIcon />}
                                />
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </Box>
        </TabPanel>
      </Paper>
    </Box>
  );
};