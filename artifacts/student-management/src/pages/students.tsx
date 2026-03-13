import { useState } from "react";
import { 
  useGetStudents, 
  useCreateStudent, 
  useUpdateStudent, 
  useDeleteStudent 
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, Edit2, Trash2, Loader2, SlidersVertical } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import type { StudentWithAttendance } from "@workspace/api-client-react/src/generated/api.schemas";

export default function Students() {
  const [search, setSearch] = useState("");
  const [minAttendance, setMinAttendance] = useState<number | undefined>();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentWithAttendance | null>(null);

  // Debounce search in a real app, keeping simple here
  const { data: students, isLoading, refetch } = useGetStudents({ 
    search: search || undefined, 
    minAttendance 
  });

  const handleOpenAdd = () => {
    setEditingStudent(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (student: StudentWithAttendance) => {
    setEditingStudent(student);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Students</h1>
          <p className="text-muted-foreground">Manage your institution's students and view attendance.</p>
        </div>
        <Button onClick={handleOpenAdd} className="rounded-xl shadow-lg shadow-primary/25 hover:shadow-xl hover:-translate-y-0.5 transition-all">
          <Plus className="w-5 h-5 mr-2" />
          Add Student
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 bg-card p-4 rounded-2xl shadow-sm border border-border/50">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder="Search by name or roll number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-11 rounded-xl bg-background border-border focus:ring-primary/20"
          />
        </div>
        <div className="flex items-center gap-3 bg-background border border-border rounded-xl px-4 h-11">
          <SlidersVertical className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium whitespace-nowrap">Min %:</span>
          <Input
            type="number"
            placeholder="0"
            value={minAttendance || ""}
            onChange={(e) => setMinAttendance(e.target.value ? Number(e.target.value) : undefined)}
            className="w-20 h-8 border-none shadow-none focus-visible:ring-0 bg-transparent p-0 text-center font-bold"
          />
        </div>
      </div>

      <div className="bg-card rounded-2xl shadow-lg shadow-black/5 border border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="font-semibold text-foreground">Name</TableHead>
                <TableHead className="font-semibold text-foreground">Roll Number</TableHead>
                <TableHead className="font-semibold text-foreground">Course</TableHead>
                <TableHead className="font-semibold text-foreground text-center">Attendance</TableHead>
                <TableHead className="font-semibold text-foreground text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
                  </TableCell>
                </TableRow>
              ) : students?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                    No students found matching your filters.
                  </TableCell>
                </TableRow>
              ) : (
                students?.map((student) => (
                  <TableRow key={student.id} className="hover:bg-muted/50 transition-colors">
                    <TableCell className="font-medium">
                      <div className="flex flex-col">
                        <span>{student.name}</span>
                        <span className="text-xs text-muted-foreground font-normal">{student.email}</span>
                      </div>
                    </TableCell>
                    <TableCell>{student.rollNumber}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="rounded-lg bg-secondary/50">{student.course}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex flex-col items-center justify-center gap-1">
                        <span className={`font-bold ${student.attendancePercentage < 75 ? 'text-destructive' : 'text-emerald-600'}`}>
                          {student.attendancePercentage.toFixed(1)}%
                        </span>
                        {student.isDefaulter && (
                          <Badge variant="destructive" className="text-[10px] h-4 px-1 rounded shadow-sm">Defaulter</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(student)} className="hover:bg-primary/10 hover:text-primary">
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <DeleteButton id={student.id} onSuccess={refetch} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <StudentModal 
        isOpen={isModalOpen} 
        setIsOpen={setIsModalOpen} 
        student={editingStudent} 
        onSuccess={refetch} 
      />
    </div>
  );
}

function StudentModal({ isOpen, setIsOpen, student, onSuccess }: any) {
  const isEditing = !!student;
  const [formData, setFormData] = useState({
    name: "",
    rollNumber: "",
    email: "",
    course: "",
  });

  const { toast } = useToast();
  const { mutateAsync: createStudent, isPending: isCreating } = useCreateStudent();
  const { mutateAsync: updateStudent, isPending: isUpdating } = useUpdateStudent();

  // Update form when student changes
  if (isOpen && isEditing && formData.id !== student.id) {
    setFormData({ ...student });
  } else if (isOpen && !isEditing && formData.id) {
    setFormData({ name: "", rollNumber: "", email: "", course: "" } as any);
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isEditing) {
        await updateStudent({ id: student.id, data: formData });
        toast({ title: "Success", description: "Student updated successfully." });
      } else {
        await createStudent({ data: formData });
        toast({ title: "Success", description: "Student created successfully." });
      }
      setIsOpen(false);
      onSuccess();
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message || "Something went wrong." });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-[425px] rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{isEditing ? "Edit Student" : "Add New Student"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label>Full Name</Label>
            <Input required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="rounded-xl" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Roll Number</Label>
              <Input required value={formData.rollNumber} onChange={(e) => setFormData({...formData, rollNumber: e.target.value})} className="rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label>Course</Label>
              <Input required value={formData.course} onChange={(e) => setFormData({...formData, course: e.target.value})} className="rounded-xl" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Email Address</Label>
            <Input required type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="rounded-xl" />
          </div>
          <div className="pt-4 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setIsOpen(false)} className="rounded-xl">Cancel</Button>
            <Button type="submit" disabled={isCreating || isUpdating} className="rounded-xl bg-primary text-primary-foreground">
              {isCreating || isUpdating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              {isEditing ? "Save Changes" : "Create Student"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteButton({ id, onSuccess }: { id: number, onSuccess: () => void }) {
  const { mutateAsync, isPending } = useDeleteStudent();
  const { toast } = useToast();

  const handleDelete = async () => {
    if (confirm("Are you sure you want to delete this student?")) {
      try {
        await mutateAsync({ id });
        toast({ title: "Deleted", description: "Student removed." });
        onSuccess();
      } catch (e) {
        toast({ variant: "destructive", title: "Error", description: "Failed to delete." });
      }
    }
  };

  return (
    <Button variant="ghost" size="icon" disabled={isPending} onClick={handleDelete} className="hover:bg-destructive/10 hover:text-destructive">
      {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
    </Button>
  );
}
