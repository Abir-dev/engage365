import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Settings, 
  Users, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle,
  Clock,
  UserCheck,
  UserX,
  ArrowRightLeft,
  BarChart3,
  Filter,
  Download,
  Upload,
  Shuffle,
  Target,
  Calendar,
  PieChart,
  Activity
} from "lucide-react";
import { Lead } from "@/services/leadsService";
import { TeamMember } from "./AssignLeadModal";
import StatusBadge from "./StatusBadge";

interface WorkloadMetrics {
  memberId: string;
  name: string;
  totalLeads: number;
  activeLeads: number;
  overdueTasks: number;
  conversionRate: number;
  avgResponseTime: number;
  workloadScore: number;
  capacity: number;
  efficiency: number;
}

interface LeadControlSystemProps {
  leads: Lead[];
  teamMembers: TeamMember[];
  isOpen: boolean;
  onClose: () => void;
  onReassignLead?: (leadId: string, fromUserId: string, toUserId: string) => Promise<void>;
  onBulkReassign?: (leadIds: string[], fromUserId: string, toUserId: string) => Promise<void>;
  onAutoBalance?: () => Promise<void>;
  userRole?: 'admin' | 'team_lead';
  currentUserId?: string;
}

const LeadControlSystem = ({
  leads,
  teamMembers,
  isOpen,
  onClose,
  onReassignLead,
  onBulkReassign,
  onAutoBalance,
  userRole = 'admin',
  currentUserId
}: LeadControlSystemProps) => {
  const [selectedTab, setSelectedTab] = useState('analytics');
  const [balanceMode, setBalanceMode] = useState<'even' | 'capacity' | 'performance'>('even');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [rebalanceSettings, setRebalanceSettings] = useState({
    maxLeadsPerMember: 50,
    prioritizeHighValue: true,
    respectTeamLead: true,
    considerPerformance: true
  });

  // Calculate workload metrics for each team member
  const calculateWorkloadMetrics = (): WorkloadMetrics[] => {
    return (teamMembers || []).map(member => {
      const memberLeads = (leads || []).filter(lead => {
        const ownerId = typeof lead.owner === 'object' ? lead.owner?.id : lead.owner;
        return ownerId === member.id;
      });

      const activeLeads = memberLeads.filter(lead => 
        !['CLOSED', 'DO_NOT_PICKUP'].includes(lead.currentStatus || lead.status || '')
      );

      const overdueTasks = memberLeads.filter(lead => {
        if (!lead.followUpDate) return false;
        return new Date(lead.followUpDate) < new Date();
      });

      const closedLeads = memberLeads.filter(lead => 
        lead.currentStatus === 'CLOSED' || lead.status === 'CLOSED'
      );
      const conversionRate = memberLeads.length > 0 ? (closedLeads.length / memberLeads.length) * 100 : 0;

      // Calculate workload score (higher = more overloaded)
      const workloadScore = (memberLeads.length * 0.4) + (activeLeads.length * 0.4) + (overdueTasks.length * 0.2);
      
      // Simulate capacity and efficiency metrics
      const capacity = Math.max(0, 100 - (memberLeads.length / 50) * 100);
      const efficiency = Math.min(100, conversionRate + (Math.random() * 20));

      return {
        memberId: member.id,
        name: member.name,
        totalLeads: memberLeads.length,
        activeLeads: activeLeads.length,
        overdueTasks: overdueTasks.length,
        conversionRate,
        avgResponseTime: Math.random() * 24, // Simulated in hours
        workloadScore,
        capacity,
        efficiency
      };
    });
  };

  const workloadMetrics = calculateWorkloadMetrics();
  const avgWorkloadScore = workloadMetrics.length > 0 ? workloadMetrics.reduce((sum, m) => sum + m.workloadScore, 0) / workloadMetrics.length : 0;
  const overloadedMembers = workloadMetrics.filter(m => m.workloadScore > avgWorkloadScore * 1.5);
  const underutilizedMembers = workloadMetrics.filter(m => m.workloadScore < avgWorkloadScore * 0.5);

  // Auto-balance recommendations
  const generateRebalanceRecommendations = () => {
    const recommendations: Array<{
      type: 'reassign' | 'balance' | 'urgent';
      from: string;
      to: string;
      leadCount: number;
      reason: string;
      priority: 'high' | 'medium' | 'low';
    }> = [];

    // Find overloaded members
    overloadedMembers.forEach(overloaded => {
      const underutilized = underutilizedMembers.find(u => u.capacity > 50);
      if (underutilized) {
        const suggestedTransfer = Math.ceil((overloaded.workloadScore - avgWorkloadScore) / 2);
        recommendations.push({
          type: 'reassign',
          from: overloaded.name,
          to: underutilized.name,
          leadCount: suggestedTransfer,
          reason: `${overloaded.name} is overloaded (${overloaded.totalLeads} leads), ${underutilized.name} has capacity`,
          priority: overloaded.overdueTasks > 5 ? 'high' : 'medium'
        });
      }
    });

    // Urgent cases
    workloadMetrics.forEach(member => {
      if (member.overdueTasks > 10) {
        recommendations.push({
          type: 'urgent',
          from: member.name,
          to: 'Available member',
          leadCount: member.overdueTasks,
          reason: `${member.name} has ${member.overdueTasks} overdue tasks`,
          priority: 'high'
        });
      }
    });

    return recommendations;
  };

  const recommendations = generateRebalanceRecommendations();

  const getWorkloadColor = (score: number, average: number) => {
    if (score > average * 1.5) return 'text-red-600 bg-red-50 border-red-200';
    if (score > average * 1.2) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    return 'text-green-600 bg-green-50 border-green-200';
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800 border-red-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const handleAutoBalance = async () => {
    try {
      if (onAutoBalance) {
        await onAutoBalance();
      }
    } catch (error) {
      console.error('Error during auto-balance:', error);
    }
  };

  const handleMemberSelection = (memberId: string, checked: boolean) => {
    setSelectedMembers(prev => 
      checked 
        ? [...prev, memberId]
        : prev.filter(id => id !== memberId)
    );
  };

  // Early return if no data
  if (!teamMembers || teamMembers.length === 0) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-[600px] bg-card">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold flex items-center">
              <Settings className="h-5 w-5 mr-2 text-primary" />
              Lead Control System
            </DialogTitle>
            <DialogDescription>
              No team members found. Please add team members first to use the control system.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end pt-4">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[1400px] bg-card max-h-[95vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="text-2xl font-semibold flex items-center">
            <Settings className="h-6 w-6 mr-2 text-primary" />
            Lead Control System
          </DialogTitle>
          <DialogDescription>
            Advanced lead management, workload analytics, and automated balancing tools for optimal team performance.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden">
          <Tabs value={selectedTab} onValueChange={setSelectedTab} className="h-full flex flex-col">
            <TabsList className="grid w-full grid-cols-4 mb-4">
              <TabsTrigger value="analytics">Analytics</TabsTrigger>
              <TabsTrigger value="balance">Auto Balance</TabsTrigger>
              <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
              <TabsTrigger value="settings">Settings</TabsTrigger>
            </TabsList>

            <TabsContent value="analytics" className="flex-1 overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
                {/* Overview Cards */}
                <div className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center">
                        <BarChart3 className="h-5 w-5 mr-2" />
                        Team Overview
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-blue-600">{teamMembers?.length || 0}</div>
                          <div className="text-sm text-muted-foreground">Team Members</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-600">{leads?.length || 0}</div>
                          <div className="text-sm text-muted-foreground">Total Leads</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-orange-600">{overloadedMembers.length}</div>
                          <div className="text-sm text-muted-foreground">Overloaded</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-purple-600">{underutilizedMembers.length}</div>
                          <div className="text-sm text-muted-foreground">Underutilized</div>
                        </div>
                      </div>

                      <div className="pt-4 border-t">
                        <div className="text-sm text-muted-foreground mb-2">Average Workload Score</div>
                        <div className="text-xl font-semibold">{avgWorkloadScore.toFixed(1)}</div>
                        <Progress value={(avgWorkloadScore / 100) * 100} className="mt-2" />
                      </div>
                    </CardContent>
                  </Card>

                  {/* Performance Summary */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center">
                        <TrendingUp className="h-5 w-5 mr-2" />
                        Performance Summary
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-sm">Team Conversion Rate</span>
                          <span className="font-semibold">
                            {(workloadMetrics.reduce((sum, m) => sum + m.conversionRate, 0) / workloadMetrics.length).toFixed(1)}%
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm">Avg Response Time</span>
                          <span className="font-semibold">
                            {(workloadMetrics.reduce((sum, m) => sum + m.avgResponseTime, 0) / workloadMetrics.length).toFixed(1)}h
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm">Team Efficiency</span>
                          <span className="font-semibold">
                            {(workloadMetrics.reduce((sum, m) => sum + m.efficiency, 0) / workloadMetrics.length).toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Detailed Team Metrics */}
                <div className="lg:col-span-2">
                  <Card className="h-full">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center">
                        <Users className="h-5 w-5 mr-2" />
                        Individual Performance Metrics
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                      <ScrollArea className="h-[500px]">
                        <div className="space-y-4 p-4">
                          {workloadMetrics.map((metric) => (
                            <Card key={metric.memberId} className={`border-2 ${getWorkloadColor(metric.workloadScore, avgWorkloadScore)}`}>
                              <CardContent className="p-4">
                                <div className="flex items-center justify-between mb-3">
                                  <div className="flex items-center space-x-3">
                                    <Avatar>
                                      <AvatarFallback>{(metric.name || 'U').charAt(0).toUpperCase()}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <div className="font-semibold">{metric.name}</div>
                                      <div className="text-sm text-muted-foreground">
                                        Workload Score: {metric.workloadScore.toFixed(1)}
                                      </div>
                                    </div>
                                  </div>
                                  <Badge className={getWorkloadColor(metric.workloadScore, avgWorkloadScore)}>
                                    {metric.workloadScore > avgWorkloadScore * 1.5 ? 'Overloaded' :
                                     metric.workloadScore < avgWorkloadScore * 0.5 ? 'Available' : 'Balanced'}
                                  </Badge>
                                </div>

                                <div className="grid grid-cols-3 gap-4 mb-3">
                                  <div className="text-center">
                                    <div className="text-lg font-semibold text-blue-600">{metric.totalLeads}</div>
                                    <div className="text-xs text-muted-foreground">Total Leads</div>
                                  </div>
                                  <div className="text-center">
                                    <div className="text-lg font-semibold text-green-600">{metric.activeLeads}</div>
                                    <div className="text-xs text-muted-foreground">Active</div>
                                  </div>
                                  <div className="text-center">
                                    <div className="text-lg font-semibold text-red-600">{metric.overdueTasks}</div>
                                    <div className="text-xs text-muted-foreground">Overdue</div>
                                  </div>
                                </div>

                                <div className="grid grid-cols-3 gap-4">
                                  <div>
                                    <div className="text-xs text-muted-foreground mb-1">Conversion Rate</div>
                                    <Progress value={metric.conversionRate} className="h-2" />
                                    <div className="text-xs mt-1">{metric.conversionRate.toFixed(1)}%</div>
                                  </div>
                                  <div>
                                    <div className="text-xs text-muted-foreground mb-1">Capacity</div>
                                    <Progress value={metric.capacity} className="h-2" />
                                    <div className="text-xs mt-1">{metric.capacity.toFixed(0)}%</div>
                                  </div>
                                  <div>
                                    <div className="text-xs text-muted-foreground mb-1">Efficiency</div>
                                    <Progress value={metric.efficiency} className="h-2" />
                                    <div className="text-xs mt-1">{metric.efficiency.toFixed(0)}%</div>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="balance" className="flex-1 overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
                {/* Auto Balance Controls */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center">
                      <Shuffle className="h-5 w-5 mr-2" />
                      Auto Balance Settings
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div>
                      <Label htmlFor="balance-mode">Balance Mode</Label>
                      <Select value={balanceMode} onValueChange={(value: any) => setBalanceMode(value)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="even">Even Distribution</SelectItem>
                          <SelectItem value="capacity">By Capacity</SelectItem>
                          <SelectItem value="performance">By Performance</SelectItem>
                        </SelectContent>
                      </Select>
                      <div className="text-sm text-muted-foreground mt-1">
                        {balanceMode === 'even' && 'Distribute leads equally among all team members'}
                        {balanceMode === 'capacity' && 'Assign leads based on individual capacity and availability'}
                        {balanceMode === 'performance' && 'Prioritize high-performing team members for lead assignment'}
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="max-leads">Max Leads per Member</Label>
                      <Input
                        id="max-leads"
                        type="number"
                        value={rebalanceSettings.maxLeadsPerMember}
                        onChange={(e) => setRebalanceSettings(prev => ({
                          ...prev,
                          maxLeadsPerMember: parseInt(e.target.value) || 50
                        }))}
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="prioritize-value"
                          checked={rebalanceSettings.prioritizeHighValue}
                          onChange={(e) => setRebalanceSettings(prev => ({
                            ...prev,
                            prioritizeHighValue: e.target.checked
                          }))}
                        />
                        <Label htmlFor="prioritize-value">Prioritize high-value leads</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="respect-team-lead"
                          checked={rebalanceSettings.respectTeamLead}
                          onChange={(e) => setRebalanceSettings(prev => ({
                            ...prev,
                            respectTeamLead: e.target.checked
                          }))}
                        />
                        <Label htmlFor="respect-team-lead">Keep team lead assignments</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="consider-performance"
                          checked={rebalanceSettings.considerPerformance}
                          onChange={(e) => setRebalanceSettings(prev => ({
                            ...prev,
                            considerPerformance: e.target.checked
                          }))}
                        />
                        <Label htmlFor="consider-performance">Consider historical performance</Label>
                      </div>
                    </div>

                    <div className="pt-4 border-t">
                      <Button 
                        onClick={handleAutoBalance}
                        className="w-full gradient-primary text-white"
                        size="lg"
                      >
                        <Shuffle className="h-4 w-4 mr-2" />
                        Start Auto Balance
                      </Button>
                      <div className="text-sm text-muted-foreground mt-2 text-center">
                        This will redistribute leads based on your settings
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Balance Preview */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center">
                      <PieChart className="h-5 w-5 mr-2" />
                      Current vs Optimal Distribution
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[400px]">
                      <div className="space-y-4">
                        {workloadMetrics.map((metric) => {
                          const optimalLeads = Math.floor(leads.length / teamMembers.length);
                          const difference = metric.totalLeads - optimalLeads;
                          
                          return (
                            <div key={metric.memberId} className="p-3 border rounded-lg">
                              <div className="flex items-center justify-between mb-2">
                                <div className="font-medium">{metric.name}</div>
                                <div className="flex items-center space-x-2">
                                  <Badge variant="outline">{metric.totalLeads} current</Badge>
                                  <ArrowRightLeft className="h-3 w-3" />
                                  <Badge variant="secondary">{optimalLeads} optimal</Badge>
                                </div>
                              </div>
                              
                              <div className="space-y-2">
                                <div className="flex justify-between text-sm">
                                  <span>Current Load</span>
                                  <span>{metric.totalLeads} leads</span>
                                </div>
                                <Progress value={(metric.totalLeads / rebalanceSettings.maxLeadsPerMember) * 100} />
                                
                                {difference !== 0 && (
                                  <div className={`text-sm ${difference > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                    {difference > 0 ? `${difference} leads over optimal` : `${Math.abs(difference)} leads under optimal`}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="recommendations" className="flex-1 overflow-hidden">
              <Card className="h-full">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center">
                    <Target className="h-5 w-5 mr-2" />
                    Smart Recommendations ({recommendations.length})
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    AI-powered suggestions to optimize your team's lead distribution and performance
                  </p>
                </CardHeader>
                <CardContent className="p-0">
                  <ScrollArea className="h-[500px]">
                    <div className="space-y-4 p-4">
                      {recommendations.length === 0 ? (
                        <div className="text-center py-12">
                          <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                          <p className="text-muted-foreground">
                            No recommendations at this time. Your team workload appears well balanced!
                          </p>
                        </div>
                      ) : (
                        recommendations.map((rec, index) => (
                          <Alert key={index} className={`border-2 ${getPriorityColor(rec.priority)}`}>
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center space-x-2 mb-2">
                                  {rec.type === 'urgent' && <AlertTriangle className="h-4 w-4 text-red-600" />}
                                  {rec.type === 'reassign' && <ArrowRightLeft className="h-4 w-4 text-blue-600" />}
                                  {rec.type === 'balance' && <Users className="h-4 w-4 text-green-600" />}
                                  <Badge className={getPriorityColor(rec.priority)}>
                                    {rec.priority.toUpperCase()} PRIORITY
                                  </Badge>
                                </div>
                                <AlertDescription>
                                  <div className="font-medium mb-1">
                                    {rec.type === 'urgent' && 'Urgent Action Required'}
                                    {rec.type === 'reassign' && `Reassign ${rec.leadCount} leads`}
                                    {rec.type === 'balance' && 'Balance Team Workload'}
                                  </div>
                                  <div className="text-sm">{rec.reason}</div>
                                  {rec.type === 'reassign' && (
                                    <div className="mt-2 text-sm">
                                      <span className="font-medium">From:</span> {rec.from} →{' '}
                                      <span className="font-medium">To:</span> {rec.to}
                                    </div>
                                  )}
                                </AlertDescription>
                              </div>
                              <div className="flex space-x-2 ml-4">
                                <Button size="sm" variant="outline">
                                  Apply
                                </Button>
                                <Button size="sm" variant="ghost">
                                  Dismiss
                                </Button>
                              </div>
                            </div>
                          </Alert>
                        ))
                      )}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="settings" className="flex-1 overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">System Configuration</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label>Auto-balance Frequency</Label>
                      <Select defaultValue="manual">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="manual">Manual Only</SelectItem>
                          <SelectItem value="daily">Daily</SelectItem>
                          <SelectItem value="weekly">Weekly</SelectItem>
                          <SelectItem value="monthly">Monthly</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>Performance Tracking</Label>
                      <div className="space-y-2 mt-2">
                        <div className="flex items-center space-x-2">
                          <input type="checkbox" id="track-response" defaultChecked />
                          <Label htmlFor="track-response">Track response times</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <input type="checkbox" id="track-conversion" defaultChecked />
                          <Label htmlFor="track-conversion">Track conversion rates</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <input type="checkbox" id="track-activity" defaultChecked />
                          <Label htmlFor="track-activity">Track activity levels</Label>
                        </div>
                      </div>
                    </div>

                    <div>
                      <Label>Notification Preferences</Label>
                      <div className="space-y-2 mt-2">
                        <div className="flex items-center space-x-2">
                          <input type="checkbox" id="notify-overload" defaultChecked />
                          <Label htmlFor="notify-overload">Workload alerts</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <input type="checkbox" id="notify-performance" defaultChecked />
                          <Label htmlFor="notify-performance">Performance alerts</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <input type="checkbox" id="notify-recommendations" defaultChecked />
                          <Label htmlFor="notify-recommendations">Weekly recommendations</Label>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Export & Import</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label>Export Data</Label>
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        <Button variant="outline" size="sm">
                          <Download className="h-4 w-4 mr-2" />
                          Analytics
                        </Button>
                        <Button variant="outline" size="sm">
                          <Download className="h-4 w-4 mr-2" />
                          Assignments
                        </Button>
                        <Button variant="outline" size="sm">
                          <Download className="h-4 w-4 mr-2" />
                          Performance
                        </Button>
                        <Button variant="outline" size="sm">
                          <Download className="h-4 w-4 mr-2" />
                          Full Report
                        </Button>
                      </div>
                    </div>

                    <div>
                      <Label>Import Configuration</Label>
                      <div className="mt-2">
                        <Button variant="outline" size="sm" className="w-full">
                          <Upload className="h-4 w-4 mr-2" />
                          Import Settings
                        </Button>
                      </div>
                    </div>

                    <div className="pt-4 border-t">
                      <Button variant="destructive" size="sm" className="w-full">
                        Reset All Settings
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 flex justify-end space-x-3 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default LeadControlSystem;
