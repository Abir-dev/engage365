import { useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle2 } from "lucide-react";
import { Lead, createLead } from "@/services/leadsService";
import { useUser } from "@/contexts/UserContext";
import { toast } from "@/hooks/use-toast";

interface ExtractFromSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImported?: (newLeads: Lead[]) => void;
}

type ParsedRow = Record<string, any>;

const REQUIRED_FIELDS = ["leadId", "customerName", "contactNumber", "leadType", "currentStatus", "date"];

const normalizeHeader = (header: string) => header.trim().toLowerCase().replace(/\s+/g, "_");

const mapRowToLead = (row: ParsedRow) => {
  const get = (keys: string[]) => {
    for (const key of keys) {
      if (row[key] !== undefined && row[key] !== null && String(row[key]).trim() !== "") return String(row[key]).trim();
    }
    return undefined;
  };

  // Convert scientific notation to regular phone number
  const formatPhoneNumber = (value: any) => {
    if (!value) return undefined;
    const str = String(value);
    if (str.includes('E+')) {
      // Convert scientific notation to regular number
      const num = parseFloat(str);
      return Math.floor(num).toString();
    }
    return str;
  };

  // Convert date from MM/DD/YY to YYYY-MM-DD
  const formatDate = (dateStr: any) => {
    if (!dateStr || String(dateStr).includes('#')) return new Date().toISOString().split("T")[0];
    const str = String(dateStr);
    if (str.includes('/')) {
      const parts = str.split('/');
      if (parts.length === 3) {
        const month = parts[0].padStart(2, '0');
        const day = parts[1].padStart(2, '0');
        const year = parts[2].length === 2 ? `20${parts[2]}` : parts[2];
        return `${year}-${month}-${day}`;
      }
    }
    return new Date().toISOString().split("T")[0];
  };

  const customerName = get(["customer", "customername", "name", "full_name", "customer_name", "client_name"]); 
  const contactNumber = formatPhoneNumber(get([
    "contact_n", "contactnumber", "phone", "mobile", "contact_no", "phone_number", "contact",
    "contact_number", "phone_no", "mobile_number", "contact_number", "phone_number", "contact_number"
  ]));

  console.log("Row data:", row);
  console.log("Available keys:", Object.keys(row));
  console.log("Looking for customerName in keys:", Object.keys(row));
  console.log("Found customerName:", customerName);
  console.log("Looking for contactNumber in keys:", Object.keys(row));
  console.log("Found contactNumber:", contactNumber);
  
  // Debug: Check what values are in each key
  Object.keys(row).forEach(key => {
    console.log(`Key "${key}":`, row[key]);
  });

  // Handle the "Alternative Email ID" column which contains both phone numbers and emails
  const alternativeEmailIdValue = get(["alternative_email_id"]);
  let alternativeNo = undefined;
  let emailId = undefined;
  
  if (alternativeEmailIdValue) {
    const str = String(alternativeEmailIdValue);
    if (str.includes('@')) {
      // It's an email
      emailId = str;
    } else if (str.includes('E+') || /^\d+$/.test(str.replace(/[^\d]/g, ''))) {
      // It's a phone number in scientific notation or regular number
      alternativeNo = formatPhoneNumber(str);
    }
  }

  // If we still don't have a contact number, try to find it in any column that might contain phone numbers
  let finalContactNumber = contactNumber;
  if (!finalContactNumber) {
    // Look for phone numbers in any column
    Object.keys(row).forEach(key => {
      const value = row[key];
      if (value && (String(value).includes('E+') || /^\d+$/.test(String(value).replace(/[^\d]/g, '')))) {
        console.log(`Found potential phone number in key "${key}":`, value);
        finalContactNumber = formatPhoneNumber(value);
      }
    });
  }

  // Helper function to map lead types to valid enum values
  const mapLeadType = (leadType: string | undefined): string => {
    if (!leadType) return "DIRECT_LEAD";
    
    const type = leadType.toString().toUpperCase().replace(/[^A-Z0-9]/g, "_");
    
    // Map common variations to valid enum values
    const typeMap: Record<string, string> = {
      "B2C_STUDENT": "B2C_STUDENT",
      "B2C_STUDENTS": "B2C_STUDENT", 
      "B2B_COMPANY": "B2B_COMPANY",
      "B2B_COMPANIES": "B2B_COMPANY",
      "B2B_STUDENT": "B2B_STUDENT",
      "B2B_STUDENTS": "B2B_STUDENT",
      "SOCIAL_MEDIA": "SOCIAL_MEDIA_LEAD",
      "SOCIAL_MEDIA_LEAD": "SOCIAL_MEDIA_LEAD",
      "WEBSITE": "WEBSITE_LEAD",
      "WEBSITE_LEAD": "WEBSITE_LEAD",
      "REFERRAL": "REFERRAL_LEAD",
      "REFERRAL_LEAD": "REFERRAL_LEAD",
      "COLD_CALL": "COLD_CALL",
      "DIRECT": "DIRECT_LEAD",
      "DIRECT_LEAD": "DIRECT_LEAD"
    };
    
    return typeMap[type] || "DIRECT_LEAD";
  };

  // Helper function to map status to valid enum values
  const mapStatus = (status: string | undefined): string => {
    if (!status) return "FRESH_LEAD";
    
    const statusStr = status.toString().toUpperCase().replace(/[^A-Z0-9]/g, "_");
    
    const statusMap: Record<string, string> = {
      "FRESH_LEAD": "FRESH_LEAD",
      "NEW": "NEW",
      "CALL_AGAIN": "CALL_AGAIN",
      "LATER": "LATER",
      "NOT_ATTENDED": "NOT_ATTENDED",
      "ALREADY_CONTACTED": "ALREADY_CONTACTED",
      "ATTENDED": "ATTENDED",
      "IN_PIPELINE": "IN_PIPELINE",
      "DO_NOT_PICKUP": "DO_NOT_PICKUP",
      "PROMISED_TO_PAY": "PROMISED_TO_PAY",
      "CLOSED": "CLOSED"
    };
    
    return statusMap[statusStr] || "FRESH_LEAD";
  };

  const mapped = {
    leadId: get(["lead_id", "leadid", "id", "external_id"]) || crypto.randomUUID(),
    date: formatDate(get(["date", "created_at", "lead_date"])),
    leadType: mapLeadType(get(["lead_modi_lead_type", "leadtype", "source", "lead_type", "type"])),
    customerName,
    contactNumber: finalContactNumber,
    alternativeNo: alternativeNo || formatPhoneNumber(get(["alternativeno", "alt_phone", "alternate_number", "alt_number"])),
    emailId: emailId || get(["emailid", "email", "email_id"]),
    education: get(["education", "college", "qualification"]) || undefined,
    passOutYear: get(["pass_out_y", "passoutyear", "pass_out_year", "year"]) || undefined,
    productOfInterest: get(["product_of_follow-up", "productofinterest", "product", "interest", "product_of_interest", "course"]) || "Launchpad",
    followUpDate: undefined, // Not in your sheet
    currentStatus: mapStatus(get(["current_st", "currentstatus", "status", "current_status", "lead_status"])),
    remarks: get(["remarks", "notes", "comments", "description"]) || undefined,
  } as Partial<Lead>;

  console.log("Mapped row:", row, "->", mapped);
  return mapped;
};

const ExtractFromSheetModal = ({ isOpen, onClose, onImported }: ExtractFromSheetModalProps) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { user } = useUser();
  const [fileName, setFileName] = useState<string>("");
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [parsingError, setParsingError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [doneCount, setDoneCount] = useState(0);

  const resetModal = () => {
    setFileName("");
    setRows([]);
    setParsingError(null);
    setImporting(false);
    setProgress(0);
    setDoneCount(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleClose = () => {
    resetModal();
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setParsingError(null);
    setRows([]);
    setFileName(file?.name || "");
    if (!file) return;

    try {
      const XLSX = await import("xlsx");
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: "array" });
      const firstSheet = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheet];
      const json: any[] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

      console.log("Raw JSON from sheet:", json);

      if (json.length < 2) {
        setParsingError("Sheet appears empty or missing headers.");
        return;
      }

      const headers = (json[0] as string[]).map((h) => normalizeHeader(String(h || "")));
      console.log("Original headers:", json[0]);
      console.log("Normalized headers:", headers);
      console.log("First data row:", json[1]);
      
      const records: ParsedRow[] = [];
      for (let i = 1; i < json.length; i++) {
        const row = json[i] as any[];
        if (!row || row.every((cell) => cell === null || cell === undefined || String(cell).trim() === "")) continue;
        const rec: ParsedRow = {};
        headers.forEach((h, idx) => {
          rec[h] = row[idx];
        });
        records.push(rec);
      }
      
      console.log("Parsed records:", records);
      setRows(records);
    } catch (err) {
      setParsingError("Failed to parse file. Please upload a valid .xlsx or .csv.");
      console.error("File parsing error:", err);
    }
  };

  const extractAndImport = async () => {
    if (!user?.id) {
      toast({ title: "Missing user", description: "Please re-login and try again.", variant: "destructive" });
      return;
    }
    if (!rows.length) {
      toast({ title: "No data", description: "Please upload a sheet first.", variant: "destructive" });
      return;
    }

    // Check for authentication token
    const token = sessionStorage.getItem('jwt_token') || localStorage.getItem('jwt_token_backup');
    if (!token) {
      toast({ title: "Authentication error", description: "Please re-login and try again.", variant: "destructive" });
      return;
    }

    console.log("Starting import with user ID:", user.id, "Token present:", !!token);

    setImporting(true);
    setProgress(0);
    setDoneCount(0);

    const total = rows.length;
    const created: Lead[] = [];
    const errors: string[] = [];

    console.log("Starting import of", total, "rows");

    // Test API connection first
    try {
      console.log("Testing API connection...");
      const testResponse = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5001/api'}/leads?userId=${encodeURIComponent(user.id)}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });
      console.log("API test response status:", testResponse.status);
      if (!testResponse.ok) {
        const errorText = await testResponse.text();
        console.error("API test error response:", errorText);
        throw new Error(`API test failed: ${testResponse.status} ${testResponse.statusText} - ${errorText}`);
      }
      
      // Test creating a simple lead first
      console.log("Testing lead creation with first row...");
      const firstRow = rows[0];
      const firstMapped = mapRowToLead(firstRow);
      console.log("First mapped lead:", firstMapped);
      
      // Skip test lead creation for now to focus on mapping issues
    } catch (e) {
      console.error("API connection test failed:", e);
      errors.push(`API connection failed: ${e instanceof Error ? e.message : 'Unknown error'}`);
      setImporting(false);
      return;
    }

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const mapped = mapRowToLead(row);

      if (!mapped.customerName || !mapped.contactNumber) {
        console.log("Skipping invalid row", i, ":", row, "mapped:", mapped);
        errors.push(`Row ${i + 1}: Missing required fields (customerName: ${mapped.customerName}, contactNumber: ${mapped.contactNumber})`);
        setDoneCount((c) => c + 1);
        setProgress(Math.round(((i + 1) / total) * 100));
        continue;
      }

      try {
        console.log("Creating lead for row", i, ":", mapped);
        
        const leadData = { 
          ...mapped, 
          createdById: user.id, 
          status: mapped.currentStatus,
          isApproved: true, // Admin imports are automatically approved
          // Map legacy fields for compatibility
          firstName: mapped.customerName?.split(' ')[0] || '',
          lastName: mapped.customerName?.split(' ').slice(1).join(' ') || '',
          email: mapped.emailId,
          phone: mapped.contactNumber,
          source: mapped.leadType,
          name: mapped.customerName
        };
        
        console.log("Sending lead data to API:", leadData);
        
        // Validate required fields before sending
        if (!leadData.createdById) {
          throw new Error("Missing createdById");
        }
        if (!leadData.customerName) {
          throw new Error("Missing customerName");
        }
        if (!leadData.contactNumber) {
          throw new Error("Missing contactNumber");
        }
        
        const result = await createLead(leadData);
        created.push(result);
        console.log("Successfully created lead:", result);
      } catch (e) {
        console.error("Failed to import row", i, ":", row, "error:", e);
        const errorMessage = e instanceof Error ? e.message : 'Unknown error';
        console.error("Full error details:", e);
        
        // Extract more detailed error information
        let detailedError = errorMessage;
        if (e instanceof Error && e.message.includes('Failed to create lead:')) {
          try {
            const errorParts = e.message.split(' - ');
            if (errorParts.length > 1) {
              const errorDetails = errorParts[1];
              detailedError = `Server Error: ${errorDetails}`;
            }
          } catch (parseError) {
            console.error("Error parsing error message:", parseError);
          }
        }
        
        errors.push(`Row ${i + 1}: ${detailedError}`);
      } finally {
        setDoneCount((c) => c + 1);
        setProgress(Math.round(((i + 1) / total) * 100));
      }
    }

    console.log("Import complete. Created:", created.length, "Errors:", errors.length);
    
    if (errors.length > 0) {
      console.log("Import errors:", errors);
    }

    // Show detailed results
    if (errors.length > 0) {
      toast({ 
        title: "Import completed with errors", 
        description: `${created.length} leads imported successfully. ${errors.length} rows had errors. Check console for details.`,
        variant: "destructive"
      });
    } else {
      toast({ 
        title: "Import successful", 
        description: `${created.length} leads imported successfully.` 
      });
    }
    
    onImported?.(created);
    
    // Don't close immediately, let user see the results
    setTimeout(() => {
      handleClose();
    }, 2000);
    
    setImporting(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[560px] bg-card">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center">
            <FileSpreadsheet className="h-6 w-6 mr-2 text-primary" />
            Extract from sheet
          </DialogTitle>
          <DialogDescription>
            Upload a .xlsx or .csv file. Map is automatic based on headers. Then click Extract to import leads.
          </DialogDescription>
        </DialogHeader>

        {parsingError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{parsingError}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-3">
          <div className="space-y-1">
            <Label>Spreadsheet file</Label>
            <div className="flex items-center gap-2">
              <Input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
              />
              <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                <Upload className="h-4 w-4 mr-2" /> Choose
              </Button>
            </div>
            {fileName && (
              <p className="text-sm text-muted-foreground">Selected: {fileName}</p>
            )}
          </div>

          {rows.length > 0 && (
            <div className="space-y-2">
              <div className="text-sm text-muted-foreground">
                Parsed rows: {rows.length}
              </div>
              <div className="text-xs text-muted-foreground bg-muted p-2 rounded max-h-32 overflow-y-auto">
                <div className="font-semibold mb-1">Preview (first 3 rows):</div>
                {rows.slice(0, 3).map((row, idx) => (
                  <div key={idx} className="mb-1">
                    Row {idx + 1}: {Object.keys(row).join(", ")}
                  </div>
                ))}
              </div>
            </div>
          )}

          {importing && (
            <div className="space-y-2">
              <Progress value={progress} />
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>
                  Importing {doneCount}/{rows.length} leads
                </span>
                {progress === 100 && (
                  <span className="flex items-center text-green-600">
                    <CheckCircle2 className="h-4 w-4 mr-1" /> Import Complete
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={handleClose} disabled={importing}>Cancel</Button>
          <Button onClick={extractAndImport} disabled={importing || rows.length === 0} className="gradient-primary text-white">
            Extract
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ExtractFromSheetModal;


