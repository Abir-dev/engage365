# Lead Mapping & Control System

## Overview

The Lead Mapping & Control System is a comprehensive solution for admin users to visualize, manage, and optimize lead assignments across their team. This system provides real-time insights into workload distribution, performance metrics, and automated balancing capabilities.

## Features

### 📊 Lead Assignment Overview
- **Visual Team Structure**: See all team members and their assigned leads at a glance
- **Workload Distribution**: Real-time visualization of lead distribution across team members
- **Performance Metrics**: Individual and team performance analytics
- **Unassigned Lead Management**: Track and assign leads that haven't been assigned to team members

### 🎛️ Advanced Control System
- **Workload Analytics**: Detailed metrics including conversion rates, response times, and efficiency scores
- **Smart Recommendations**: AI-powered suggestions for optimal lead distribution
- **Auto-Balance Functionality**: Automated lead redistribution based on configurable criteria
- **Performance Tracking**: Monitor team member performance over time

### 🖱️ Drag-and-Drop Interface
- **Intuitive Lead Reassignment**: Drag leads between team members with visual feedback
- **Real-time Updates**: Immediate reflection of changes across the system
- **Bulk Operations**: Select and reassign multiple leads at once
- **Visual Confirmation**: Clear indicators for successful assignments

## Components

### 1. AdminDashboard Integration

The lead mapping system is integrated into the AdminDashboard via a dropdown menu:

```typescript
// New Lead Mapping button in AdminDashboard
<DropdownMenu>
  <DropdownMenuTrigger asChild>
    <Button className="gradient-primary text-white">
      <MapPin className="h-4 w-4 mr-2" />
      Lead Mapping
      <ChevronDown className="h-4 w-4 ml-2" />
    </Button>
  </DropdownMenuTrigger>
  <DropdownMenuContent align="end" className="w-56">
    <DropdownMenuItem onClick={() => setShowLeadMappingModal(true)}>
      <MapPin className="h-4 w-4 mr-2" />
      Assignment Overview
    </DropdownMenuItem>
    <DropdownMenuItem onClick={() => setShowLeadControlSystem(true)}>
      <SettingsIcon className="h-4 w-4 mr-2" />
      Control System
    </DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```

### 2. LeadMappingModal

The main interface for viewing and managing lead assignments with three tabs:

#### Overview Tab
- Team statistics and performance summary
- Visual workload distribution
- Unassigned leads tracking
- Quick team member performance cards

#### Detailed View Tab
- Side-by-side team member and lead views
- Individual lead details with drag-and-drop capability
- Real-time assignment status
- Member-specific performance metrics

#### Control Center Tab
- Bulk lead selection and reassignment
- Team member expansion with lead lists
- Interactive assignment controls
- Confirmation dialogs for bulk operations

### 3. LeadControlSystem

Advanced analytics and automation interface with four main sections:

#### Analytics Tab
- **Team Overview**: Member count, total leads, overloaded/underutilized members
- **Individual Metrics**: Detailed performance cards for each team member
- **Workload Scores**: Calculated based on total leads, active leads, and overdue tasks
- **Progress Indicators**: Visual representation of capacity and efficiency

#### Auto Balance Tab
- **Balance Mode Selection**: Even distribution, capacity-based, or performance-based
- **Configuration Options**: Max leads per member, priority settings
- **Preview Functionality**: See optimal distribution before applying changes
- **One-click Balancing**: Automated redistribution with comprehensive logging

#### Recommendations Tab
- **Smart Suggestions**: AI-powered recommendations for optimization
- **Priority Levels**: High, medium, and low priority suggestions
- **Action Items**: Specific reassignment recommendations
- **Dismissal Options**: Ability to dismiss or apply recommendations

#### Settings Tab
- **System Configuration**: Auto-balance frequency, tracking preferences
- **Export/Import**: Data export in multiple formats
- **Notification Preferences**: Customizable alert settings
- **Reset Options**: System reset capabilities

### 4. DragDropLeadItem

Enhanced lead item component with drag-and-drop functionality:

```typescript
interface DragDropLeadItemProps {
  lead: Lead;
  isDragging?: boolean;
  isDropTarget?: boolean;
  onDragStart?: (leadId: string) => void;
  onDragEnd?: () => void;
  onDrop?: (leadId: string, targetUserId: string) => void;
  onReassign?: (leadId: string, fromUserId: string, toUserId: string) => void;
  teamMembers?: TeamMember[];
  showReassignmentPreview?: boolean;
  targetMember?: TeamMember | null;
}
```

Features:
- **Visual Drag Indicators**: Clear visual feedback during drag operations
- **Drop Zones**: Dynamic drop zones for team members
- **Confirmation Previews**: Show assignment preview before confirming
- **Lead Information**: Complete lead details with contact information
- **Owner Display**: Current owner information with avatar

## API Integration

### New Service Functions

```typescript
// Team member assignments with lead data
export const fetchTeamMemberAssignments = async (): Promise<TeamMemberWithLeads[]>

// Workload analytics for optimization
export const fetchWorkloadAnalytics = async (): Promise<WorkloadAnalytics>

// Automated lead balancing
export const autoBalanceLeads = async (settings?: AutoBalanceSettings): Promise<BalanceResult>

// Assignment history tracking
export const fetchAssignmentHistory = async (leadId?: string, userId?: string): Promise<AssignmentHistory[]>

// Data export functionality
export const exportLeadAssignments = async (format: 'csv' | 'xlsx' | 'json'): Promise<Blob>
```

### Enhanced Lead Assignment

The existing `assignLeads` and `unassignLeads` functions have been enhanced to support:
- **Drag-and-drop reassignment**
- **Bulk operations with progress tracking**
- **Automated balancing with customizable algorithms**
- **Assignment history logging**

## Usage Examples

### Basic Lead Reassignment

```typescript
// Individual lead reassignment
const handleReassignLead = async (leadId: string, fromUserId: string, toUserId: string) => {
  await onReassignLead?.(leadId, fromUserId, toUserId);
};

// Bulk lead reassignment
const handleBulkReassign = async (leadIds: string[], fromUserId: string, toUserId: string) => {
  await onBulkReassign?.(leadIds, fromUserId, toUserId, 'Bulk reassignment for workload optimization');
};
```

### Auto-Balance Configuration

```typescript
const autoBalanceSettings = {
  maxLeadsPerMember: 50,
  balanceMode: 'capacity', // 'even' | 'capacity' | 'performance'
  respectTeamLead: true,
  prioritizeHighValue: true,
  considerPerformance: true
};

await handleAutoBalance(autoBalanceSettings);
```

### Workload Analytics

```typescript
const workloadMetrics = calculateWorkloadMetrics();
const overloadedMembers = workloadMetrics.filter(m => m.workloadScore > avgWorkloadScore * 1.5);
const recommendations = generateRebalanceRecommendations();
```

## Performance Considerations

### Optimization Features
- **Virtual Scrolling**: Efficient handling of large lead lists
- **Lazy Loading**: Load lead details only when needed
- **Debounced Search**: Optimized search functionality
- **Memoized Calculations**: Cached workload calculations
- **Real-time Updates**: Efficient polling with configurable intervals

### Scalability
- **Pagination Support**: Handles large datasets efficiently
- **Filtering Capabilities**: Client and server-side filtering
- **Bulk Operations**: Optimized for handling multiple leads
- **Export Functionality**: Supports large data exports

## Security & Permissions

### Role-Based Access
- **Admin Only**: Full access to all mapping and control features
- **Team Lead**: Limited access to their team members only
- **Employee**: Read-only access to their own assignments

### Data Protection
- **Assignment History**: Complete audit trail of all changes
- **User Authentication**: Secure API endpoints with JWT validation
- **Data Validation**: Comprehensive input validation and sanitization

## Configuration

### Environment Variables
```env
VITE_API_URL=http://localhost:5001/api
VITE_ENABLE_DRAG_DROP=true
VITE_AUTO_BALANCE_ENABLED=true
VITE_WORKLOAD_REFRESH_INTERVAL=30000
```

### Feature Flags
```typescript
const config = {
  enableDragDrop: true,
  enableAutoBalance: true,
  enableRecommendations: true,
  enableExport: true,
  maxLeadsPerView: 1000,
  defaultRefreshInterval: 30000
};
```

## Future Enhancements

### Planned Features
1. **Real-time Collaboration**: WebSocket integration for live updates
2. **Advanced Analytics**: Machine learning-powered insights
3. **Mobile Optimization**: Touch-friendly drag-and-drop
4. **Integration APIs**: Third-party CRM system integration
5. **Custom Workflows**: Configurable assignment rules
6. **Performance Dashboards**: Advanced reporting capabilities

### Roadmap
- **Q1 2024**: Real-time updates and collaboration features
- **Q2 2024**: Advanced analytics and ML integration
- **Q3 2024**: Mobile optimization and offline capabilities
- **Q4 2024**: Third-party integrations and enterprise features

## Troubleshooting

### Common Issues
1. **Drag-and-drop not working**: Ensure browser supports HTML5 drag API
2. **Performance issues**: Check network connectivity and data size
3. **Assignment failures**: Verify user permissions and API connectivity
4. **Missing team members**: Check team member API response

### Debug Mode
Enable debug logging by setting:
```typescript
localStorage.setItem('DEBUG_LEAD_MAPPING', 'true');
```

## Support

For technical support or feature requests, please contact the development team or create an issue in the project repository.
