import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLocation } from "wouter";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from "recharts";
import { AlertTriangle, Users, Truck, FileText } from "lucide-react";

const staffDeliveryData = [
  { name: "田中太郎", today: 45, week: 320, month: 1570 },
  { name: "佐藤花子", today: 38, week: 280, month: 1420 },
  { name: "鈴木一郎", today: 52, week: 380, month: 1680 },
  { name: "山田次郎", today: 41, week: 290, month: 1510 },
];

const vehicleData = [
  { name: "軽トラック1", plate: "愛知◎12345", inspection: "2026-02-15", oil: "2026-01-20", status: "至急" },
  { name: "軽トラック2", plate: "愛知◎12346", inspection: "2026-03-10", oil: "2026-02-10", status: "警告" },
  { name: "軽トラック3", plate: "岐阜◎54321", inspection: "2026-04-05", oil: "2026-03-05", status: "正常" },
];

const dailyReportData = [
  { date: "1/1", submitted: 4, pending: 0 },
  { date: "1/2", submitted: 4, pending: 0 },
  { date: "1/3", submitted: 3, pending: 1 },
  { date: "1/4", submitted: 4, pending: 0 },
  { date: "1/5", submitted: 4, pending: 0 },
  { date: "1/6", submitted: 4, pending: 0 },
  { date: "1/7", submitted: 2, pending: 2 },
];

export default function AdminHome() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("overview");

  const handleLogout = () => {
    localStorage.removeItem("userType");
    localStorage.removeItem("adminId");
    setLocation("/");
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-blue-600 text-white p-4 sticky top-0 z-10">
        <div className="flex justify-between items-center">
          <h1 className="text-xl font-bold">Diamond GP - 管理者画面</h1>
          <Button variant="ghost" size="sm" onClick={handleLogout} className="text-white hover:bg-blue-700">
            ログアウト
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4 sticky top-16 z-10 bg-white border-b">
          <TabsTrigger value="overview" className="text-xs sm:text-sm">概要</TabsTrigger>
          <TabsTrigger value="reports" className="text-xs sm:text-sm">日報</TabsTrigger>
          <TabsTrigger value="vehicles" className="text-xs sm:text-sm">車両</TabsTrigger>
          <TabsTrigger value="staff" className="text-xs sm:text-sm">スタッフ</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="p-4 space-y-4">
          {/* Alerts */}
          <div className="space-y-2">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <AlertTriangle size={20} className="text-red-600" />
              重要な通知
            </h3>
            <Card className="border-red-300 bg-red-50">
              <CardContent className="pt-4">
                <p className="text-sm text-red-900">
                  <strong>軽トラック1</strong> の車検期日が2026年2月15日に迫っています。
                </p>
              </CardContent>
            </Card>
            <Card className="border-yellow-300 bg-yellow-50">
              <CardContent className="pt-4">
                <p className="text-sm text-yellow-900">
                  <strong>山田次郎</strong> の本日の日報がまだ提出されていません。
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Staff Performance Summary */}
          <div>
            <h3 className="font-bold text-lg mb-3 flex items-center gap-2">
              <Users size={20} />
              スタッフ実績サマリー
            </h3>
            <div className="space-y-2">
              {staffDeliveryData.map((staff) => (
                <Card key={staff.name}>
                  <CardContent className="pt-4">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-semibold">{staff.name}</span>
                      <span className="text-xs text-gray-600">本日: {staff.today}件</span>
                    </div>
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>今週: {staff.week}件</span>
                      <span>今月: {staff.month}件</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Daily Report Submission Chart */}
          <div>
            <h3 className="font-bold text-lg mb-3 flex items-center gap-2">
              <FileText size={20} />
              日報提出状況
            </h3>
            <Card>
              <CardContent className="pt-4">
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={dailyReportData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="submitted" fill="#3b82f6" name="提出済み" />
                    <Bar dataKey="pending" fill="#ef4444" name="未提出" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Reports Tab */}
        <TabsContent value="reports" className="p-4 space-y-4">
          <h3 className="font-bold text-lg">日報管理</h3>
          <div className="space-y-2">
            {staffDeliveryData.map((staff) => (
              <Card key={staff.name} className="cursor-pointer hover:shadow-md transition">
                <CardContent className="pt-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-semibold">{staff.name}</p>
                      <p className="text-xs text-gray-600">本日: {staff.today}件 | 今週: {staff.week}件</p>
                    </div>
                    <Button size="sm" variant="outline">詳細</Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Delivery Trend Chart */}
          <div className="mt-6">
            <h4 className="font-bold mb-3">配達数推移</h4>
            <Card>
              <CardContent className="pt-4">
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={dailyReportData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="submitted" stroke="#3b82f6" strokeWidth={2} name="提出済み" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Vehicles Tab */}
        <TabsContent value="vehicles" className="p-4 space-y-4">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <Truck size={20} />
            車両管理
          </h3>
          <div className="space-y-2">
            {vehicleData.map((vehicle) => (
              <Card key={vehicle.plate} className={`border-l-4 ${
                vehicle.status === "至急" ? "border-l-red-600" :
                vehicle.status === "警告" ? "border-l-yellow-600" :
                "border-l-green-600"
              }`}>
                <CardContent className="pt-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="font-semibold">{vehicle.name}</p>
                      <p className="text-xs text-gray-600">{vehicle.plate}</p>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${
                      vehicle.status === "至急" ? "bg-red-100 text-red-800" :
                      vehicle.status === "警告" ? "bg-yellow-100 text-yellow-800" :
                      "bg-green-100 text-green-800"
                    }`}>
                      {vehicle.status}
                    </span>
                  </div>
                  <div className="text-xs text-gray-600 space-y-1">
                    <p>車検: {vehicle.inspection}</p>
                    <p>オイル: {vehicle.oil}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Staff Tab */}
        <TabsContent value="staff" className="p-4 space-y-4">
          <h3 className="font-bold text-lg">スタッフ管理</h3>
          <div className="space-y-2">
            {staffDeliveryData.map((staff) => (
              <Card key={staff.name} className="cursor-pointer hover:shadow-md transition">
                <CardContent className="pt-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-semibold">{staff.name}</p>
                      <p className="text-xs text-gray-600">今月実績: {staff.month}件</p>
                    </div>
                    <Button size="sm" variant="outline">編集</Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Referral Tree */}
          <div className="mt-6">
            <h4 className="font-bold mb-3">人材紹介ツリー</h4>
            <Card>
              <CardContent className="pt-4">
                <div className="text-sm space-y-2">
                  <p>
                    <strong>田中太郎</strong> (紹介者)
                  </p>
                  <div className="ml-4 pl-4 border-l-2 border-gray-300">
                    <p>└ 山田太郎 (被紹介者)</p>
                    <p>└ 鈴木花子 (被紹介者)</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
