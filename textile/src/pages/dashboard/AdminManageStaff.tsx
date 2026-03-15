import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/utils/apiclient";
import { Plus, Users, ToggleLeft, ToggleRight, RefreshCw, Loader2, Trash2, Edit } from "lucide-react";

interface StaffMember {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: "manager" | "accountant";
  isActive: boolean;
  firstLogin: boolean;
  createdAt: string;
}

const getRoleBadge = (role: string) => {
  return role === "manager" ? (
    <Badge variant="default" className="bg-blue-500 hover:bg-blue-500">Manager</Badge>
  ) : (
    <Badge variant="default" className="bg-purple-500 hover:bg-purple-500">Accountant</Badge>
  );
};

const AdminManageStaff = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteStaffName, setDeleteStaffName] = useState("");
  const [staffToDelete, setStaffToDelete] = useState<string>("");
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  
  // Form state
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<"manager" | "accountant">("manager");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isActive, setIsActive] = useState(true);

  const fetchStaff = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get("/api/auth/staff?isActive=true");
      if (response.data.success) {
        setStaff(response.data.data.staff);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to fetch staff list",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  const resetForm = () => {
    setFirstName("");
    setLastName("");
    setEmail("");
    setPhone("");
    setRole("manager");
    setPassword("");
    setConfirmPassword("");
    setIsActive(true);
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    
    try {
      if (password !== confirmPassword || password.length < 8) {
        toast({
          title: "Error",
          description: "Passwords do not match or too short",
          variant: "destructive",
        });
        return;
      }

      const response = await apiClient.post("/api/auth/staff", {
        firstName,
        lastName,
        email,
        phone,
        role,
        password,
      });

      if (response.data.success) {
        toast({
          title: "Success",
          description: `${role === "manager" ? "Manager" : "Accountant"} created successfully`,
        });
        setIsCreateOpen(false);
        resetForm();
        fetchStaff();
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to create staff",
        variant: "destructive",
      });
    } finally {
      setCreating(false);
    }
  };

  const handleEditStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditing(true);
    
    try {
      if (editingStaff && editingStaff._id) {
        const response = await apiClient.patch(`/api/auth/staff/${editingStaff._id}`, {
          firstName,
          lastName,
          phone,
          role,
          isActive,
        });

        if (response.data.success) {
          toast({
            title: "Success",
            description: "Staff member updated successfully",
          });
          setIsEditOpen(false);
          setEditingStaff(null);
          resetForm();
          fetchStaff();
        }
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to update staff",
        variant: "destructive",
      });
    } finally {
      setEditing(false);
    }
  };

  const handleToggleStatus = async (staffId: string, currentStatus: boolean) => {
    try {
      const response = await apiClient.patch(`/api/auth/staff/${staffId}/status`, {
        isActive: !currentStatus,
      });

      if (response.data.success) {
        toast({
          title: "Success",
          description: `Staff member ${!currentStatus ? "activated" : "deactivated"} successfully`,
        });
        fetchStaff();
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to update status",
        variant: "destructive",
      });
    }
  };



  const handleDeleteStaff = async () => {
    try {
      const response = await apiClient.delete(`/api/auth/staff/${staffToDelete}`);

      if (response.data.success) {
        toast({
          title: "Success",
          description: "Staff member soft-deleted successfully",
        });
        setDeleteDialogOpen(false);
        setStaffToDelete("");
        setDeleteStaffName("");
        fetchStaff();
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to delete staff",
        variant: "destructive",
      });
    }
  };

  const openEditDialog = (member: StaffMember) => {
    setEditingStaff(member);
    setFirstName(member.firstName);
    setLastName(member.lastName);
    setEmail(member.email);
    setPhone(member.phone || '');
    setRole(member.role as "manager" | "accountant");
    setIsActive(member.isActive);
    setIsEditOpen(true);
  };

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Manage Staff</h1>
            <p className="text-muted-foreground">Create, edit and manage Manager and Accountant accounts</p>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Staff
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Create New Staff</DialogTitle>
                <DialogDescription>
                  Create a new Manager or Accountant account
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateStaff} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter staff email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">Role</Label>
                  <Select value={role} onValueChange={(value: "manager" | "accountant") => setRole(value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="manager">Manager</SelectItem>
                      <SelectItem value="accountant">Accountant</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter password (min 8 chars)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm Password</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="Confirm password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={creating || password !== confirmPassword || password.length < 8}>
                    {creating ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      "Create Staff"
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Edit Dialog */}
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Staff Member</DialogTitle>
              <DialogDescription>
                Update staff information
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleEditStaff} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="editFirstName">First Name</Label>
                <Input
                  id="editFirstName"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="editLastName">Last Name</Label>
                <Input
                  id="editLastName"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="editPhone">Phone</Label>
                <Input
                  id="editPhone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="editRole">Role</Label>
                <Select value={role} onValueChange={(value: "manager" | "accountant") => setRole(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manager">Manager</SelectItem>
                    <SelectItem value="accountant">Accountant</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={isActive ? "active" : "inactive"} onValueChange={(value) => setIsActive(value === "active")}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => {
                  setIsEditOpen(false);
                  setEditingStaff(null);
                  resetForm();
                }}>
                  Cancel
                </Button>
                <Button type="submit" disabled={editing}>
                  {editing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Update Staff"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Active Staff List (isActive=true)
            </CardTitle>
            <CardDescription>
              View and manage all active Manager and Accountant accounts
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : staff.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No active staff members found. Click "Add Staff" to create one.
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>First Login</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {staff.map((member) => (
                      <TableRow key={member._id}>
                        <TableCell className="font-medium">
                          {member.firstName} {member.lastName}
                        </TableCell>
                        <TableCell>{member.email}</TableCell>
                        <TableCell>{member.phone || "-"}</TableCell>
                        <TableCell>{getRoleBadge(member.role)}</TableCell>
                        <TableCell>
                          <Badge variant="default">
                            Active
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {member.firstLogin ? (
                            <Badge variant="outline" className="text-orange-500">
                              Pending
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-green-500">
                              Completed
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditDialog(member)}
                              title="Edit Staff"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleToggleStatus(member._id, member.isActive)}
                              title="Toggle Status"
                            >
                              <ToggleRight className="h-4 w-4 text-yellow-500" />
                            </Button>

                            <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                              <DialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => {
                                    setStaffToDelete(member._id);
                                    setDeleteStaffName(`${member.firstName} ${member.lastName}`);
                                  }}
                                  title="Delete Staff"
                                >
                                  <Trash2 className="h-4 w-4 text-red-500" />
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Delete Staff Member</DialogTitle>
                                  <DialogDescription>
                                    Are you sure you want to soft-delete <strong>{deleteStaffName}</strong>? 
                                    This will set the staff member to inactive and hide them from the active list.
                                  </DialogDescription>
                                </DialogHeader>
                                <DialogFooter>
                                  <Button type="button" variant="outline" onClick={() => {
                                    setDeleteDialogOpen(false);
                                    setStaffToDelete("");
                                    setDeleteStaffName("");
                                  }}>
                                    Cancel
                                  </Button>
                                  <Button 
                                    variant="destructive" 
                                    onClick={handleDeleteStaff}
                                  >
                                    Soft Delete
                                  </Button>
                                </DialogFooter>
                              </DialogContent>
                            </Dialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminManageStaff;

