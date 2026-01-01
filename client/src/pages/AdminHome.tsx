import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLocation } from "wouter";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from "recharts";
import { AlertTriangle, Users, Truck, FileText, ChevronDown, ChevronUp } from "lucide-react";

const staffDeliveryData = [
  { id: 1, name: "田中太郎", parcel: 25, post: 12, large: 8, total: 45, checkIn: "08:00", status: "稼働中" },
  { id: 2, name: "佐藤花子", parcel: 18, post: 15, large: 5, total: 38, checkIn: "08:15", status: "稼働中" },
  { id: 3, name: "鈴木一郎", parcel: 30, post: 18, large: 4, total: 52, checkIn: "07:45", status: "稼働中" },
  { id: 4, name: "山田次郎", parcel: 22, post: 14, large: 5, total: 41, checkIn: "未出勤", status: "未稼働" },
];

const deliveryTrendData = [
  { date: "1/1", parcel: 95, post: 45, large: 30, total: 170 },
  { date: "1/2", parcel: 105, post: 52, large: 35, total: 192 },
  { date: "1/3", parcel: 92, post: 48, large: 28, total: 168 },
  { date: "1/4", parcel: 115, post: 58, large: 40, total: 213 },
  { date: "1/5", parcel: 108, post: 55, large: 32, total: 195 },
  { date: "1/6", parcel: 118, post: 62, large: 38, total: 218 },
  { date: "1/7", parcel: 125, post: 68, large: 42, total: 235 },
];

const vehicleData = [
  { id: 1, name: "軽トラック1", plate: "愛知◎12345", type: "軽トラック", assignedTo: "田中太郎", inspection: "2026-02-15", oil: "2026-01-20", status: "至急", repairCount: 3, totalCost: 45000 },
  { id: 2, name: "軽トラック2", plate: "愛知◎12346", type: "軽トラック", assignedTo: "佐藤花子", inspection: "2026-03-10", oil: "2026-02-10", status: "警告", repairCount: 1, totalCost: 15000 },
  { id: 3, name: "軽トラック3", plate: "岐阜◎54321", type: "軽トラック", assignedTo: "鈴木一郎", inspection: "2026-04-05", oil: "2026-03-05", status: "正常", repairCount: 0, totalCost: 0 },
];

export default function AdminHome() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("overview");
  const [expandedStaff, setExpandedStaff] = useState<number | null>(null);
  const [editingVehicle, setEditingVehicle] = useState<number | null>(null);
  const [editingStaff, setEditingStaff] = useState<number | null>(null);

  const handleLogout = () => {
    localStorage.removeItem("userType");
    localStorage.removeItem("adminId");
    setLocation("/");
  };

  const toggleStaffExpand = (staffId: number) => {
    setExpandedStaff(expandedStaff === staffId ? null : staffId);
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-blue-600 text-white p-4 sticky top-0 z-10">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <img src="/diamond-logo.png" alt="Diamond Logo" className="h-10 w-10" />
            <h1 className="text-xl font-bold">Diamond GP - 管理者画面</h1>
          </div>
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
                  <strong>山田次郎</strong> の本日の出勤がまだです。
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Staff Performance Summary with Expandable Details */}
          <div>
            <h3 className="font-bold text-lg mb-3 flex items-center gap-2">
              <Users size={20} />
              スタッフ実績サマリー
            </h3>
            <div className="space-y-2">
              {staffDeliveryData.map((staff) => (
                <div key={staff.id}>
                  <Card
                    className="cursor-pointer hover:shadow-md transition"
                    onClick={() => toggleStaffExpand(staff.id)}
                  >
                    <CardContent className="pt-4">
                      <div className="flex justify-between items-center">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold">{staff.name}</span>
                            {expandedStaff === staff.id ? (
                              <ChevronUp size={18} className="text-gray-600" />
                            ) : (
                              <ChevronDown size={18} className="text-gray-600" />
                            )}
                          </div>
                          <div className="text-xs text-gray-600 mt-1">
                            宅配便: {staff.parcel}件 | ポスト投函: {staff.post}件 | 大型荷物: {staff.large}件
                          </div>
                          <div className="text-sm font-semibold text-blue-600 mt-1">
                            合計: {staff.total}件
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Expanded Staff Details */}
                  {expandedStaff === staff.id && (
                    <Card className="mt-2 bg-blue-50 border-blue-200">
                      <CardContent className="pt-4 space-y-2">
                        <div className="flex justify-between">
                          <span className="text-gray-700">出勤時刻:</span>
                          <span className="font-semibold">{staff.checkIn}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-700">稼働状況:</span>
                          <span className={`px-2 py-1 rounded text-xs font-semibold ${
                            staff.status === "稼働中" ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"
                          }`}>
                            {staff.status}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Delivery Trend Chart */}
          <div>
            <h3 className="font-bold text-lg mb-3">配達数推移（配達件数ベース）</h3>
            <Card>
              <CardContent className="pt-4">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={deliveryTrendData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="parcel" fill="#3b82f6" name="宅配便" />
                    <Bar dataKey="post" fill="#10b981" name="ポスト投函" />
                    <Bar dataKey="large" fill="#f59e0b" name="大型荷物" />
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
              <Card key={staff.id} className="cursor-pointer hover:shadow-md transition">
                <CardContent className="pt-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-semibold">{staff.name}</p>
                      <p className="text-xs text-gray-600">
                        宅配便: {staff.parcel}件 | ポスト投函: {staff.post}件 | 大型: {staff.large}件 | 合計: {staff.total}件
                      </p>
                    </div>
                    <Button size="sm" variant="outline">詳細</Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Delivery Trend Chart */}
          <div className="mt-6">
            <h4 className="font-bold mb-3">配達数推移（配達種別別）</h4>
            <Card>
              <CardContent className="pt-4">
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={deliveryTrendData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="parcel" stroke="#3b82f6" strokeWidth={2} name="宅配便" />
                    <Line type="monotone" dataKey="post" stroke="#10b981" strokeWidth={2} name="ポスト投函" />
                    <Line type="monotone" dataKey="large" stroke="#f59e0b" strokeWidth={2} name="大型荷物" />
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
              <div key={vehicle.id}>
                <Card className={`border-l-4 ${
                  vehicle.status === "至急" ? "border-l-red-600" :
                  vehicle.status === "警告" ? "border-l-yellow-600" :
                  "border-l-green-600"
                }`}>
                  <CardContent className="pt-4">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <p className="font-semibold">{vehicle.name}</p>
                        <p className="text-xs text-gray-600">{vehicle.plate}</p>
                        <p className="text-xs text-gray-600 mt-1">割当: <strong>{vehicle.assignedTo}</strong></p>
                      </div>
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${
                        vehicle.status === "至急" ? "bg-red-100 text-red-800" :
                        vehicle.status === "警告" ? "bg-yellow-100 text-yellow-800" :
                        "bg-green-100 text-green-800"
                      }`}>
                        {vehicle.status}
                      </span>
                    </div>
                    <div className="text-xs text-gray-600 space-y-1 mb-3">
                      <p>車検: {vehicle.inspection}</p>
                      <p>オイル: {vehicle.oil}</p>
                      <p>修理回数: {vehicle.repairCount}回 | 修理費用: ¥{vehicle.totalCost.toLocaleString()}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setEditingVehicle(editingVehicle === vehicle.id ? null : vehicle.id)}
                      className="w-full"
                    >
                      {editingVehicle === vehicle.id ? "編集を閉じる" : "編集・書類確認"}
                    </Button>
                  </CardContent>
                </Card>

                {/* Vehicle Edit Panel */}
                {editingVehicle === vehicle.id && (
                  <Card className="mt-2 bg-blue-50 border-blue-200">
                    <CardContent className="pt-4 space-y-3">
                      <div>
                        <label className="block text-sm font-medium mb-1">車検証</label>
                        <Button size="sm" variant="outline" className="w-full">
                          📄 車検証をアップロード
                        </Button>
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">保険証書</label>
                        <Button size="sm" variant="outline" className="w-full">
                          📄 保険証書をアップロード
                        </Button>
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">割当スタッフ</label>
                        <select className="w-full border rounded px-3 py-2 text-sm">
                          <option>{vehicle.assignedTo}</option>
                          <option>田中太郎</option>
                          <option>佐藤花子</option>
                          <option>鈴木一郎</option>
                          <option>山田次郎</option>
                        </select>
                      </div>
                      <Button className="w-full bg-blue-600 hover:bg-blue-700" size="sm">
                        保存
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            ))}
          </div>
        </TabsContent>

        {/* Staff Tab */}
        <TabsContent value="staff" className="p-4 space-y-4">
          <h3 className="font-bold text-lg">スタッフ管理</h3>
          <div className="space-y-2">
            {staffDeliveryData.map((staff) => (
              <div key={staff.id}>
                <Card className="cursor-pointer hover:shadow-md transition">
                  <CardContent className="pt-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-semibold">{staff.name}</p>
                        <p className="text-xs text-gray-600">今月実績: {staff.total * 20}件</p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingStaff(editingStaff === staff.id ? null : staff.id)}
                      >
                        {editingStaff === staff.id ? "編集中" : "編集"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Staff Edit Panel */}
                {editingStaff === staff.id && (
                  <Card className="mt-2 bg-blue-50 border-blue-200">
                    <CardContent className="pt-4 space-y-3">
                      <div>
                        <label className="block text-sm font-medium mb-1">氏名</label>
                        <input type="text" defaultValue={staff.name} className="w-full border rounded px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">電話番号</label>
                        <input type="tel" placeholder="09012345678" className="w-full border rounded px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">住所</label>
                        <input type="text" placeholder="愛知県名古屋市..." className="w-full border rounded px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">単価（円）</label>
                        <input type="number" placeholder="1000" className="w-full border rounded px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">月額リース代（円）</label>
                        <input type="number" placeholder="40000" className="w-full border rounded px-3 py-2 text-sm" />
                      </div>
                      <div className="flex gap-2">
                        <Button className="flex-1 bg-blue-600 hover:bg-blue-700" size="sm">
                          保存
                        </Button>
                        <Button
                          variant="outline"
                          className="flex-1"
                          size="sm"
                          onClick={() => setEditingStaff(null)}
                        >
                          キャンセル
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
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
                  <p className="mt-4">
                    <strong>佐藤花子</strong> (紹介者)
                  </p>
                  <div className="ml-4 pl-4 border-l-2 border-gray-300">
                    <p>└ 渡辺太郎 (被紹介者)</p>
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
