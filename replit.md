# Slot Machine Management System

## Overview
This is a comprehensive full-stack slot machine management system built with React, TypeScript, Express.js, and PostgreSQL. The application provides a multi-role gaming platform where administrators can manage system settings, agents can create and manage players, and players can participate in slot machine games. The system features a sophisticated wallet management system, transaction tracking, and configurable game algorithms.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The client is built using React with TypeScript, leveraging modern development patterns:
- **Component Framework**: React 18 with functional components and hooks
- **UI Library**: Radix UI components with shadcn/ui styling system
- **Styling**: Tailwind CSS with CSS variables for theming, includes Arabic font support (Noto Sans Arabic)
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Forms**: React Hook Form with Zod validation
- **Build Tool**: Vite for fast development and optimized builds

### Backend Architecture
The server follows a RESTful API design with Express.js:
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js with middleware for JSON parsing, sessions, and error handling
- **Database ORM**: Drizzle ORM for type-safe database operations
- **Authentication**: Replit-based OpenID Connect authentication with session management
- **Password Security**: bcryptjs for hashing non-Replit user passwords
- **Session Storage**: PostgreSQL-based session store using connect-pg-simple

### Database Design
PostgreSQL database with comprehensive schema design:
- **User Management**: Multi-role system (admin, agent, player) with hierarchical relationships
- **Wallet System**: Individual wallet tracking for each user with decimal precision for monetary values
- **Transaction Logging**: Comprehensive audit trail for all financial operations
- **Game Configuration**: Centralized settings for RTP percentages, algorithms, and jackpot rates
- **Session Management**: Secure session storage integrated with authentication

### Security Architecture
- **Authentication**: OpenID Connect integration with Replit for secure user authentication
- **Authorization**: Role-based access control with middleware validation
- **Session Security**: HTTP-only cookies with secure configuration
- **Password Security**: bcryptjs hashing for non-Replit user accounts
- **Input Validation**: Zod schemas for request validation

### Game Logic Architecture
- **Configurable Algorithms**: Support for both static and dynamic RTP algorithms
- **Slot Machine Mechanics**: 5-reel slot machine with configurable winning combinations
- **Balance Management**: Real-time wallet balance updates with transaction logging
- **Win Calculation**: Configurable win multipliers and jackpot mechanics

## External Dependencies

### Core Infrastructure
- **Database**: PostgreSQL via Neon serverless with connection pooling
- **Authentication Provider**: Replit OpenID Connect for secure user authentication
- **Session Storage**: PostgreSQL-based session management

### Development and Deployment
- **Build System**: Vite with React plugin and TypeScript support
- **Development Environment**: Replit integration with cartographer plugin for development mode
- **Error Handling**: Runtime error overlay for development debugging

### UI and Styling
- **Component Library**: Radix UI primitives for accessible, unstyled components
- **Styling Framework**: Tailwind CSS with PostCSS for processing
- **Font Loading**: Google Fonts integration for Arabic language support
- **Icons**: Lucide React for consistent iconography

### Form and Data Management
- **State Management**: TanStack Query for server state caching and synchronization
- **Form Handling**: React Hook Form for performant form management
- **Validation**: Zod for runtime type checking and validation
- **Database Access**: Drizzle ORM with PostgreSQL adapter for type-safe queries

### Utility Libraries
- **Styling Utilities**: clsx and tailwind-merge for conditional class management
- **Date Handling**: date-fns for date manipulation and formatting
- **Command Interface**: cmdk for command palette functionality
- **Carousel**: Embla Carousel for image/content carousels
- **WebSocket Support**: ws library for real-time connections (via Neon)