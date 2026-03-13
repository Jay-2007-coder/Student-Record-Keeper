import { useState, useEffect, useMemo } from "react";
import { useGetStudents, useGetAttendance, useMarkAttendance } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Calendar, Save, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

export default function Attendance() {
  const today = new Date().toISOString().split('T')[0];
  const [date, setDate] = useState(today);
  const { toast } = useToast();

  const { data: students, isLoading: isStudentsLoading } = useGetStudents();
  const { data: attendanceRecords, isLoading: isRecordsLoading, refetch } = useGetAttendance({ date });
  const { mutateAsync: markAttendance, isPending: isSaving } = useMarkAttendance();

  const [localState, setLocalState] = useState<Record<number, "present" | "absent">>({});

  // Sync server state to local state
  useEffect(() => {
    if (students) {
      const newState: Record<number, "present" | "absent"> = {};
      students.forEach(s => {
        const record = attendanceRecords?.find(r => r.studentId === s.id);
        newState[s.id] = record ? record.status : "present";
      });
      setLocalState(newState);
    }
  }, [students, attendanceRecords, date]);

  const toggleStatus = (id: number) => {
    setLocalState(prev => ({
      ...prev,
      [id]: prev[id] === "present" ? "absent" : "present"
    }));
  };

  const handleSave = async () => {
    const records = Object.entries(localState).map(([id, status]) => ({
      studentId: parseInt(id),
      status
    }));

    try {
      await markAttendance({ data: { date, records } });
      toast({
        title: "Success",
        description: `Attendance saved for ${date}.`,
      });
      refetch();
    } catch (e: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: e.message || "Failed to save attendance.",
      });
    }
  };

  const stats = useMemo(() => {
    const total = Object.keys(localState).length;
    const present = Object.values(localState).filter(s => s === "present").length;
    return { total, present, absent: total - present };
  }, [localState]);

  const isLoading = isStudentsLoading || isRecordsLoading;

  return (
    <div className="space-y-6 animate-slide-up max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Mark Attendance</h1>
          <p className="text-muted-foreground mt-1">Select a date and toggle student presence.</p>
        </div>
        
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-primary" />
            <Input 
              type="date" 
              value={date}
              onChange={(e) => setDate(e.target.value)}
              max={today}
              className="pl-10 h-12 w-full sm:w-48 rounded-xl font-bold bg-card border-border shadow-sm focus:ring-primary/20"
            />
          </div>
          <Button 
            onClick={handleSave} 
            disabled={isLoading || isSaving}
            className="h-12 px-6 rounded-xl shadow-lg shadow-primary/25 bg-gradient-to-r from-primary to-accent hover:-translate-y-0.5 transition-all"
          >
            {isSaving ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Save className="w-5 h-5 mr-2" />}
            Save Record
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-card p-4 rounded-2xl border border-border/50 text-center shadow-sm">
          <p className="text-sm font-medium text-muted-foreground">Total Enrolled</p>
          <p className="text-3xl font-display font-bold">{stats.total}</p>
        </div>
        <div className="bg-emerald-500/10 p-4 rounded-2xl border border-emerald-500/20 text-center shadow-sm">
          <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">Present</p>
          <p className="text-3xl font-display font-bold text-emerald-600 dark:text-emerald-400">{stats.present}</p>
        </div>
        <div className="bg-destructive/10 p-4 rounded-2xl border border-destructive/20 text-center shadow-sm">
          <p className="text-sm font-medium text-destructive">Absent</p>
          <p className="text-3xl font-display font-bold text-destructive">{stats.absent}</p>
        </div>
      </div>

      <Card className="rounded-2xl shadow-xl shadow-black/5 border-border/50 overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="divide-y divide-border/50">
            {students?.map(student => {
              const isPresent = localState[student.id] === "present";
              return (
                <div key={student.id} className="p-4 flex items-center justify-between hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                      {student.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">{student.name}</p>
                      <p className="text-sm text-muted-foreground">{student.rollNumber} • {student.course}</p>
                    </div>
                  </div>
                  
                  <Button
                    variant={isPresent ? "default" : "outline"}
                    size="lg"
                    onClick={() => toggleStatus(student.id)}
                    className={cn(
                      "w-32 rounded-xl font-bold transition-all duration-300",
                      isPresent 
                        ? "bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/25 shadow-lg hover:shadow-xl hover:-translate-y-0.5" 
                        : "border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                    )}
                  >
                    {isPresent ? (
                      <><CheckCircle2 className="w-5 h-5 mr-2" /> Present</>
                    ) : (
                      <><XCircle className="w-5 h-5 mr-2" /> Absent</>
                    )}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

// Simple local cn re-export to keep file clean
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
