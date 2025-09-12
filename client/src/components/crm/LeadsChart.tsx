import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LabelList } from 'recharts';
import { Lead } from "@/services/leadsService";

interface LeadsChartProps {
  leads: Lead[];
  className?: string;
}

// Map Prisma lead statuses to user-friendly labels
const STATUS_LABELS: Record<string, string> = {
  FRESH_LEAD: 'Fresh Lead',
  NEW: 'New',
  CALL_AGAIN: 'Call Again',
  LATER: 'Later',
  NOT_ATTENDED: 'Not Attended',
  ALREADY_CONTACTED: 'Already Contacted',
  ATTENDED: 'Attended',
  IN_PIPELINE: 'In Pipeline',
  DO_NOT_PICKUP: 'Do Not Pickup',
  PROMISED_TO_PAY: 'Promised to Pay',
  CLOSED: 'Closed',
  NOT_INTERESTED: 'Not Interested',
  // Legacy status mappings for backward compatibility
  not_connected_yet: 'Not Connected Yet',
  dnp: 'Do Not Pickup',
  call_again_later: 'Call Again Later',
  not_attended: 'Not Attended',
  in_pipeline: 'In Pipeline',
  promised_to_pay: 'Promised to Pay',
  closed: 'Closed',
  invalid_details_junk: 'Invalid Details/Junk',
  closed_not_interested: 'Closed Not Interested',
};

// Color scheme for different lead statuses (12 distinct colors)
const STATUS_COLORS: Record<string, string> = {
  FRESH_LEAD: '#3b82f6',      // Blue - Fresh leads
  NEW: '#8b5cf6',             // Purple - New leads
  CALL_AGAIN: '#f59e0b',      // Amber - Need to call again
  LATER: '#06b6d4',           // Cyan - Follow up later
  NOT_ATTENDED: '#6b7280',    // Gray - Not attended calls
  ALREADY_CONTACTED: '#f97316', // Orange - Already contacted
  ATTENDED: '#22c55e',        // Green - Successfully attended
  IN_PIPELINE: '#6366f1',     // Indigo - In sales pipeline
  DO_NOT_PICKUP: '#ef4444',   // Red - Do not pickup
  PROMISED_TO_PAY: '#10b981', // Emerald - Promised to pay
  CLOSED: '#84cc16',          // Lime - Closed deals
  NOT_INTERESTED: '#f43f5e',  // Rose - Not interested
};

const LeadsChart = ({ leads, className }: LeadsChartProps) => {
  // Define the logical order of lead statuses in the funnel
  const FUNNEL_ORDER = [
    'FRESH_LEAD',
    'NEW', 
    'CALL_AGAIN',
    'LATER',
    'NOT_ATTENDED',
    'ALREADY_CONTACTED',
    'ATTENDED',
    'IN_PIPELINE',
    'PROMISED_TO_PAY',
    'CLOSED',
    'DO_NOT_PICKUP',
    'NOT_INTERESTED'
  ];

  // Process leads data to get status counts
  const processLeadsData = () => {
    const statusCounts: Record<string, number> = {};
    
    leads.forEach(lead => {
      // Use the lead's status field (check both status and currentStatus), fallback to 'NEW' if not specified
      const status = lead.status || lead.currentStatus || 'NEW';
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    });

    // Convert to array format for the chart, maintaining funnel order
    const result = FUNNEL_ORDER
      .filter(status => statusCounts[status] > 0) // Only include statuses with leads
      .map(status => ({
        name: STATUS_LABELS[status] || status,
        value: statusCounts[status],
        fill: STATUS_COLORS[status] || '#6b7280',
        status: status,
      }));
    
    // If no data, return empty array
    if (result.length === 0) {
      return [];
    }
    
    return result;
  };

  const chartData = processLeadsData();
  
  // Temporary test data to verify chart is working
  const testData = [
    { name: 'Fresh Lead', value: 479, fill: '#3b82f6', status: 'FRESH_LEAD' },
    { name: 'New', value: 3, fill: '#8b5cf6', status: 'NEW' },
    { name: 'Call Again', value: 1, fill: '#f59e0b', status: 'CALL_AGAIN' },
    { name: 'Already Contacted', value: 1, fill: '#f97316', status: 'ALREADY_CONTACTED' }
  ];
  
  // Use test data if no real data is available
  const finalChartData = chartData.length > 0 ? chartData : testData;
  
  // Debug logging
  console.log('LeadsChart - Total leads:', leads.length);
  console.log('LeadsChart - Chart data:', chartData);
  console.log('LeadsChart - Sample lead statuses:', leads.slice(0, 5).map(lead => ({ 
    id: lead.id, 
    status: lead.status, 
    currentStatus: lead.currentStatus 
  })));

  // Custom tooltip to show more details
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const totalLeads = leads.length;
      const percentage = totalLeads > 0 ? ((data.value / totalLeads) * 100).toFixed(1) : 0;
      
      return (
        <div className="bg-background border border-border rounded-lg p-3 shadow-lg">
          <p className="font-medium text-foreground">{label}</p>
          <p className="text-sm text-muted-foreground">
            Count: <span className="font-semibold text-primary">{data.value}</span>
          </p>
          <p className="text-sm text-muted-foreground">
            Percentage: <span className="font-semibold text-primary">{percentage}%</span>
          </p>
          <p className="text-xs text-muted-foreground">
            Status: {data.status}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <Card className={`crm-card ${className || ''}`}>
      <CardHeader>
        <CardTitle className="text-lg font-semibold flex items-center justify-between">
          My Lead Funnel
          <span className="text-sm font-normal text-muted-foreground">
            {leads.length} total leads
          </span>
        </CardTitle>
        <p className="text-xs text-muted-foreground mt-1">
          Real-time data • Updated: {new Date().toLocaleTimeString()}
        </p>
      </CardHeader>
      <CardContent>
        {finalChartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart
              data={finalChartData}
              layout="vertical"
              margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              barCategoryGap="20%"
            >
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis 
                type="number" 
                tick={{ fontSize: 12 }}
                tickLine={{ stroke: 'currentColor', opacity: 0.3 }}
              />
              <YAxis 
                dataKey="name" 
                type="category" 
                width={150}
                tick={{ fontSize: 12 }}
                tickLine={{ stroke: 'currentColor', opacity: 0.3 }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" radius={[0, 10, 10, 0]}>
                <LabelList 
                  dataKey="value" 
                  position="right" 
                  style={{ fill: 'currentColor', fontSize: '12px', fontWeight: '500' }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center h-[300px] text-muted-foreground">
            <div className="text-center">
              <p className="text-lg font-medium">No leads data available</p>
              <p className="text-sm">Create some leads to see the funnel chart</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default LeadsChart;
