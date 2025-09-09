import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

interface RefreshButtonProps {
  className?: string;
  title?: string;
}

const RefreshButton = ({ className, title = "Refresh" }: RefreshButtonProps) => {
  const handleRefresh = () => {
    window.location.reload();
  };

  return (
    <Button
      aria-label={title}
      title={title}
      variant="outline"
      size="icon"
      className={cn("rounded-full", className)}
      onClick={handleRefresh}
    >
      <RefreshCw className="h-4 w-4" />
    </Button>
  );
};

export default RefreshButton;


