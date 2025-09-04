import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Users, DollarSign, CheckCircle, Clock, AlertCircle } from "lucide-react";

interface AnalyticsData {
  totalLeads: number;
  newLeads: number;
  qualifiedLeads: number;
  lostLeads: number;
  pendingLeads: number;
  totalValue: number;
  conversionRate: number;
}

interface AnalyticsCardsProps {
  data: AnalyticsData;
  className?: string;
}

const AnalyticsCards = ({ data, className }: AnalyticsCardsProps) => {
  const cards = [
    {
      title: "Total Leads",
      value: data.totalLeads.toString(),
      icon: Users,
      description: "All leads in system",
      trend: "+12% from last month",
      trendUp: true,
      color: "text-primary"
    },
    {
      title: "New Leads",
      value: data.newLeads.toString(),
      icon: AlertCircle,
      description: "Leads awaiting first contact",
      trend: "+5% from last week", 
      trendUp: true,
      color: "text-blue-600"
    },
    {
      title: "Qualified Leads",
      value: data.qualifiedLeads.toString(),
      icon: CheckCircle,
      description: "Ready to convert",
      trend: "+8% from last month",
      trendUp: true,
      color: "text-green-600"
    },
    {
      title: "Pending Approval",
      value: data.pendingLeads.toString(),
      icon: Clock,
      description: "Awaiting admin review",
      trend: "-2% from last week",
      trendUp: false,
      color: "text-purple-600"
    },
    {
      title: "Pipeline Value",
      value: `$${(data.totalValue / 1000).toFixed(0)}K`,
      icon: DollarSign,
      description: "Total potential revenue",
      trend: "+15% from last month",
      trendUp: true,
      color: "text-success"
    },
    {
      title: "Conversion Rate",
      value: `${data.conversionRate}%`,
      icon: TrendingUp,
      description: "Qualified/Total leads",
      trend: "+3% from last month",
      trendUp: true,
      color: "text-primary"
    }
  ];

  return (
    <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 ${className}`}>
      {cards.map((card, index) => (
        <Card key={index} className="crm-card hover:shadow-lg transition-all duration-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {card.title}
            </CardTitle>
            <card.icon className={`h-5 w-5 ${card.color}`} />
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="text-3xl font-bold text-foreground">{card.value}</div>
              <p className="text-xs text-muted-foreground">{card.description}</p>
              <div className="flex items-center space-x-1 text-xs">
                {card.trendUp ? (
                  <TrendingUp className="h-3 w-3 text-success" />
                ) : (
                  <TrendingDown className="h-3 w-3 text-destructive" />
                )}
                <span className={card.trendUp ? "text-success" : "text-destructive"}>
                  {card.trend}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default AnalyticsCards;