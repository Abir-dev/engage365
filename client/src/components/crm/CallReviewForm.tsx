import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Lead } from "./LeadCard";

// Extended Lead interface to include firstName and lastName for backend compatibility
interface ExtendedLead extends Lead {
  firstName?: string;
  lastName?: string;
}
import callReviewService, { CallType, CustomerResponse } from "../../services/callReviewService";
import { Phone, Clock, MessageSquare, Save, Star, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/contexts/UserContext";

interface CallReviewFormProps {
  selectedLead: ExtendedLead | null;
  onSubmitReview?: (leadId: string, reviewData: unknown) => void;
}

const CallReviewForm = ({ selectedLead, onSubmitReview }: CallReviewFormProps) => {
  // Form state matching Prisma schema exactly
  const [callDate, setCallDate] = useState<string>(new Date().toISOString().slice(0, 16));
  const [callDuration, setCallDuration] = useState<number>(5);
  const [callType, setCallType] = useState<CallType>(CallType.OUTGOING);
  const [customerResponse, setCustomerResponse] = useState<CustomerResponse | "">("");
  const [discussionPoints, setDiscussionPoints] = useState<string>("");
  const [nextAction, setNextAction] = useState<string>("");
  const [followDate, setFollowDate] = useState<string>("");
  const [rating, setRating] = useState<number>(5);
  const [remarks, setRemarks] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { toast } = useToast();
  const { user } = useUser();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedLead) {
      toast({
        title: "No Lead Selected",
        description: "Please select a lead to review a call.",
        variant: "destructive",
      });
      return;
    }

    if (!user?.id) {
      toast({
        title: "Authentication Error",
        description: "User authentication is required to submit call reviews.",
        variant: "destructive",
      });
      return;
    }

    // Validate required fields according to Prisma schema
    const newErrors: Record<string, string> = {};
    
    if (!callDate) newErrors.callDate = "Call date is required";
    if (!callDuration || callDuration <= 0) newErrors.callDuration = "Call duration must be greater than 0 minutes";
    if (!customerResponse) newErrors.customerResponse = "Customer response is required";
    if (!discussionPoints.trim()) newErrors.discussionPoints = "Discussion points are required";
    if (!nextAction.trim()) newErrors.nextAction = "Next action is required";
    if (!followDate) newErrors.followDate = "Follow-up date is required";
    if (!rating || rating < 1 || rating > 10) newErrors.rating = "Rating must be between 1 and 10";
    if (!remarks.trim()) newErrors.remarks = "Remarks are required";

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      toast({
        title: "Validation Error",
        description: "Please fix the form errors and try again.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      // Prepare API data directly matching Prisma schema
      const apiData = {
        callDate: callDate ? new Date(callDate).toISOString() : new Date().toISOString(),
        callDuration,
        callType,
        customerResponse: customerResponse as CustomerResponse, // CustomerResponse enum
        discussionPoints,
        nextAction,
        followDate: followDate ? new Date(followDate).toISOString() : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        rating,
        remarks,
        leadId: selectedLead.id
      };

      // Make API call
      const response = await callReviewService.createCallReview(apiData, user.id);

      // Call parent callback if provided
      onSubmitReview?.(selectedLead.id, response);
      
      // Reset form
      setCallDate(new Date().toISOString().slice(0, 16));
      setCallDuration(5);
      setCallType(CallType.OUTGOING);
      setCustomerResponse("");
      setDiscussionPoints("");
      setNextAction("");
      setFollowDate("");
      setRating(5);
      setRemarks("");

      toast({
        title: "Call Review Submitted",
        description: `Call review for ${selectedLead.name || `${selectedLead.firstName} ${selectedLead.lastName}`} has been recorded successfully.`,
      });

    } catch (error) {
      console.error('Error submitting call review:', error);
      setErrors({ submit: error instanceof Error ? error.message : 'Failed to submit call review' });
      
      toast({
        title: "Submission Error",
        description: error instanceof Error ? error.message : "Failed to submit call review. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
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
            Reviewing call with {selectedLead.name || `${selectedLead.firstName} ${selectedLead.lastName}`} from {selectedLead.company}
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
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Submit Error Display */}
            {errors.submit && (
              <Alert className="bg-red/10 border-red/20">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-700">
                  <strong>Error:</strong> {errors.submit}
                </AlertDescription>
              </Alert>
            )}

            {/* Call Date and Duration */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  <Clock className="h-5 w-5 mr-2 text-primary" />
                  Call Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="callDate">Call Date & Time *</Label>
                    <Input
                      id="callDate"
                      type="datetime-local"
                      value={callDate}
                      onChange={(e) => setCallDate(e.target.value)}
                      className={errors.callDate ? "border-red-500" : ""}
                    />
                    {errors.callDate && <p className="text-sm text-red-500">{errors.callDate}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="callDuration">Call Duration (minutes) *</Label>
                    <Input
                      id="callDuration"
                      type="number"
                      min="0"
                      max="999"
                      value={callDuration}
                      onChange={(e) => setCallDuration(parseInt(e.target.value) || 0)}
                      placeholder="15"
                      className={errors.callDuration ? "border-red-500" : ""}
                    />
                    {errors.callDuration && <p className="text-sm text-red-500">{errors.callDuration}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="callType">Call Type *</Label>
                    <Select value={callType} onValueChange={(value: CallType) => setCallType(value)}>
                      <SelectTrigger className={errors.callType ? "border-red-500" : ""}>
                        <SelectValue placeholder="Select call type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={CallType.OUTGOING}>Outgoing Call</SelectItem>
                        <SelectItem value={CallType.INCOMING}>Incoming Call</SelectItem>
                        <SelectItem value={CallType.MISSED}>Missed Call</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.callType && <p className="text-sm text-red-500">{errors.callType}</p>}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Customer Response and Rating */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  <MessageSquare className="h-5 w-5 mr-2 text-primary" />
                  Customer Response & Rating
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="customerResponse">Customer Response *</Label>
                    <Select value={customerResponse} onValueChange={(value) => setCustomerResponse(value as CustomerResponse)}>
                      <SelectTrigger className={errors.customerResponse ? "border-red-500" : ""}>
                        <SelectValue placeholder="Select customer response" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={CustomerResponse.INTERESTED}>Interested</SelectItem>
                        <SelectItem value={CustomerResponse.NOT_INTERESTED}>Not Interested</SelectItem>
                        <SelectItem value={CustomerResponse.CALLBACK_REQUESTED}>Callback Requested</SelectItem>
                        <SelectItem value={CustomerResponse.NO_ANSWER}>No Answer</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.customerResponse && <p className="text-sm text-red-500">{errors.customerResponse}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="rating">Call Rating (1-10) *</Label>
                    <div className="flex items-center space-x-2">
                      <Input
                        id="rating"
                        type="number"
                        min="1"
                        max="10"
                        value={rating}
                        onChange={(e) => setRating(parseInt(e.target.value) || 5)}
                        className={`w-20 ${errors.rating ? 'border-red-500' : ''}`}
                      />
                      <div className="flex items-center">
                        {[...Array(rating)].map((_, i) => (
                          <Star key={i} className="h-4 w-4 text-yellow-400 fill-current" />
                        ))}
                        {[...Array(10 - rating)].map((_, i) => (
                          <Star key={i} className="h-4 w-4 text-gray-300" />
                        ))}
                      </div>
                    </div>
                    {errors.rating && <p className="text-sm text-red-500">{errors.rating}</p>}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Discussion Points */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Discussion Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="discussionPoints">Discussion Points *</Label>
                  <Textarea
                    id="discussionPoints"
                    placeholder="Enter detailed notes about the call conversation, customer interest level, concerns, questions asked, etc."
                    value={discussionPoints}
                    onChange={(e) => setDiscussionPoints(e.target.value)}
                    rows={4}
                    className={`resize-none ${errors.discussionPoints ? 'border-red-500' : ''}`}
                  />
                  {errors.discussionPoints && <p className="text-sm text-red-500">{errors.discussionPoints}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="remarks">Additional Remarks *</Label>
                  <Textarea
                    id="remarks"
                    placeholder="Additional comments, observations, or important details about the call..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    rows={3}
                    className={`resize-none ${errors.remarks ? 'border-red-500' : ''}`}
                  />
                  {errors.remarks && <p className="text-sm text-red-500">{errors.remarks}</p>}
                </div>
              </CardContent>
            </Card>

            {/* Next Action and Follow-up */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Follow-up Planning</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="nextAction">Next Action Required *</Label>
                    <Textarea
                      id="nextAction"
                      placeholder="Describe the specific next steps or actions needed..."
                      value={nextAction}
                      onChange={(e) => setNextAction(e.target.value)}
                      rows={3}
                      className={`resize-none ${errors.nextAction ? 'border-red-500' : ''}`}
                    />
                    {errors.nextAction && <p className="text-sm text-red-500">{errors.nextAction}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="followDate">Follow-up Date *</Label>
                    <Input
                      id="followDate"
                      type="datetime-local"
                      value={followDate}
                      onChange={(e) => setFollowDate(e.target.value)}
                      min={new Date().toISOString().slice(0, 16)}
                      className={errors.followDate ? "border-red-500" : ""}
                    />
                    {errors.followDate && <p className="text-sm text-red-500">{errors.followDate}</p>}
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex items-center justify-between pt-4">
              <div className="flex items-center text-sm text-muted-foreground">
                <Clock className="h-4 w-4 mr-2" />
                Review will be timestamped and saved to database
              </div>
              <Button 
                type="submit" 
                disabled={isSubmitting}
                className="gradient-primary text-white min-w-[160px]"
              >
                {isSubmitting ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Submitting...
                  </div>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Submit Call Review
                  </>
                )}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
};

export default CallReviewForm;