import { useEffect, useMemo, useState, useRef, useLayoutEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/hooks/use-toast";
import { fetchEmployeeMappingSets, createEmployeeMappingSet, renameEmployeeMappingSet, deleteEmployeeMappingSet, addEmployeeMappings, removeEmployeeMappings, fetchTeamMembers, EmployeeMappingSet } from "@/services/leadsService";
import { Plus } from "lucide-react";

type Props = {
  isOpen: boolean;
  onClose: () => void;
};

const EmployeeMappingModal = ({ isOpen, onClose }: Props) => {
  const [loading, setLoading] = useState(false);
  const [sets, setSets] = useState<EmployeeMappingSet[]>([]);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [newSetName, setNewSetName] = useState("");
  const [adminId, setAdminId] = useState<string>("");
  const [showAddUnderAdmin, setShowAddUnderAdmin] = useState<string | null>(null); // setId or null
  const [addRole, setAddRole] = useState<'TEAM_LEAD' | 'EMPLOYEE'>('TEAM_LEAD');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [selectedEmployeesForTL, setSelectedEmployeesForTL] = useState<string[]>([]);
  const [openAddForTL, setOpenAddForTL] = useState<{ setId: string; tlId: string } | null>(null);
  const [panelAnimate, setPanelAnimate] = useState(false);
  const [isEditingSetId, setIsEditingSetId] = useState<string | null>(null);
  type Staged = { tls: string[]; pairs: Array<{ tlId: string; empId: string }>; directEmpIds: string[]; removePairs: Array<{ tlId: string; empId: string }>; removeTLIds: string[] };
  const emptyStaged: Staged = { tls: [], pairs: [], directEmpIds: [], removePairs: [], removeTLIds: [] };
  const [stagedMappingsBySet, setStagedMappingsBySet] = useState<Record<string, Staged>>({});
  const containerRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [linksBySet, setLinksBySet] = useState<Record<string, Array<{ d: string; key: string }>>>({});

  useEffect(() => {
    if (!isOpen) return;
    (async () => {
      try {
        setLoading(true);
        const [s, members] = await Promise.all([
          fetchEmployeeMappingSets(),
          fetchTeamMembers(),
        ]);
        setSets(s);
        setTeamMembers(members);
      } catch (e) {
        toast({ title: "Failed to load mappings", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    })();
  }, [isOpen]);

  const admins = useMemo(() => (teamMembers || []).filter((u) => (u.role || '').toUpperCase() === 'ADMIN'), [teamMembers]);
  const teamLeads = useMemo(() => (teamMembers || []).filter((u) => (u.role || '').toUpperCase().includes('TEAM')), [teamMembers]);
  const employees = useMemo(() => (teamMembers || []).filter((u) => (u.role || '').toUpperCase() === 'EMPLOYEE'), [teamMembers]);

  useEffect(() => {
    if (showAddUnderAdmin) {
      // trigger slide-in transition for add panel
      const t = setTimeout(() => setPanelAnimate(true), 10);
      return () => {
        clearTimeout(t);
        setPanelAnimate(false);
      };
    }
  }, [showAddUnderAdmin]);

  // Recompute curved connectors whenever layout or staged data changes
  useLayoutEffect(() => {
    const newLinks: Record<string, Array<{ d: string; key: string }>> = {};
    sets.forEach(s => {
      const container = containerRefs.current[s.id];
      if (!container) return;
      const adminEl = container.querySelector('[data-node-id="admin"]') as HTMLElement | null;
      if (!adminEl) return;
      const adminRect = adminEl.getBoundingClientRect();
      const contRect = container.getBoundingClientRect();
      const ax = adminRect.left + adminRect.width / 2 - contRect.left;
      const ay = adminRect.top + adminRect.height - contRect.top + 8;

      const links: Array<{ d: string; key: string }> = [];

      // helper for bezier path
      const curve = (x1: number, y1: number, x2: number, y2: number) => {
        const dx = Math.abs(x2 - x1);
        const cx1 = x1;
        const cy1 = y1 + Math.max(24, dx * 0.2);
        const cx2 = x2;
        const cy2 = y2 - Math.max(24, dx * 0.2);
        return `M ${x1},${y1} C ${cx1},${cy1} ${cx2},${cy2} ${x2},${y2}`;
      };

       // admin -> TL connections
       container.querySelectorAll('[data-node-id^="tl-"]').forEach((el) => {
         const tlEl = el as HTMLElement;
         const r = tlEl.getBoundingClientRect();
         const tx = r.left + r.width / 2 - contRect.left;
         const ty = r.top - contRect.top - 8;
         links.push({ d: curve(ax, ay, tx, ty), key: `admin-tl-${tx}-${ty}` });
       });

       // TL -> Employee connections (only for employees under that specific TL)
       container.querySelectorAll('[data-node-id^="tl-"]').forEach((tlEl) => {
         const tlRect = tlEl.getBoundingClientRect();
         const tlx = tlRect.left + tlRect.width / 2 - contRect.left;
         const tly = tlRect.bottom - contRect.top + 8;
         
         // Find employees directly under this TL
         const tlId = tlEl.getAttribute('data-node-id')?.replace('tl-', '');
         if (tlId) {
           const tlContainer = tlEl.closest('.relative.group');
           if (tlContainer) {
             tlContainer.querySelectorAll('[data-node-id^="emp-"]').forEach((empEl) => {
               const empRect = empEl.getBoundingClientRect();
               const ex = empRect.left + empRect.width / 2 - contRect.left;
               const ey = empRect.top - contRect.top - 8;
               links.push({ d: curve(tlx, tly, ex, ey), key: `tl-emp-${tlId}-${ex}-${ey}` });
             });
           }
         }
       });

       // Admin -> Direct Employee connections (only for direct admin employees)
       const directEmpContainer = container.querySelector('[data-node-id="tl-admin"]');
       if (directEmpContainer) {
         const adminDirectRect = directEmpContainer.getBoundingClientRect();
         const adx = adminDirectRect.left + adminDirectRect.width / 2 - contRect.left;
         const ady = adminDirectRect.bottom - contRect.top + 8;
         
         directEmpContainer.querySelectorAll('[data-node-id^="emp-"]').forEach((empEl) => {
           const empRect = empEl.getBoundingClientRect();
           const ex = empRect.left + empRect.width / 2 - contRect.left;
           const ey = empRect.top - contRect.top - 8;
           links.push({ d: curve(adx, ady, ex, ey), key: `admin-direct-emp-${ex}-${ey}` });
         });
       }

      newLinks[s.id] = links;
    });
    setLinksBySet(newLinks);
  }, [sets, stagedMappingsBySet, isEditingSetId]);

  const createSet = async () => {
    if (!adminId || !newSetName) {
      toast({ title: "Admin and name required", variant: "destructive" });
      return;
    }
    try {
      const created = await createEmployeeMappingSet(adminId, newSetName);
      setSets([created, ...sets]);
      setIsEditingSetId(created.id);
      setStagedMappingsBySet(prev => ({ ...prev, [created.id]: { ...emptyStaged } }));
      setNewSetName("");
      toast({ title: "Mapping set created" });
    } catch {
      toast({ title: "Failed to create set", variant: "destructive" });
    }
  };

  const handleAdd = async (setId: string, tlId: string, empIds: string[]) => {
    if (isEditingSetId === setId) {
      setStagedMappingsBySet(prev => {
        const current: Staged = prev[setId] || { ...emptyStaged };
        const newPairs = [...current.pairs, ...empIds.map(id => ({ tlId, empId: id }))];
        return { ...prev, [setId]: { ...current, pairs: newPairs } };
      });
      toast({ title: "Employees staged" });
      return;
    }
    try {
      await addEmployeeMappings(setId, tlId, empIds);
      const refreshed = await fetchEmployeeMappingSets();
      setSets(refreshed);
      toast({ title: "Mappings updated" });
    } catch {
      toast({ title: "Failed to update mappings", variant: "destructive" });
    }
  };

  const handleRemove = async (setId: string, tlId: string, empId: string) => {
    if (isEditingSetId === setId) {
      setStagedMappingsBySet(prev => {
        const current: Staged = prev[setId] || { ...emptyStaged };
        return { ...prev, [setId]: { ...current, removePairs: [...current.removePairs, { tlId, empId }] } };
      });
      toast({ title: "Removal staged" });
      return;
    }
    try {
      await removeEmployeeMappings(setId, tlId, [empId]);
      const refreshed = await fetchEmployeeMappingSets();
      setSets(refreshed);
      toast({ title: "Mapping removed" });
    } catch {
      toast({ title: "Failed to remove mapping", variant: "destructive" });
    }
  };

  const submitAddUnderAdmin = async (setId: string) => {
    try {
      if (!selectedUsers.length) {
        toast({ title: addRole === 'EMPLOYEE' ? "Select at least one employee" : "Select at least one team lead", variant: "destructive" });
        return;
      }
      // Stage changes while editing, otherwise apply directly
      if (isEditingSetId === setId || true) {
        setIsEditingSetId(setId);
        setStagedMappingsBySet(prev => {
          const current: Staged = prev[setId] || { ...emptyStaged };
          if (addRole === 'EMPLOYEE') {
            return { ...prev, [setId]: { ...current, directEmpIds: Array.from(new Set([...current.directEmpIds, ...selectedUsers])) } };
          }
          return { ...prev, [setId]: { ...current, tls: Array.from(new Set([...current.tls, ...selectedUsers])) } };
        });
      } else {
        if (addRole === 'EMPLOYEE') {
          await addEmployeeMappings(setId, (sets.find(s => s.id === setId)?.adminId || adminId), selectedUsers);
        } else {
          // TLs without employees are visual-only until employees are added
        }
      }
      setSelectedUsers([]);
      setSelectedEmployeesForTL([]);
      setShowAddUnderAdmin(null);
      toast({ title: "Node(s) added" });
    } catch {
      toast({ title: "Failed to add nodes", variant: "destructive" });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Employee Role Mappings</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <label className="text-sm">Admin</label>
              <select className="w-full border rounded px-2 py-2" value={adminId} onChange={(e) => setAdminId(e.target.value)}>
                <option value="">Select admin...</option>
                {admins.map((a: any) => (
                  <option key={a.id} value={a.id}>{a.username || a.name} ({a.email})</option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="text-sm">Set name</label>
              <Input placeholder="e.g. Default Mapping" value={newSetName} onChange={(e) => setNewSetName(e.target.value)} />
            </div>
            <Button onClick={createSet}>Create Set</Button>
          </div>

          <Separator />

          <div className="grid grid-cols-1 gap-4">
            {sets.length === 0 && (
              <div className="text-sm text-muted-foreground">No mapping sets yet. Create one to begin.</div>
            )}

            {sets.map((s) => {
              const tlToEmployees: Record<string, string[]> = {};
              (s.mappings || []).forEach((m) => {
                if (!tlToEmployees[m.teamLeadId]) tlToEmployees[m.teamLeadId] = [];
                tlToEmployees[m.teamLeadId].push(m.employeeId);
              });
              const staged = stagedMappingsBySet[s.id];
              if (isEditingSetId === s.id && staged) {
                // incorporate staged TLs
                staged.tls.forEach(tl => { if (!tlToEmployees[tl]) tlToEmployees[tl] = []; });
                // incorporate staged pairs
                staged.pairs.forEach(p => { if (!tlToEmployees[p.tlId]) tlToEmployees[p.tlId] = []; if (!tlToEmployees[p.tlId].includes(p.empId)) tlToEmployees[p.tlId].push(p.empId); });
                // apply staged removals
                staged.removePairs.forEach(p => {
                  if (tlToEmployees[p.tlId]) tlToEmployees[p.tlId] = tlToEmployees[p.tlId].filter(id => id !== p.empId);
                });
                // apply TL removals
                if (staged.removeTLIds?.length) {
                  staged.removeTLIds.forEach(id => { if (tlToEmployees[id]) delete tlToEmployees[id]; });
                }
              }

              // Build admin direct employees
              const adminDirectEmpIds: string[] = [];
              if (isEditingSetId === s.id && staged && staged.directEmpIds.length) {
                adminDirectEmpIds.push(...staged.directEmpIds);
              } else if (tlToEmployees[s.adminId]?.length) {
                adminDirectEmpIds.push(...tlToEmployees[s.adminId]);
              }
              if (tlToEmployees[s.adminId]) delete tlToEmployees[s.adminId];

              return (
                <Card key={s.id}>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{s.name}</span>
                        {s.admin && (<Badge variant="outline">Admin: {s.admin.username}</Badge>)}
                      </div>
                      <div className="flex items-center gap-2">
                        {isEditingSetId === s.id ? (
                          <>
                            <Button variant="outline" onClick={() => { setIsEditingSetId(null); setStagedMappingsBySet(prev => ({ ...prev, [s.id]: undefined as any })); }}>Cancel</Button>
                            <Button variant="secondary" onClick={async () => {
                              const stagedLocal = stagedMappingsBySet[s.id];
                              const adminNode = s.adminId;
                              try {
                                if (stagedLocal) {
                                  if (stagedLocal.directEmpIds.length) {
                                    await addEmployeeMappings(s.id, adminNode, stagedLocal.directEmpIds);
                                  }
                                  const tlToEmpsLocal: Record<string, string[]> = {};
                                  stagedLocal.pairs.forEach(p => { if (!tlToEmpsLocal[p.tlId]) tlToEmpsLocal[p.tlId] = []; tlToEmpsLocal[p.tlId].push(p.empId); });
                                  await Promise.all(Object.entries(tlToEmpsLocal).map(([tlId, empIds]) => addEmployeeMappings(s.id, tlId, empIds)));
                                  if (stagedLocal.removePairs.length) {
                                    const groups: Record<string, string[]> = {};
                                    stagedLocal.removePairs.forEach(p => { if (!groups[p.tlId]) groups[p.tlId] = []; groups[p.tlId].push(p.empId); });
                                    await Promise.all(Object.entries(groups).map(([tlId, empIds]) => removeEmployeeMappings(s.id, tlId, empIds)));
                                  }
                                }
                                const refreshed = await fetchEmployeeMappingSets();
                                setSets(refreshed);
                                setIsEditingSetId(null);
                                toast({ title: 'Mappings saved' });
                              } catch {
                                toast({ title: 'Failed to save mappings', variant: 'destructive' });
                              }
                            }}>Save</Button>
                          </>
                        ) : (
                          <>
                            <Button variant="secondary" onClick={() => { setIsEditingSetId(s.id); setStagedMappingsBySet(prev => prev[s.id] ? prev : { ...prev, [s.id]: { tls: Object.keys(tlToEmployees), pairs: Object.entries(tlToEmployees).flatMap(([tl, emps]) => emps.map(emp => ({ tlId: tl as string, empId: emp as string }))), directEmpIds: [], removePairs: [], removeTLIds: [] } }); }}>Edit</Button>
                            <Button variant="secondary" onClick={async () => {
                              const name = prompt('Rename mapping set', s.name) || '';
                              if (!name) return;
                              const updated = await renameEmployeeMappingSet(s.id, name);
                              setSets(sets.map(x => x.id === s.id ? updated : x));
                            }}>Rename</Button>
                            <Button variant="destructive" onClick={async () => {
                              if (!confirm('Delete this mapping set?')) return;
                              await deleteEmployeeMappingSet(s.id);
                              setSets(sets.filter(x => x.id !== s.id));
                            }}>Delete</Button>
                          </>
                        )}
                      </div>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {/* Node graph (n8n-style) */}
                    <div className="relative p-6 rounded-lg bg-muted/30 overflow-auto" ref={(el) => { containerRefs.current[s.id] = el; }}>
                      {/* Center Admin Node */}
                      <div className="flex items-center justify-center">
                        <div className="relative group" data-node-id="admin">
                          <div className="rounded-xl px-4 py-2 bg-card shadow-glow border transition-all duration-300 group-hover:shadow-lg group-hover:scale-105">
                            <div className="text-[13px] font-semibold">Admin: {s.admin?.username || 'Admin'}</div>
                            <div className="text-[11px] text-muted-foreground">{s.admin?.email}</div>
                          </div>
                          {isEditingSetId === s.id && (
                            <div className="flex justify-center mt-3">
                              <Button size="sm" variant="secondary" className="border-dashed transition-all duration-300 hover:bg-primary/10 hover:border-primary/50" onClick={() => setShowAddUnderAdmin(s.id)}>
                                <Plus className="h-4 w-4 mr-1" /> Add Node
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Branches from Admin */}
                      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Team Lead Columns */}
                        {Object.entries(tlToEmployees).map(([tlId, empIds]) => {
                          const tl = (teamMembers || []).find(t => t.id === tlId);
                          if (isEditingSetId === s.id && staged?.removeTLIds?.includes(tlId)) return null;
                          return (
                            <div key={tlId} className="relative group" data-node-id={`tl-${tlId}`}>
                              {/* dotted connection with glow */}
                              <div className="absolute left-[-16px] top-3 w-4 h-0.5 border-t border-dashed border-foreground/40 group-hover:border-primary/60 group-hover:shadow-sm transition-all duration-300" />
                              <div className="rounded-xl px-4 py-2 bg-card shadow border transition-all duration-300 group-hover:shadow-lg group-hover:scale-105">
                                <div className="text-sm font-medium">{tl?.username || tl?.name || 'Team Lead'}</div>
                                <div className="text-xs text-muted-foreground">{tl?.email}</div>
                                {isEditingSetId === s.id && (
                                  <div className="mt-2 flex gap-2">
                                    <Button size="sm" variant="secondary" className="border-dashed transition-all duration-300 hover:bg-primary/10 hover:border-primary/50" onClick={() => setOpenAddForTL({ setId: s.id, tlId })}>
                                      <Plus className="h-4 w-4 mr-1" /> Add Employee
                                    </Button>
                                    <Button size="sm" variant="destructive" className="h-7 px-2 text-xs" onClick={() => setStagedMappingsBySet(prev => { const cur: Staged = prev[s.id] || { ...emptyStaged }; return { ...prev, [s.id]: { ...cur, removeTLIds: Array.from(new Set([...(cur.removeTLIds || []), tlId])) } }; })}>Remove TL</Button>
                                  </div>
                                )}
                              </div>

                              {/* Employees under TL */}
                              <div className="mt-4 ml-6 space-y-2">
                                {empIds.map(empId => {
                                  const emp = (teamMembers || []).find(e => e.id === empId);
                                  return (
                                    <div key={empId} className="relative group" data-node-id={`emp-${empId}`}>
                                      <div className="absolute left-[-16px] top-3 w-4 h-0.5 border-t border-dashed border-foreground/30 group-hover:border-primary/50 group-hover:shadow-sm transition-all duration-300" />
                                      <div className="rounded-lg px-3 py-2 bg-background border transition-all duration-300 group-hover:shadow-md group-hover:scale-102">
                                        <div className="text-sm">{emp?.username || emp?.name || 'Employee'}</div>
                                        <div className="text-xs text-muted-foreground">{emp?.email}</div>
                                        {isEditingSetId === s.id && (
                                          <div className="mt-1">
                                            <Button size="sm" variant="ghost" className="h-6 px-2 transition-all duration-300 hover:bg-destructive/10 hover:text-destructive" onClick={() => handleRemove(s.id, tlId, empId)}>Remove</Button>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}

                        {/* Direct admin -> employee chips */}
                        {adminDirectEmpIds.length > 0 && (
                          <div className="md:col-span-3">
                            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                              {/* put direct employees as a column like TLs */}
                               <div className="relative group" data-node-id="tl-admin">
                                <div className="rounded-xl px-4 py-2 bg-card shadow border">
                                  <div className="text-sm font-medium">Direct Employees</div>
                                  <div className="text-xs text-muted-foreground">linked to admin</div>
                                </div>
                                <div className="mt-3 ml-6 grid grid-cols-2 md:grid-cols-2 gap-2">
                              {adminDirectEmpIds.map(empId => {
                                const emp = (teamMembers || []).find(e => e.id === empId);
                                return (
                                      <div key={`admin-emp-${empId}`} className="relative group" data-node-id={`emp-${empId}`}>
                                        <div className="absolute left-[-16px] top-3 w-4 h-0.5 border-t border-dashed border-foreground/30 group-hover:border-primary/50 group-hover:shadow-sm transition-all duration-300" />
                                        <div className="rounded-md px-2 py-1.5 bg-background border transition-all duration-300 group-hover:shadow-md group-hover:scale-102">
                                          <div className="text-[12px]">{emp?.username || emp?.name || 'Employee'}</div>
                                          <div className="text-[10px] text-muted-foreground">{emp?.email}</div>
                                          {isEditingSetId === s.id && (
                                            <div className="mt-1">
                                              <Button size="sm" variant="ghost" className="h-6 px-2 text-xs transition-all duration-300 hover:bg-destructive/10 hover:text-destructive" onClick={() => setStagedMappingsBySet(prev => { const cur: Staged = prev[s.id] || { ...emptyStaged }; return { ...prev, [s.id]: { ...cur, directEmpIds: cur.directEmpIds.filter(id => id !== empId) } }; })}>Remove</Button>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                );
                              })}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Curved connectors SVG overlay */}
                      <svg className="pointer-events-none absolute inset-0" fill="none" stroke="currentColor" strokeWidth="1.5">
                        {(linksBySet[s.id] || []).map(link => (
                          <path key={link.key} d={link.d} className="stroke-muted-foreground/60 [stroke-dasharray:4_4]" />
                        ))}
                      </svg>
                    </div>

                    {/* Add Node Drawer-like inline under Admin */}
                    {showAddUnderAdmin === s.id && isEditingSetId === s.id && (
                      <div className={`mt-4 p-4 border rounded bg-card transition-all duration-300 ${panelAnimate ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'}`}>
                        <div className="flex flex-col md:flex-row gap-3 items-start md:items-end">
                          <div className="flex-1">
                            <label className="text-xs font-medium">Role</label>
                            <select className="w-full border rounded px-2 py-2 transition-all duration-300 focus:ring-2 focus:ring-primary/20" value={addRole} onChange={(e) => setAddRole(e.target.value as any)}>
                              <option value="TEAM_LEAD">Team Lead</option>
                              <option value="EMPLOYEE">Employee</option>
                            </select>
                          </div>
                          <div className="flex-1">
                            <label className="text-xs font-medium">Select User(s)</label>
                            <select multiple className="w-full border rounded px-2 py-2 h-28 transition-all duration-300 focus:ring-2 focus:ring-primary/20" value={selectedUsers} onChange={e => setSelectedUsers(Array.from(e.target.selectedOptions).map(o => o.value))}>
                              {(addRole === 'TEAM_LEAD' ? teamLeads : employees).map((u: any) => (
                                <option key={u.id} value={u.id}>{u.username || u.name} ({u.email})</option>
                              ))}
                            </select>
                          </div>
                          <div className="flex gap-2">
                            <Button variant="secondary" className="transition-all duration-300 hover:scale-105" onClick={() => submitAddUnderAdmin(s.id)}>Add</Button>
                            <Button variant="outline" className="transition-all duration-300 hover:scale-105" onClick={() => { setShowAddUnderAdmin(null); setSelectedUsers([]); setSelectedEmployeesForTL([]); }}>Cancel</Button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Add employees to TL inline */}
                    {openAddForTL && openAddForTL.setId === s.id && (
                      <div className="mt-4 p-4 border rounded bg-card animate-in slide-in-from-top-2 duration-300">
                        <div className="flex items-end gap-3">
                          <div className="flex-1">
                            <label className="text-xs font-medium">Employees</label>
                            <select multiple className="w-full border rounded px-2 py-2 h-28 transition-all duration-300 focus:ring-2 focus:ring-primary/20" value={selectedEmployeesForTL} onChange={e => setSelectedEmployeesForTL(Array.from(e.target.selectedOptions).map(o => o.value))}>
                              {employees.map((u: any) => (
                                <option key={u.id} value={u.id}>{u.username || u.name} ({u.email})</option>
                              ))}
                            </select>
                          </div>
                          <div className="flex gap-2">
                            <Button variant="secondary" className="transition-all duration-300 hover:scale-105" onClick={async () => { if (!openAddForTL) return; await handleAdd(openAddForTL.setId, openAddForTL.tlId, selectedEmployeesForTL); setOpenAddForTL(null); setSelectedEmployeesForTL([]); }}>Add</Button>
                            <Button variant="outline" className="transition-all duration-300 hover:scale-105" onClick={() => { setOpenAddForTL(null); setSelectedEmployeesForTL([]); }}>Cancel</Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EmployeeMappingModal;


