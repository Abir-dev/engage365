import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { 
  Users, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  Shield, 
  UserCheck, 
  Settings,
  Mail,
  Calendar,
  MoreHorizontal,
  Eye
} from "lucide-react";
import { UserRole } from "./UserManagementForm";

export interface UserWithStats {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  createdAt?: string;
  updatedAt?: string;
  // Additional stats from relations
  leadsCreated?: number;
  notesCount?: number;
  callReviewsSubmitted?: number;
  callReviewsReviewed?: number;
  isActive?: boolean;
}

interface UserManagementTableProps {
  users: UserWithStats[];
  onEdit?: (user: UserWithStats) => void;
  onDelete?: (userId: string) => void;
  onView?: (user: UserWithStats) => void;
  onRoleChange?: (userId: string, newRole: UserRole) => void;
  isLoading?: boolean;
}

const UserManagementTable = ({
  users = [],
  onEdit,
  onDelete,
  onView,
  onRoleChange,
  isLoading = false
}: UserManagementTableProps) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"name" | "email" | "role" | "created">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  const getRoleBadgeVariant = (role: UserRole) => {
    switch (role) {
      case UserRole.ADMIN:
        return "destructive";
      case UserRole.SUB_ADMIN:
        return "secondary";
      case UserRole.TEAM_LEAD:
        return "default";
      case UserRole.EMPLOYEE:
        return "outline";
      default:
        return "outline";
    }
  };

  const getRoleDisplayName = (role: UserRole): string => {
    const roleNames = {
      [UserRole.ADMIN]: "Administrator",
      [UserRole.SUB_ADMIN]: "Sub Admin", 
      [UserRole.TEAM_LEAD]: "Team Lead",
      [UserRole.EMPLOYEE]: "Employee"
    };
    return roleNames[role];
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Filter and sort users
  const filteredAndSortedUsers = users
    .filter(user => {
      const matchesSearch = 
        user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesRole = roleFilter === "all" || user.role === roleFilter;
      
      return matchesSearch && matchesRole;
    })
    .sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case "name":
          comparison = a.username.localeCompare(b.username);
          break;
        case "email":
          comparison = a.email.localeCompare(b.email);
          break;
        case "role":
          comparison = a.role.localeCompare(b.role);
          break;
        case "created":
          comparison = new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
          break;
      }
      
      return sortOrder === "asc" ? comparison : -comparison;
    });

  const handleSort = (field: typeof sortBy) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  };

  const getUserStats = (user: UserWithStats) => {
    const stats = [];
    if (user.leadsCreated) stats.push(`${user.leadsCreated} leads`);
    if (user.notesCount) stats.push(`${user.notesCount} notes`);
    if (user.callReviewsSubmitted) stats.push(`${user.callReviewsSubmitted} reviews`);
    return stats.join(" • ") || "No activity";
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <span className="ml-2 text-muted-foreground">Loading users...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
          <CardTitle className="flex items-center">
            <Users className="h-5 w-5 mr-2" />
            User Management ({users.length} users)
          </CardTitle>
          
          {/* Search and Filter Controls */}
          <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2 w-full sm:w-auto">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 w-full sm:w-[200px]"
              />
            </div>
            
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-full sm:w-[140px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                {Object.values(UserRole).map(role => (
                  <SelectItem key={role} value={role}>
                    {getRoleDisplayName(role)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        {filteredAndSortedUsers.length === 0 ? (
          <div className="text-center py-12">
            <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground text-lg font-medium">No users found</p>
            <p className="text-muted-foreground text-sm">
              {searchTerm || roleFilter !== "all" 
                ? "Try adjusting your search or filter criteria"
                : "Start by creating your first user"
              }
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Table Header */}
            <div className="hidden md:grid md:grid-cols-12 gap-4 p-3 bg-muted/30 rounded-lg text-sm font-medium text-muted-foreground">
              <div className="col-span-3">
                <button 
                  onClick={() => handleSort("name")}
                  className="flex items-center hover:text-foreground transition-colors"
                >
                  User Details
                  {sortBy === "name" && (
                    <span className="ml-1">{sortOrder === "asc" ? "↑" : "↓"}</span>
                  )}
                </button>
              </div>
              <div className="col-span-2">
                <button 
                  onClick={() => handleSort("email")}
                  className="flex items-center hover:text-foreground transition-colors"
                >
                  Email
                  {sortBy === "email" && (
                    <span className="ml-1">{sortOrder === "asc" ? "↑" : "↓"}</span>
                  )}
                </button>
              </div>
              <div className="col-span-2">
                <button 
                  onClick={() => handleSort("role")}
                  className="flex items-center hover:text-foreground transition-colors"
                >
                  Role
                  {sortBy === "role" && (
                    <span className="ml-1">{sortOrder === "asc" ? "↑" : "↓"}</span>
                  )}
                </button>
              </div>
              <div className="col-span-2">Activity Stats</div>
              <div className="col-span-2">
                <button 
                  onClick={() => handleSort("created")}
                  className="flex items-center hover:text-foreground transition-colors"
                >
                  Created
                  {sortBy === "created" && (
                    <span className="ml-1">{sortOrder === "asc" ? "↑" : "↓"}</span>
                  )}
                </button>
              </div>
              <div className="col-span-1">Actions</div>
            </div>

            {/* User Rows */}
            {filteredAndSortedUsers.map((user) => (
              <div key={user.id} className="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 border rounded-lg hover:bg-muted/30 transition-colors">
                {/* User Details */}
                <div className="col-span-1 md:col-span-3">
                  <div className="flex items-center space-x-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <UserCheck className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <div className="font-medium">{user.username}</div>
                      <div className="text-sm text-muted-foreground">
                        ID: {user.id.slice(0, 8)}...
                      </div>
                    </div>
                  </div>
                </div>

                {/* Email */}
                <div className="col-span-1 md:col-span-2">
                  <div className="flex items-center">
                    <Mail className="h-4 w-4 text-muted-foreground mr-2" />
                    <span className="text-sm truncate">{user.email}</span>
                  </div>
                </div>

                {/* Role */}
                <div className="col-span-1 md:col-span-2">
                  <div className="flex items-center space-x-2">
                    <Badge variant={getRoleBadgeVariant(user.role)} className="flex items-center">
                      <Shield className="h-3 w-3 mr-1" />
                      {getRoleDisplayName(user.role)}
                    </Badge>
                  </div>
                </div>

                {/* Activity Stats */}
                <div className="col-span-1 md:col-span-2">
                  <div className="text-sm text-muted-foreground">
                    {getUserStats(user)}
                  </div>
                </div>

                {/* Created Date */}
                <div className="col-span-1 md:col-span-2">
                  <div className="flex items-center text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4 mr-2" />
                    {formatDate(user.createdAt)}
                  </div>
                </div>

                {/* Actions */}
                <div className="col-span-1 md:col-span-1">
                  <div className="flex items-center justify-end space-x-1">
                    {onView && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onView(user)}
                        className="h-8 w-8 p-0"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    )}
                    
                    {onEdit && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onEdit(user)}
                        className="h-8 w-8 p-0"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    )}

                    {onDelete && user.role !== UserRole.ADMIN && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete User</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete user "{user.username}"? 
                              This action cannot be undone and will also delete all associated 
                              notes, leads, and call reviews.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => onDelete(user.id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default UserManagementTable;
