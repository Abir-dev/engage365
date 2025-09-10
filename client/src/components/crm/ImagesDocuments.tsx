import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Upload, 
  Search, 
  FileText, 
  Image, 
  Download, 
  Trash2, 
  Eye,
  Folder,
  File
} from "lucide-react";

interface Document {
  id: string;
  name: string;
  type: "image" | "document";
  category: string;
  size: string;
  uploadedAt: string;
  uploadedBy: string;
  url: string;
}

interface ImagesDocumentsProps {
  userRole: "admin" | "employee" | "team_lead";
  currentUser?: { id: string; name: string; email?: string };
}

const ImagesDocuments = ({ userRole, currentUser }: ImagesDocumentsProps) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadCategory, setUploadCategory] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  // Mock data - in real app, this would come from API
  const [documents, setDocuments] = useState<Document[]>([
    {
      id: "1",
      name: "company-logo.png",
      type: "image",
      category: "branding",
      size: "2.3 MB",
      uploadedAt: "2024-01-15",
      uploadedBy: "Admin User",
      url: "/assets/company-logo.png"
    },
    {
      id: "2",
      name: "product-catalog.pdf",
      type: "document",
      category: "marketing",
      size: "5.7 MB",
      uploadedAt: "2024-01-14",
      uploadedBy: "Admin User",
      url: "/assets/product-catalog.pdf"
    },
    {
      id: "3",
      name: "team-photo.jpg",
      type: "image",
      category: "team",
      size: "1.8 MB",
      uploadedAt: "2024-01-13",
      uploadedBy: "Admin User",
      url: "/assets/team-photo.jpg"
    },
    {
      id: "4",
      name: "terms-of-service.pdf",
      type: "document",
      category: "legal",
      size: "3.2 MB",
      uploadedAt: "2024-01-12",
      uploadedBy: "Admin User",
      url: "/assets/terms-of-service.pdf"
    }
  ]);

  const categories = [
    { value: "all", label: "All Categories" },
    { value: "branding", label: "Branding" },
    { value: "marketing", label: "Marketing" },
    { value: "team", label: "Team" },
    { value: "legal", label: "Legal" },
    { value: "products", label: "Products" },
    { value: "other", label: "Other" }
  ];

  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = doc.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "all" || doc.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleFileUpload = async () => {
    if (!uploadFile || !uploadCategory) {
      alert("Please select a file and category");
      return;
    }

    setIsUploading(true);
    try {
      // Simulate file upload
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const newDocument: Document = {
        id: Date.now().toString(),
        name: uploadFile.name,
        type: uploadFile.type.startsWith('image/') ? 'image' : 'document',
        category: uploadCategory,
        size: `${(uploadFile.size / 1024 / 1024).toFixed(1)} MB`,
        uploadedAt: new Date().toISOString().split('T')[0],
        uploadedBy: currentUser?.name || "Unknown User",
        url: URL.createObjectURL(uploadFile)
      };

      setDocuments(prev => [newDocument, ...prev]);
      setIsUploadDialogOpen(false);
      setUploadFile(null);
      setUploadCategory("");
      
      alert("File uploaded successfully!");
    } catch (error) {
      console.error("Error uploading file:", error);
      alert("Failed to upload file. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteDocument = (documentId: string) => {
    if (userRole !== "admin") {
      alert("Only admins can delete documents");
      return;
    }
    
    if (confirm("Are you sure you want to delete this document?")) {
      setDocuments(prev => prev.filter(doc => doc.id !== documentId));
    }
  };

  const handleDownload = (document: Document) => {
    // In a real app, this would trigger a download
    console.log("Downloading:", document.name);
    alert(`Downloading ${document.name}`);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  };

  const getFileIcon = (type: string) => {
    return type === "image" ? (
      <Image className="h-8 w-8 text-blue-500" />
    ) : (
      <FileText className="h-8 w-8 text-gray-500" />
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Images & Documents</h2>
          <p className="text-muted-foreground">
            Manage company assets and documents for email attachments
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Badge variant="outline" className="px-3 py-1">
            <Folder className="h-4 w-4 mr-2" />
            {filteredDocuments.length} Files
          </Badge>
          {userRole === "admin" && (
            <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
              <DialogTrigger asChild>
                <Button className="gradient-primary text-white">
                  <Upload className="h-4 w-4 mr-2" />
                  Upload File
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Upload New File</DialogTitle>
                  <DialogDescription>
                    Upload images or documents to the company library
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Select File</label>
                    <Input
                      type="file"
                      onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                      accept="image/*,.pdf,.doc,.docx,.txt"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Category</label>
                    <Select value={uploadCategory} onValueChange={setUploadCategory}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.slice(1).map((category) => (
                          <SelectItem key={category.value} value={category.value}>
                            {category.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsUploadDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleFileUpload} 
                    disabled={isUploading || !uploadFile || !uploadCategory}
                  >
                    {isUploading ? "Uploading..." : "Upload File"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search files..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {categories.map((category) => (
              <SelectItem key={category.value} value={category.value}>
                {category.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Files Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredDocuments.map((document) => (
          <Card key={document.id} className="crm-card hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  {getFileIcon(document.type)}
                  <div className="min-w-0 flex-1">
                    <CardTitle className="text-sm font-medium truncate">
                      {document.name}
                    </CardTitle>
                    <p className="text-xs text-muted-foreground">
                      {document.size}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDownload(document)}
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                  {userRole === "admin" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeleteDocument(document.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="capitalize">{document.category}</span>
                <span>{formatDate(document.uploadedAt)}</span>
              </div>
              <div className="text-xs text-muted-foreground">
                Uploaded by {document.uploadedBy}
              </div>
              <Badge variant="secondary" className="text-xs">
                {document.type === "image" ? "Image" : "Document"}
              </Badge>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredDocuments.length === 0 && (
        <div className="text-center py-12">
          <Folder className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">
            {searchTerm || selectedCategory !== "all" 
              ? "No files found matching your criteria" 
              : "No files uploaded yet"}
          </p>
          {userRole === "admin" && (
            <Button 
              className="mt-4" 
              onClick={() => setIsUploadDialogOpen(true)}
            >
              <Upload className="h-4 w-4 mr-2" />
              Upload First File
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

export default ImagesDocuments;





