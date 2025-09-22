import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Mail, User, Shield, Lock, Pencil } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export interface EditEmployeeData {
  id: string;
  username: string;
  email: string;
  role: 'ADMIN' | 'TEAM_LEAD' | 'EMPLOYEE';
}

interface EditEmployeeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: EditEmployeeData | null;
  onSave: (payload: { username?: string; email?: string; role?: string; password?: string }) => Promise<void>;
}

const EditEmployeeModal = ({ open, onOpenChange, employee, onSave }: EditEmployeeModalProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    role: "",
    password: ""
  });
  const { toast } = useToast();

  useEffect(() => {
    if (employee) {
      setFormData({
        username: employee.username || "",
        email: employee.email || "",
        role: (employee.role === 'ADMIN' || employee.role === 'TEAM_LEAD' || employee.role === 'EMPLOYEE' || employee.role === 'SUB_ADMIN') ? employee.role : 'EMPLOYEE',
        password: ""
      });
    }
  }, [employee]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employee) return;
    setIsLoading(true);

    // Basic validation
    if (!formData.username || !formData.email || !formData.role) {
      toast({ title: "Missing Information", description: "Please fill in name, email and role.", variant: "destructive" });
      setIsLoading(false);
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      toast({ title: "Invalid Email", description: "Enter a valid email address.", variant: "destructive" });
      setIsLoading(false);
      return;
    }

    // Password optional, but if provided enforce min length
    if (formData.password && formData.password.length < 6) {
      toast({ title: "Weak Password", description: "Password must be at least 6 characters.", variant: "destructive" });
      setIsLoading(false);
      return;
    }

    try {
      await onSave({
        username: formData.username,
        email: formData.email,
        role: formData.role,
        password: formData.password || undefined
      });
      toast({ title: "Employee updated" });
      onOpenChange(false);
      setFormData(prev => ({ ...prev, password: "" }));
    } catch (error: any) {
      toast({ title: "Update failed", description: error?.message || "Try again.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center text-xl font-semibold">
            <Pencil className="h-5 w-5 mr-2 text-primary" />
            Edit Employee
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="username" className="flex items-center">
                <User className="h-4 w-4 mr-2" />
                Full Name
              </Label>
              <Input id="username" placeholder="Enter full name" value={formData.username} onChange={(e) => handleInputChange("username", e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="flex items-center">
                <Mail className="h-4 w-4 mr-2" />
                Email Address
              </Label>
              <Input id="email" type="email" placeholder="employee@engage365.com" value={formData.email} onChange={(e) => handleInputChange("email", e.target.value)} required />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="role" className="flex items-center">
                <Shield className="h-4 w-4 mr-2" />
                Role
              </Label>
              <Select value={formData.role} onValueChange={(value) => handleInputChange("role", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EMPLOYEE">Employee</SelectItem>
                  <SelectItem value="TEAM_LEAD">Team Lead</SelectItem>
                 <SelectItem value="SUB_ADMIN">Sub Admin</SelectItem>
                  <SelectItem value="ADMIN">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="flex items-center">
                <Lock className="h-4 w-4 mr-2" />
                New Password (optional)
              </Label>
              <Input id="password" type="password" placeholder="Enter password (min 6)" value={formData.password} onChange={(e) => handleInputChange("password", e.target.value)} />
            </div>
          </div>

          <div className="flex items-center justify-between pt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>Cancel</Button>
            <Button type="submit" className="gradient-primary text-white" disabled={isLoading}>
              <Pencil className="h-4 w-4 mr-2" />
              {isLoading ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditEmployeeModal;


