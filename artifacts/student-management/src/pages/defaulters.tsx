import { useGetDefaulters } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Download, AlertTriangle, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";

export default function Defaulters() {
  const { data: defaulters, isLoading } = useGetDefaulters();

  const handleExport = () => {
    if (!defaulters || defaulters.length === 0) return;
    
    const headers = ["Name", "Roll Number", "Course", "Email", "Total Days", "Present Days", "Attendance %"];
    const rows = defaulters.map(d => [
      `"${d.name}"`, 
      `"${d.rollNumber}"`, 
      `"${d.course}"`, 
      `"${d.email}"`,
      d.totalDays,
      d.presentDays,
      `${d.attendancePercentage.toFixed(1)}%`
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `defaulters_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-slide-up max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-destructive/10 p-6 rounded-3xl border border-destructive/20 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <AlertTriangle className="w-32 h-32 text-destructive" />
        </div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 text-destructive mb-1">
            <AlertTriangle className="w-6 h-6" />
            <h1 className="text-2xl font-display font-bold">Defaulters List</h1>
          </div>
          <p className="text-destructive/80 font-medium">Students with attendance below 75% requiring immediate action.</p>
        </div>
        
        <Button 
          onClick={handleExport} 
          disabled={!defaulters?.length}
          className="relative z-10 rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-lg shadow-destructive/25 hover:shadow-xl hover:-translate-y-0.5 transition-all"
        >
          <Download className="w-4 h-4 mr-2" />
          Export CSV
        </Button>
      </div>

      <Card className="rounded-2xl shadow-xl shadow-black/5 border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="font-semibold">Student Info</TableHead>
                <TableHead className="font-semibold text-center">Classes Attended</TableHead>
                <TableHead className="font-semibold text-center">Attendance Rate</TableHead>
                <TableHead className="font-semibold text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto text-destructive" />
                  </TableCell>
                </TableRow>
              ) : defaulters?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-12 text-muted-foreground">
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-16 h-16 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center mb-4">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinelinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
                      </div>
                      <p className="font-display text-lg font-medium text-foreground">All clear!</p>
                      <p>No students fall below the 75% attendance threshold.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                defaulters?.map((student) => (
                  <TableRow key={student.id} className="hover:bg-destructive/5 transition-colors group">
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-bold text-foreground group-hover:text-destructive transition-colors">{student.name}</span>
                        <span className="text-sm text-muted-foreground">{student.rollNumber} • {student.course}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center text-muted-foreground font-medium">
                      {student.presentDays} <span className="opacity-50">/</span> {student.totalDays}
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-destructive/10 text-destructive font-bold text-lg">
                        {student.attendancePercentage.toFixed(1)}%
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant="destructive" className="rounded-md uppercase tracking-wider text-[10px] px-2 py-1 shadow-sm">
                        Critical
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
