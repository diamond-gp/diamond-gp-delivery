import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

// 週別推移データ（サンプル）
const weeklyTrendData = [
  { week: "第1週", "田中太郎": 245, "佐藤花子": 210, "鈴木一郎": 315, "山田次郎": 220 },
  { week: "第2週", "田中太郎": 268, "佐藤花子": 230, "鈴木一郎": 340, "山田次郎": 245 },
  { week: "第3週", "田中太郎": 255, "佐藤花子": 220, "鈴木一郎": 325, "山田次郎": 235 },
  { week: "第4週", "田中太郎": 280, "佐藤花子": 250, "鈴木一郎": 360, "山田次郎": 260 },
];

// 月別推移データ（サンプル）
const monthlyTrendData = [
  { month: "10月", "田中太郎": 1050, "佐藤花子": 920, "鈴木一郎": 1350, "山田次郎": 980 },
  { month: "11月", "田中太郎": 1120, "佐藤花子": 980, "鈴木一郎": 1420, "山田次郎": 1050 },
  { month: "12月", "田中太郎": 1180, "佐藤花子": 1040, "鈴木一郎": 1500, "山田次郎": 1120 },
  { month: "1月", "田中太郎": 1048, "佐藤花子": 910, "鈴木一郎": 1340, "山田次郎": 960 },
];

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444"];

export default function DeliveryTrendCharts() {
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
              <Bar dataKey="田中太郎" fill={COLORS[0]} radius={[8, 8, 0, 0]} />
              <Bar dataKey="佐藤花子" fill={COLORS[1]} radius={[8, 8, 0, 0]} />
              <Bar dataKey="鈴木一郎" fill={COLORS[2]} radius={[8, 8, 0, 0]} />
              <Bar dataKey="山田次郎" fill={COLORS[3]} radius={[8, 8, 0, 0]} />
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
              <Line type="monotone" dataKey="田中太郎" stroke={COLORS[0]} strokeWidth={3} dot={{ r: 5 }} />
              <Line type="monotone" dataKey="佐藤花子" stroke={COLORS[1]} strokeWidth={3} dot={{ r: 5 }} />
              <Line type="monotone" dataKey="鈴木一郎" stroke={COLORS[2]} strokeWidth={3} dot={{ r: 5 }} />
              <Line type="monotone" dataKey="山田次郎" stroke={COLORS[3]} strokeWidth={3} dot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
