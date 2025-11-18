# GMAO Platform - Maintenance Management System

A comprehensive Computer-Aided Maintenance Management (GMAO) platform built with React, TypeScript, and Material-UI.

## Features

- **Calendar Management** - Month/week views with task indicators and scheduling
- **Task Management** - Complete CRUD operations with status tracking
- **Machine Management** - Equipment monitoring and maintenance tracking
- **Inventory Management** - Stock management with warehouse tracking
- **Employee Management** - User and role management
- **Analytics Dashboard** - KPIs, charts, and performance metrics
- **Professional UI** - Corporate design with institutional blue theme

## Technology Stack

- React 18.3.1
- TypeScript
- Material-UI v7
- Recharts for analytics
- React Router v6

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm start
```

3. Open [http://localhost:3000](http://localhost:3000) to view the application.

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── analytics/      # Analytics and dashboard components
│   ├── calendar/       # Calendar view components
│   ├── common/         # Shared components (DataTable, StatusChip)
│   ├── layout/         # Layout components (Sidebar, TopBar)
│   └── tasks/          # Task management components
├── pages/              # Page components
├── types/              # TypeScript type definitions
├── utils/              # Utility functions
├── theme.ts            # Material-UI theme configuration
└── gmaoMockData.ts     # Mock data for development
```

## Key Components

- **MainLayout** - Application shell with sidebar navigation
- **CalendarView** - Interactive calendar with task management
- **TaskModal** - Task creation and editing interface
- **DataTable** - Advanced table with search, filter, and pagination
- **AnalyticsDashboard** - KPI cards and charts for insights
- **StatusChip** - Color-coded status indicators

## Design System

The platform uses a professional corporate design with:
- Institutional blue primary color (#1565C0)
- Inter font family for modern typography
- Consistent spacing and component styling
- Responsive design for all screen sizes

## Mock Data

The application includes comprehensive mock data for:
- Tasks with various statuses and priorities
- Machines and equipment
- Employees and roles
- Inventory items
- Analytics metrics

This allows for full functionality testing without backend integration.