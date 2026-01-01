import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { trpc } from "@/lib/trpc";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316"];

export default function DeliveryTrendCharts() {
  const { data: dailyReports = [] } = trpc.dailyReport.getAll.useQuery();
  const { data: staffs = [] } = trpc.staff.getAll.useQuery();

  // Generate weekly trend data from dailyReports
  const weeklyTrendData = (() => {
    const last4Weeks = Array.from({ length: 4 }, (_, i) => {
      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - (3 - i) * 7);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);
      return { weekStart, weekEnd, label: `第${i + 1}週` };
    });

    return last4Weeks.map(({ weekStart, weekEnd, label }) => {
      const weekReports = dailyReports.filter(r => {
        const reportDate = new Date(r.reportDate);
        return reportDate >= weekStart && reportDate <= weekEnd;
      });
      const result: any = { week: label };
      
      staffs.forEach((staff, index) => {
        const staffReports = weekReports.filter(r => r.staffId === staff.id);
        const totalDeliveries = staffReports.reduce((sum, r) => {
          const largeCount = (r.largeItem160 || 0) + (r.largeItem170 || 0) + (r.largeItem180 || 0) + (r.largeItem200 || 0);
          return sum + (r.parcelCount || 0) + (r.postCount || 0) + largeCount;
        }, 0);
        result[staff.accountHolder || staff.staffId] = totalDeliveries;
      });
      
      return result;
    });
  })();

  // Generate monthly trend data from dailyReports
  const monthlyTrendData = (() => {
    const last4Months = Array.from({ length: 4 }, (_, i) => {
      const date = new Date();
      date.setMonth(date.getMonth() - (3 - i));
      return { month: date.getMonth(), year: date.getFullYear(), label: `${date.getMonth() + 1}月` };
    });

    return last4Months.map(({ month, year, label }) => {
      const monthReports = dailyReports.filter(r => {
        const reportDate = new Date(r.reportDate);
        return reportDate.getMonth() === month && reportDate.getFullYear() === year;
      });
      const result: any = { month: label };
      
      staffs.forEach((staff, index) => {
        const staffReports = monthReports.filter(r => r.staffId === staff.id);
        const totalDeliveries = staffReports.reduce((sum, r) => {
          const largeCount = (r.largeItem160 || 0) + (r.largeItem170 || 0) + (r.largeItem180 || 0) + (r.largeItem200 || 0);
          return sum + (r.parcelCount || 0) + (r.postCount || 0) + largeCount;
        }, 0);
        result[staff.accountHolder || staff.staffId] = totalDeliveries;
      });
      
      return result;
    });
  })();

  // Get unique staff names for the chart
  const staffNames = staffs.map(s => s.accountHolder || s.staffId);
  return (
    <div className="space-y-6">
      {/* 週別推移グラフ */}
      <Card className="bg-gradient-to-br from-blue-50 to-white border-2 border-blue-300 shadow-xl">
        <CardHeader className="bg-gradient-to-r from-blue-100 to-blue-50 border-b-2 border-blue-200">
          <CardTitle className="text-lg font-bold text-blue-900">週別配達数推移</CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={weeklyTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
              <XAxis dataKey="week" stroke="#475569" style={{ fontSize: "12px" }} />
              <YAxis stroke="#475569" style={{ fontSize: "12px" }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#f8fafc",
                  border: "2px solid #3b82f6",
                  borderRadius: "8px",
                  boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />
              {staffNames.map((name, index) => (
                <Bar key={name} dataKey={name} fill={COLORS[index % COLORS.length]} radius={[8, 8, 0, 0]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* 月別推移グラフ */}
      <Card className="bg-gradient-to-br from-blue-50 to-white border-2 border-blue-300 shadow-xl">
        <CardHeader className="bg-gradient-to-r from-blue-100 to-blue-50 border-b-2 border-blue-200">
          <CardTitle className="text-lg font-bold text-blue-900">月別配達数推移</CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={monthlyTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
              <XAxis dataKey="month" stroke="#475569" style={{ fontSize: "12px" }} />
              <YAxis stroke="#475569" style={{ fontSize: "12px" }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#f8fafc",
                  border: "2px solid #3b82f6",
                  borderRadius: "8px",
                  boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />
              {staffNames.map((name, index) => (
                <Line key={name} type="monotone" dataKey={name} stroke={COLORS[index % COLORS.length]} strokeWidth={3} dot={{ r: 5 }} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
