import { useGetDashboardStats } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, FileText, AlertTriangle, Activity, Loader2 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";

export default function Dashboard() {
  const { data: stats, isLoading } = useGetDashboardStats();

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="space-y-8 animate-slide-up">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">Dashboard Overview</h1>
        <p className="text-muted-foreground mt-1 text-lg">Welcome back. Here's what's happening today.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Students"
          value={stats.totalStudents}
          icon={Users}
          trend="+12% from last month"
          color="bg-blue-500"
        />
        <StatCard
          title="Attendance Records"
          value={stats.totalAttendanceRecords}
          icon={FileText}
          trend="Updated today"
          color="bg-emerald-500"
        />
        <StatCard
          title="Avg Attendance"
          value={`${stats.averageAttendance.toFixed(1)}%`}
          icon={Activity}
          trend="+2.4% overall"
          color="bg-purple-500"
        />
        <StatCard
          title="Total Defaulters"
          value={stats.totalDefaulters}
          icon={AlertTriangle}
          trend="Needs attention"
          color="bg-red-500"
          isWarning={stats.totalDefaulters > 0}
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 rounded-2xl shadow-lg shadow-black/5 border-border/50">
          <CardHeader>
            <CardTitle className="font-display">Attendance by Student</CardTitle>
          </CardHeader>
          <CardContent className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.attendanceByStudent} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                  domain={[0, 100]}
                />
                <Tooltip 
                  cursor={{ fill: 'hsl(var(--muted))', opacity: 0.4 }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="attendancePercentage" radius={[6, 6, 0, 0]}>
                  {stats.attendanceByStudent.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.attendancePercentage < 75 ? 'hsl(var(--destructive))' : 'hsl(var(--primary))'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-lg shadow-black/5 border-border/50 bg-gradient-to-br from-primary to-accent text-primary-foreground border-none">
          <CardHeader>
            <CardTitle className="font-display text-white">System Health</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex justify-between text-sm font-medium text-white/80">
                  <span>Database Capacity</span>
                  <span>42%</span>
                </div>
                <div className="h-2 bg-black/20 rounded-full overflow-hidden">
                  <div className="h-full bg-white rounded-full w-[42%]" />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm font-medium text-white/80">
                  <span>API Performance</span>
                  <span>98%</span>
                </div>
                <div className="h-2 bg-black/20 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-400 rounded-full w-[98%]" />
                </div>
              </div>
            </div>
            <div className="mt-8 p-4 bg-black/10 rounded-xl backdrop-blur-sm border border-white/10">
              <h4 className="font-semibold text-white">Quick Tip</h4>
              <p className="text-white/80 text-sm mt-1">Export your defaulters list weekly to keep parents informed of low attendance rates.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, trend, color, isWarning = false }: any) {
  return (
    <Card className={`rounded-2xl border-border/50 shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${isWarning ? 'border-destructive/50 shadow-destructive/10' : 'shadow-black/5'}`}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-3xl font-display font-bold text-foreground">{value}</p>
          </div>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-md ${color}`}>
            <Icon className="w-6 h-6" />
          </div>
        </div>
        <div className="mt-4 flex items-center text-sm text-muted-foreground">
          <span className={`font-medium ${isWarning ? 'text-destructive' : 'text-emerald-500'} mr-2`}>
            {trend}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
