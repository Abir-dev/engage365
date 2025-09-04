import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Lead } from "./LeadCard";
import { Phone, Clock, MessageSquare, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface CallReviewFormProps {
  selectedLead: Lead | null;
  onSubmitReview?: (leadId: string, reviewData: any) => void;
}

const CallReviewForm = ({ selectedLead, onSubmitReview }: CallReviewFormProps) => {
  const [callOutcome, setCallOutcome] = useState<string>("");
  const [callDuration, setCallDuration] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [nextAction, setNextAction] = useState<string>("");
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedLead) {
      toast({
        title: "No Lead Selected",
        description: "Please select a lead to review a call.",
        variant: "destructive",
      });
      return;
    }

    if (!callOutcome || !notes) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    const reviewData = {
      callOutcome,
      callDuration,
      notes,
      nextAction,
      reviewDate: new Date().toISOString(),
      reviewedBy: "Current User" // This would come from context in a real app
    };

    onSubmitReview?.(selectedLead.id, reviewData);
    
    // Reset form
    setCallOutcome("");
    setCallDuration("");
    setNotes("");
    setNextAction("");

    toast({
      title: "Call Review Submitted",
      description: `Call review for ${selectedLead.name} has been recorded.`,
    });
  };

  return (
    <Card className="crm-card">
      <CardHeader>
        <CardTitle className="text-lg font-semibold flex items-center">
          <Phone className="h-5 w-5 mr-2 text-primary" />
          Call Review Form
        </CardTitle>
        {selectedLead && (
          <p className="text-muted-foreground text-sm">
            Reviewing call with {selectedLead.name} from {selectedLead.company}
          </p>
        )}
      </CardHeader>
      <CardContent>
        {!selectedLead ? (
          <div className="text-center py-8">
            <Phone className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">Select a lead from the table to review a call</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="callOutcome">Call Outcome *</Label>
                <Select value={callOutcome} onValueChange={setCallOutcome}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select call outcome" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="connected">Connected & Spoke</SelectItem>
                    <SelectItem value="voicemail">Left Voicemail</SelectItem>
                    <SelectItem value="no-answer">No Answer</SelectItem>
                    <SelectItem value="busy">Line Busy</SelectItem>
                    <SelectItem value="wrong-number">Wrong Number</SelectItem>
                    <SelectItem value="callback-requested">Callback Requested</SelectItem>
                    <SelectItem value="not-interested">Not Interested</SelectItem>
                    <SelectItem value="interested">Very Interested</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="callDuration">Call Duration</Label>
                <Select value={callDuration} onValueChange={setCallDuration}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select duration" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="under-1">Under 1 minute</SelectItem>
                    <SelectItem value="1-5">1-5 minutes</SelectItem>
                    <SelectItem value="5-15">5-15 minutes</SelectItem>
                    <SelectItem value="15-30">15-30 minutes</SelectItem>
                    <SelectItem value="over-30">Over 30 minutes</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Call Notes *</Label>
              <Textarea
                id="notes"
                placeholder="Enter detailed notes about the call conversation, customer interest level, concerns, questions asked, etc."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                className="resize-none"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="nextAction">Next Action Required</Label>
              <Select value={nextAction} onValueChange={setNextAction}>
                <SelectTrigger>
                  <SelectValue placeholder="Select next action" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="follow-up-call">Schedule Follow-up Call</SelectItem>
                  <SelectItem value="send-proposal">Send Proposal</SelectItem>
                  <SelectItem value="send-info">Send Information</SelectItem>
                  <SelectItem value="schedule-demo">Schedule Demo</SelectItem>
                  <SelectItem value="qualify-further">Further Qualification Needed</SelectItem>
                  <SelectItem value="escalate">Escalate to Manager</SelectItem>
                  <SelectItem value="no-action">No Further Action</SelectItem>
                  <SelectItem value="remove-from-list">Remove from Active List</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between pt-4">
              <div className="flex items-center text-sm text-muted-foreground">
                <Clock className="h-4 w-4 mr-2" />
                Review will be timestamped and saved
              </div>
              <Button type="submit" className="gradient-primary text-white">
                <Save className="h-4 w-4 mr-2" />
                Submit Call Review
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
};

export default CallReviewForm;