import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LabelList } from 'recharts';

interface LeadsChartProps {
  statusData: { status: string; count: number }[];
  className?: string;
}

const STATUS_LABELS: Record<string, string> = {
  not_connected_yet: 'not connected yet',
  dnp: 'dnp',
  call_again_later: 'call again later',
  not_attended: 'not attended',
  in_pipeline: 'in pipeline',
  promised_to_pay: 'promised to pay',
  closed: 'closed',
  invalid_details_junk: 'invalid details/junk',
  closed_not_interested: 'closed not interested',
};

const BAR_COLORS = [
  '#3b82f6', '#f97316', '#22c55e', '#ef4444', '#a855f7', '#10b981', '#6366f1', '#f59e0b', '#ec4899'
];

const LeadsChart = ({ statusData, className }: LeadsChartProps) => {
  // Map statusData to chart data with labels and colors
  const chartData = statusData.map((item, index) => ({
    name: STATUS_LABELS[item.status] || item.status,
    value: item.count,
    fill: BAR_COLORS[index % BAR_COLORS.length],
  }));

  return (
    <Card className={`crm-card ${className || ''}`}>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">My Lead Funnel</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
            barCategoryGap="20%"
          >
            <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
            <XAxis type="number" />
            <YAxis dataKey="name" type="category" width={150} />
            <Tooltip />
            <Bar dataKey="value" radius={[0, 10, 10, 0]}>
              <LabelList dataKey="value" position="right" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};

export default LeadsChart;
