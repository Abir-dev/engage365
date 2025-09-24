import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { fetchUsers, fetchUserById, changeUserPassword, BasicUser, UserDetail } from "@/services/usersService";
import { toast } from "@/hooks/use-toast";
import LeadTable from "./LeadTable";
import EditEmployeeModal from "./EditEmployeeModal";
import { updateUser } from "@/services/usersService";
import EmployeeMappingModal from "@/components/crm/EmployeeMappingModal";
import UnassignLeadModal from "./UnassignLeadModal";

type EmployeesTabProps = {
  onUnassignLeads?: (leadIds: string[], unassigneeId: string, notes?: string) => Promise<void>;
  teamMembers?: any[];
};

const EmployeesTab = ({ onUnassignLeads, teamMembers = [] }: EmployeesTabProps) => {
  const [users, setUsers] = useState<BasicUser[]>([]);
  const [search, setSearch] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<UserDetail | null>(null);
  const [loadingUser, setLoadingUser] = useState(false);
  const [pageOwned, setPageOwned] = useState(1);
  const [pageAccessible, setPageAccessible] = useState(1);
  const [ownedPagination, setOwnedPagination] = useState<{currentPage:number; totalPages:number} | null>(null);
  const [accessiblePagination, setAccessiblePagination] = useState<{currentPage:number; totalPages:number} | null>(null);
  const [password, setPassword] = useState("");
  const [showUnassignModal, setShowUnassignModal] = useState(false);
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [openEdit, setOpenEdit] = useState(false);
  const [showMappingModal, setShowMappingModal] = useState(false);

  useEffect(() => {
    fetchUsers()
      .then(setUsers)
      .catch(() => toast({ title: "Failed to load users", variant: "destructive" }));
  }, []);

  useEffect(() => {
    if (!selectedUserId) return;
    setLoadingUser(true);
    fetchUserById(selectedUserId, { pageOwned, limitOwned: 25, pageAccessible, limitAccessible: 25 })
      .then((data) => {
        setSelectedUser(data);
        setOwnedPagination(data.ownedPagination || null);
        setAccessiblePagination(data.accessiblePagination || null);
      })
      .catch(() => toast({ title: "Failed to load user details", variant: "destructive" }))
      .finally(() => setLoadingUser(false));
  }, [selectedUserId, pageOwned, pageAccessible]);

  const filteredUsers = useMemo(() => {
    const term = search.toLowerCase();
    return users.filter(u =>
      u.username.toLowerCase().includes(term) ||
      u.email.toLowerCase().includes(term) ||
      u.role.toLowerCase().includes(term)
    );
  }, [users, search]);

  const handleChangePassword = async () => {
    if (!selectedUserId || !password) return;
    try {
      await changeUserPassword(selectedUserId, password);
      setPassword("");
      toast({ title: "Password updated" });
    } catch (e) {
      toast({ title: "Failed to update password", variant: "destructive" });
    }
  };

  const ownedLeads = (selectedUser?.ownedLeads || selectedUser?.Leads || []).map(l => ({ ...l })) as any[];
  const accessibleLeads = (selectedUser?.accessibleLeads || []).map(l => ({ ...l })) as any[];

  return (
    <div className="space-y-6">
      {!selectedUserId && (
        <>
          <div className="flex items-center justify-between gap-4">
            <Input placeholder="Search employees by name, email, role" value={search} onChange={e => setSearch(e.target.value)} />
            <Button variant="default" onClick={() => setShowMappingModal(true)}>Manage Employee Mappings</Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredUsers.map(user => (
              <Card key={user.id} className={`cursor-pointer`} onClick={() => setSelectedUserId(user.id)}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>{user.username}</span>
                    <Badge variant="secondary">{user.role}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-sm text-muted-foreground">{user.email}</div>
                  <div className="mt-2 text-xs">Accessible Leads: {user.accessibleLeadCount ?? 0}</div>
                  <div className="mt-1 text-xs">Owned Leads: {user.ownedLeadCount ?? 0}</div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      <Separator />

      {selectedUserId && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>User details</span>
              <div className="flex items-center gap-2">
                <Button variant="default" onClick={() => setOpenEdit(true)}>Edit Employee</Button>
                <Button variant="outline" onClick={() => setSelectedUserId(null)}>Back to employees</Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loadingUser && <div>Loading user...</div>}
            {!loadingUser && selectedUser && (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-lg font-semibold">{selectedUser.username} <Badge variant="secondary">{selectedUser.role}</Badge></div>
                    <div className="text-sm text-muted-foreground">{selectedUser.email}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input type="password" placeholder="Set new password" value={password} onChange={e => setPassword(e.target.value)} className="w-60" />
                    <Button disabled={!password} onClick={handleChangePassword}>Update Password</Button>
                  </div>
                </div>

                <Tabs defaultValue="owned">
                  <TabsList>
                    <TabsTrigger value="owned">Owned Leads ({ownedLeads.length})</TabsTrigger>
                    <TabsTrigger value="accessible">Accessible Leads ({accessibleLeads.length})</TabsTrigger>
                    <TabsTrigger value="reviews">Call Reviews</TabsTrigger>
                  </TabsList>

                  <TabsContent value="owned">
                    <LeadTable
                      leads={ownedLeads as any}
                      showBulkActions={true}
                      userRole="admin"
                      selectedLeads={selectedLeadIds}
                      onSelectMultiple={setSelectedLeadIds}
                    />
                    <div className="mt-3 flex gap-2">
                      <Button variant="destructive" disabled={selectedLeadIds.length === 0} onClick={() => setShowUnassignModal(true)}>
                        Unassign selected
                      </Button>
                      <div className="ml-auto flex items-center gap-2 text-sm">
                        <Button variant="outline" disabled={!ownedPagination || ownedPagination.currentPage <= 1} onClick={() => setPageOwned(p => Math.max(1, p - 1))}>Prev</Button>
                        <span>{ownedPagination?.currentPage || 1} / {ownedPagination?.totalPages || 1}</span>
                        <Button variant="outline" disabled={!ownedPagination || (ownedPagination.currentPage >= (ownedPagination.totalPages || 1))} onClick={() => setPageOwned(p => p + 1)}>Next</Button>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="accessible">
                    <LeadTable leads={accessibleLeads as any} userRole="admin" showBulkActions={false} />
                    <div className="mt-3 ml-auto flex items-center gap-2 text-sm">
                      <Button variant="outline" disabled={!accessiblePagination || accessiblePagination.currentPage <= 1} onClick={() => setPageAccessible(p => Math.max(1, p - 1))}>Prev</Button>
                      <span>{accessiblePagination?.currentPage || 1} / {accessiblePagination?.totalPages || 1}</span>
                      <Button variant="outline" disabled={!accessiblePagination || (accessiblePagination.currentPage >= (accessiblePagination.totalPages || 1))} onClick={() => setPageAccessible(p => p + 1)}>Next</Button>
                    </div>
                  </TabsContent>

                  <TabsContent value="reviews">
                    <div className="text-sm text-muted-foreground">Reviews submitted: {selectedUser.SubmittedBy?.length || 0}, reviewed: {selectedUser.ReviewedBy?.length || 0}</div>
                  </TabsContent>
                </Tabs>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <UnassignLeadModal
        leads={(ownedLeads as any[]).filter(l => selectedLeadIds.includes(l.id)).map(l => ({
          id: l.id,
          name: `${l.firstName || ''} ${l.lastName || ''}`.trim() || l.customerName || 'Lead',
          company: l.company || '',
          value: 0,
          accessibleBy: []
        })) as any}
        teamMembers={teamMembers as any}
        isOpen={showUnassignModal}
        onClose={() => setShowUnassignModal(false)}
        onUnassignLeads={async (leadIds: string[], unassigneeId: string, notes?: string) => {
          if (!onUnassignLeads) return;
          await onUnassignLeads(leadIds, unassigneeId, notes);
          setSelectedLeadIds([]);
          setShowUnassignModal(false);
          toast({ title: "Leads unassigned" });
        }}
      />

      <EditEmployeeModal
        open={openEdit}
        onOpenChange={setOpenEdit}
        employee={selectedUser ? { id: selectedUser.id, username: selectedUser.username, email: selectedUser.email, role: selectedUser.role } : null}
        onSave={async (payload) => {
          if (!selectedUser) return;
          await updateUser(selectedUser.id, payload);
          // refresh details
          const refreshed = await fetchUserById(selectedUser.id, { pageOwned, limitOwned: 25, pageAccessible, limitAccessible: 25 });
          setSelectedUser(refreshed);
        }}
      />

      <EmployeeMappingModal
        isOpen={showMappingModal}
        onClose={() => setShowMappingModal(false)}
      />
    </div>
  );
};

export default EmployeesTab;


