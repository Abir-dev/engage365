import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { LeadStatus } from "./StatusBadge";

interface ChartData {
  name: string;
  value: number;
  color?: string;
}

interface LeadsChartProps {
  statusData: { status: LeadStatus; count: number }[];
  timelineData?: { date: string; leads: number }[];
  className?: string;
}

const COLORS = {
  new: '#3b82f6',
  contacted: '#f97316', 
  qualified: '#22c55e',
  lost: '#ef4444',
  pending: '#a855f7'
};

const STATUS_LABELS = {
  new: 'New',
  contacted: 'Contacted',
  qualified: 'Qualified', 
  lost: 'Lost',
  pending: 'Pending'
};

const LeadsChart = ({ statusData, timelineData, className }: LeadsChartProps) => {
  const barData = statusData.map(item => ({
    name: STATUS_LABELS[item.status],
    value: item.count,
    fill: COLORS[item.status]
  }));

  const pieData = statusData.map(item => ({
    name: STATUS_LABELS[item.status],
    value: item.count,
    color: COLORS[item.status]
  }));

  // Generate mock timeline data if not provided
  const defaultTimelineData = [
    { date: 'Jan 15', leads: 12 },
    { date: 'Jan 16', leads: 8 },
    { date: 'Jan 17', leads: 15 },
    { date: 'Jan 18', leads: 6 },
    { date: 'Jan 19', leads: 11 },
    { date: 'Jan 20', leads: 9 },
    { date: 'Jan 21', leads: 14 },
    { date: 'Jan 22', leads: 7 },
    { date: 'Jan 23', leads: 13 },
    { date: 'Jan 24', leads: 10 }
  ];

  const lineData = timelineData || defaultTimelineData;

  return (
    <div className={`grid grid-cols-1 lg:grid-cols-2 gap-6 ${className}`}>
      {/* Bar Chart - Leads by Status */}
      <Card className="crm-card">
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Leads by Status</CardTitle>
          <CardDescription>Distribution of leads across different stages</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={barData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis 
                dataKey="name" 
                className="text-xs" 
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <YAxis 
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'hsl(var(--popover))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '6px',
                  color: 'hsl(var(--popover-foreground))'
                }}
              />
              <Bar dataKey="value" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Pie Chart - Status Distribution */}
      <Card className="crm-card">
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Status Distribution</CardTitle>
          <CardDescription>Percentage breakdown of lead statuses</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={120}
                paddingAngle={2}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'hsl(var(--popover))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '6px',
                  color: 'hsl(var(--popover-foreground))'
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap justify-center gap-4 mt-4">
            {pieData.map((entry, index) => (
              <div key={index} className="flex items-center space-x-2">
                <div 
                  className="w-3 h-3 rounded-full" 
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-sm text-muted-foreground">{entry.name}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Line Chart - Lead Creation Timeline */}
      <Card className="crm-card lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Lead Creation Timeline</CardTitle>
          <CardDescription>Number of leads created over the past 10 days</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={lineData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis 
                dataKey="date" 
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <YAxis 
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'hsl(var(--popover))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '6px',
                  color: 'hsl(var(--popover-foreground))'
                }}
              />
              <Line 
                type="monotone" 
                dataKey="leads" 
                stroke="hsl(var(--primary))" 
                strokeWidth={3}
                dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, stroke: 'hsl(var(--primary))', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
};

export default LeadsChart;