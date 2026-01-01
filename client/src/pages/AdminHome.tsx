import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLocation } from "wouter";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from "recharts";
import { AlertTriangle, Users, Truck, FileText, ChevronDown, ChevronUp, Eye, Edit2, Save, X } from "lucide-react";

const staffDeliveryData = [
  { id: 1, name: "田中太郎", parcel: 25, post: 12, large: 8, total: 45, checkIn: "08:00", status: "稼働中", assignedVehicle: "軽トラック1" },
  { id: 2, name: "佐藤花子", parcel: 18, post: 15, large: 5, total: 38, checkIn: "08:15", status: "稼働中", assignedVehicle: "軽トラック2" },
  { id: 3, name: "鈴木一郎", parcel: 30, post: 18, large: 4, total: 52, checkIn: "07:45", status: "稼働中", assignedVehicle: "軽トラック3" },
  { id: 4, name: "山田次郎", parcel: 22, post: 14, large: 5, total: 41, checkIn: "未出勤", status: "未稼働", assignedVehicle: "未割当" },
];

const deliveryTrendData = [
  { date: "1/1", "田中太郎": 35, "佐藤花子": 28, "鈴木一郎": 42, "山田次郎": 30 },
  { date: "1/2", "田中太郎": 38, "佐藤花子": 32, "鈴木一郎": 48, "山田次郎": 35 },
  { date: "1/3", "田中太郎": 32, "佐藤花子": 30, "鈴木一郎": 40, "山田次郎": 28 },
  { date: "1/4", "田中太郎": 42, "佐藤花子": 38, "鈴木一郎": 52, "山田次郎": 40 },
  { date: "1/5", "田中太郎": 40, "佐藤花子": 35, "鈴木一郎": 48, "山田次郎": 38 },
  { date: "1/6", "田中太郎": 45, "佐藤花子": 40, "鈴木一郎": 55, "山田次郎": 42 },
  { date: "1/7", "田中太郎": 48, "佐藤花子": 42, "鈴木一郎": 58, "山田次郎": 45 },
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
  const [expandedReport, setExpandedReport] = useState<number | null>(null);
  const [editingVehicle, setEditingVehicle] = useState<number | null>(null);
  const [editingStaff, setEditingStaff] = useState<number | null>(null);
  const [vehicleEdits, setVehicleEdits] = useState<Record<number, any>>({});
  const [staffEdits, setStaffEdits] = useState<Record<number, any>>({});

  const handleLogout = () => {
    localStorage.removeItem("userType");
    localStorage.removeItem("adminId");
    setLocation("/");
  };

  const toggleStaffExpand = (staffId: number) => {
    setExpandedStaff(expandedStaff === staffId ? null : staffId);
  };

  const toggleReportExpand = (reportId: number) => {
    setExpandedReport(expandedReport === reportId ? null : reportId);
  };

  const handleVehicleEditChange = (vehicleId: number, field: string, value: any) => {
    setVehicleEdits(prev => ({
      ...prev,
      [vehicleId]: {
        ...prev[vehicleId],
        [field]: value
      }
    }));
  };

  const handleStaffEditChange = (staffId: number, field: string, value: any) => {
    setStaffEdits(prev => ({
      ...prev,
      [staffId]: {
        ...prev[staffId],
        [field]: value
      }
    }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 pb-20">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 sticky top-0 z-10 shadow-lg">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <img src="/diamond-logo.png" alt="Diamond Logo" className="h-10 w-10" />
            <div>
              <h1 className="text-xl font-bold">Diamond GP - 管理者画面</h1>
              <p className="text-xs text-blue-100">配送業務管理システム</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={handleLogout} className="text-white hover:bg-blue-700">
            ログアウト
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4 sticky top-16 z-10 bg-white border-b shadow-sm">
          <TabsTrigger value="overview" className="text-xs sm:text-sm">概要</TabsTrigger>
          <TabsTrigger value="reports" className="text-xs sm:text-sm">日報</TabsTrigger>
          <TabsTrigger value="vehicles" className="text-xs sm:text-sm">車両</TabsTrigger>
          <TabsTrigger value="staff" className="text-xs sm:text-sm">スタッフ</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="p-4 space-y-4">
          {/* Alerts */}
          <div className="space-y-2">
            <h3 className="font-bold text-lg flex items-center gap-2 text-slate-800">
              <AlertTriangle size={20} className="text-red-600" />
              重要な通知
            </h3>
            <Card className="border-l-4 border-l-red-600 bg-gradient-to-r from-red-50 to-white">
              <CardContent className="pt-4">
                <p className="text-sm text-red-900 font-semibold">
                  🚗 <strong>軽トラック1</strong> の車検期日が2026年2月15日に迫っています。
                </p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-yellow-600 bg-gradient-to-r from-yellow-50 to-white">
              <CardContent className="pt-4">
                <p className="text-sm text-yellow-900 font-semibold">
                  👤 <strong>山田次郎</strong> の本日の出勤がまだです。
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Staff Performance Summary */}
          <div>
            <h3 className="font-bold text-lg mb-3 flex items-center gap-2 text-slate-800">
              <Users size={20} className="text-blue-600" />
              スタッフ実績サマリー
            </h3>
            <div className="space-y-2">
              {staffDeliveryData.map((staff) => (
                <div key={staff.id}>
                  <Card
                    className="cursor-pointer hover:shadow-lg transition border-l-4 border-l-blue-500 bg-white"
                    onClick={() => toggleStaffExpand(staff.id)}
                  >
                    <CardContent className="pt-4">
                      <div className="flex justify-between items-center">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-800">{staff.name}</span>
                            {expandedStaff === staff.id ? (
                              <ChevronUp size={18} className="text-blue-600" />
                            ) : (
                              <ChevronDown size={18} className="text-gray-400" />
                            )}
                          </div>
                          <div className="text-xs text-gray-600 mt-2 grid grid-cols-3 gap-2">
                            <div className="bg-blue-50 p-2 rounded">
                              <p className="text-gray-600">宅配便</p>
                              <p className="font-bold text-blue-600">{staff.parcel}件</p>
                            </div>
                            <div className="bg-green-50 p-2 rounded">
                              <p className="text-gray-600">ポスト投函</p>
                              <p className="font-bold text-green-600">{staff.post}件</p>
                            </div>
                            <div className="bg-orange-50 p-2 rounded">
                              <p className="text-gray-600">大型荷物</p>
                              <p className="font-bold text-orange-600">{staff.large}件</p>
                            </div>
                          </div>
                          <div className="text-sm font-bold text-blue-700 mt-2">
                            合計: {staff.total}件
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Expanded Staff Details */}
                  {expandedStaff === staff.id && (
                    <Card className="mt-2 bg-gradient-to-r from-blue-50 to-white border-blue-300">
                      <CardContent className="pt-4 space-y-2">
                        <div className="flex justify-between items-center p-2 bg-white rounded">
                          <span className="text-gray-700 font-medium">出勤時刻:</span>
                          <span className="font-semibold text-blue-600">{staff.checkIn}</span>
                        </div>
                        <div className="flex justify-between items-center p-2 bg-white rounded">
                          <span className="text-gray-700 font-medium">稼働状況:</span>
                          <span className={`px-3 py-1 rounded text-xs font-semibold ${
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
            <h3 className="font-bold text-lg mb-3 text-slate-800">配達数推移（スタッフ別）</h3>
            <Card className="bg-white">
              <CardContent className="pt-4">
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={deliveryTrendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip contentStyle={{ backgroundColor: "#f8f9fa", border: "1px solid #ddd" }} />
                    <Legend />
                    <Line type="monotone" dataKey="田中太郎" stroke="#3b82f6" strokeWidth={2} />
                    <Line type="monotone" dataKey="佐藤花子" stroke="#10b981" strokeWidth={2} />
                    <Line type="monotone" dataKey="鈴木一郎" stroke="#f59e0b" strokeWidth={2} />
                    <Line type="monotone" dataKey="山田次郎" stroke="#8b5cf6" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Reports Tab */}
        <TabsContent value="reports" className="p-4 space-y-4">
          <h3 className="font-bold text-lg text-slate-800">日報管理</h3>
          <div className="space-y-2">
            {staffDeliveryData.map((staff) => (
              <div key={staff.id}>
                <Card
                  className="cursor-pointer hover:shadow-lg transition border-l-4 border-l-blue-500 bg-white"
                  onClick={() => toggleReportExpand(staff.id)}
                >
                  <CardContent className="pt-4">
                    <div className="flex justify-between items-center">
                      <div className="flex-1">
                        <p className="font-semibold text-slate-800">{staff.name}</p>
                        <p className="text-xs text-gray-600 mt-1">
                          宅配便: {staff.parcel}件 | ポスト投函: {staff.post}件 | 大型: {staff.large}件 | 合計: {staff.total}件
                        </p>
                      </div>
                      <Button size="sm" variant="outline" className="flex items-center gap-1">
                        <Eye size={16} />
                        詳細
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Report Details */}
                {expandedReport === staff.id && (
                  <Card className="mt-2 bg-gradient-to-r from-blue-50 to-white border-blue-300">
                    <CardContent className="pt-4 space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-blue-100 p-3 rounded">
                          <p className="text-xs text-gray-600">宅配便</p>
                          <p className="text-2xl font-bold text-blue-600">{staff.parcel}</p>
                        </div>
                        <div className="bg-green-100 p-3 rounded">
                          <p className="text-xs text-gray-600">ポスト投函</p>
                          <p className="text-2xl font-bold text-green-600">{staff.post}</p>
                        </div>
                        <div className="bg-orange-100 p-3 rounded">
                          <p className="text-xs text-gray-600">大型荷物</p>
                          <p className="text-2xl font-bold text-orange-600">{staff.large}</p>
                        </div>
                        <div className="bg-purple-100 p-3 rounded">
                          <p className="text-xs text-gray-600">合計</p>
                          <p className="text-2xl font-bold text-purple-600">{staff.total}</p>
                        </div>
                      </div>
                      <Button className="w-full bg-blue-600 hover:bg-blue-700">集計精算書を確認</Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            ))}
          </div>

          {/* Delivery Trend Chart */}
          <div className="mt-6">
            <h4 className="font-bold mb-3 text-slate-800">配達数推移（スタッフ別）</h4>
            <Card className="bg-white">
              <CardContent className="pt-4">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={deliveryTrendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip contentStyle={{ backgroundColor: "#f8f9fa", border: "1px solid #ddd" }} />
                    <Legend />
                    <Bar dataKey="田中太郎" fill="#3b82f6" />
                    <Bar dataKey="佐藤花子" fill="#10b981" />
                    <Bar dataKey="鈴木一郎" fill="#f59e0b" />
                    <Bar dataKey="山田次郎" fill="#8b5cf6" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Vehicles Tab */}
        <TabsContent value="vehicles" className="p-4 space-y-4">
          <h3 className="font-bold text-lg flex items-center gap-2 text-slate-800">
            <Truck size={20} className="text-blue-600" />
            車両管理
          </h3>
          <div className="space-y-2">
            {vehicleData.map((vehicle) => (
              <div key={vehicle.id}>
                <Card className={`border-l-4 ${
                  vehicle.status === "至急" ? "border-l-red-600" :
                  vehicle.status === "警告" ? "border-l-yellow-600" :
                  "border-l-green-600"
                } bg-white hover:shadow-lg transition`}>
                  <CardContent className="pt-4">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <p className="font-semibold text-slate-800">{vehicle.name}</p>
                        <p className="text-xs text-gray-600">{vehicle.plate}</p>
                        <p className="text-xs text-gray-600 mt-1">割当: <strong>{vehicle.assignedTo}</strong></p>
                      </div>
                      <span className={`px-3 py-1 rounded text-xs font-semibold ${
                        vehicle.status === "至急" ? "bg-red-100 text-red-800" :
                        vehicle.status === "警告" ? "bg-yellow-100 text-yellow-800" :
                        "bg-green-100 text-green-800"
                      }`}>
                        {vehicle.status}
                      </span>
                    </div>
                    <div className="text-xs text-gray-600 space-y-1 mb-3 bg-gray-50 p-2 rounded">
                      <p>車検: {vehicle.inspection}</p>
                      <p>オイル: {vehicle.oil}</p>
                      <p>修理回数: {vehicle.repairCount}回 | 修理費用: ¥{vehicle.totalCost.toLocaleString()}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setEditingVehicle(editingVehicle === vehicle.id ? null : vehicle.id)}
                      className="w-full flex items-center justify-center gap-2"
                    >
                      {editingVehicle === vehicle.id ? <X size={16} /> : <Edit2 size={16} />}
                      {editingVehicle === vehicle.id ? "編集を閉じる" : "編集・書類確認"}
                    </Button>
                  </CardContent>
                </Card>

                {/* Vehicle Edit Panel */}
                {editingVehicle === vehicle.id && (
                  <Card className="mt-2 bg-gradient-to-r from-blue-50 to-white border-blue-300">
                    <CardContent className="pt-4 space-y-3">
                      <div>
                        <label className="block text-sm font-medium mb-1 text-slate-700">車種</label>
                        <input type="text" defaultValue={vehicle.type} className="w-full border rounded px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1 text-slate-700">ナンバープレート</label>
                        <input type="text" defaultValue={vehicle.plate} className="w-full border rounded px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1 text-slate-700">車検期日</label>
                        <input type="date" defaultValue={vehicle.inspection} className="w-full border rounded px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1 text-slate-700">オイル交換期日</label>
                        <input type="date" defaultValue={vehicle.oil} className="w-full border rounded px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1 text-slate-700">車検証</label>
                        <Button size="sm" variant="outline" className="w-full">
                          📄 車検証をアップロード
                        </Button>
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1 text-slate-700">保険証書</label>
                        <Button size="sm" variant="outline" className="w-full">
                          📄 保険証書をアップロード
                        </Button>
                      </div>
                      <div className="flex gap-2">
                        <Button className="flex-1 bg-blue-600 hover:bg-blue-700" size="sm">
                          <Save size={16} className="mr-1" />
                          保存
                        </Button>
                        <Button
                          variant="outline"
                          className="flex-1"
                          size="sm"
                          onClick={() => setEditingVehicle(null)}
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
        </TabsContent>

        {/* Staff Tab */}
        <TabsContent value="staff" className="p-4 space-y-4">
          <h3 className="font-bold text-lg text-slate-800">スタッフ管理</h3>
          <div className="space-y-2">
            {staffDeliveryData.map((staff) => (
              <div key={staff.id}>
                <Card className="border-l-4 border-l-blue-500 bg-white hover:shadow-lg transition">
                  <CardContent className="pt-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-semibold text-slate-800">{staff.name}</p>
                        <p className="text-xs text-gray-600">割当車両: {staff.assignedVehicle}</p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingStaff(editingStaff === staff.id ? null : staff.id)}
                        className="flex items-center gap-1"
                      >
                        {editingStaff === staff.id ? <X size={16} /> : <Edit2 size={16} />}
                        {editingStaff === staff.id ? "閉じる" : "編集"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Staff Edit Panel */}
                {editingStaff === staff.id && (
                  <Card className="mt-2 bg-gradient-to-r from-blue-50 to-white border-blue-300">
                    <CardContent className="pt-4 space-y-3">
                      <div>
                        <label className="block text-sm font-medium mb-1 text-slate-700">氏名</label>
                        <input type="text" defaultValue={staff.name} className="w-full border rounded px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1 text-slate-700">電話番号</label>
                        <input type="tel" placeholder="09012345678" className="w-full border rounded px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1 text-slate-700">住所</label>
                        <input type="text" placeholder="愛知県名古屋市..." className="w-full border rounded px-3 py-2 text-sm" />
                      </div>
                      
                      {/* Size-based pricing */}
                      <div className="bg-white p-3 rounded border">
                        <p className="font-medium text-sm text-slate-700 mb-2">単価（配達種別別）</p>
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <label className="text-xs text-gray-600 w-20">宅配便:</label>
                            <input type="number" placeholder="1000" className="flex-1 border rounded px-2 py-1 text-sm" />
                            <span className="text-xs text-gray-600">円/件</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="text-xs text-gray-600 w-20">ポスト投函:</label>
                            <input type="number" placeholder="500" className="flex-1 border rounded px-2 py-1 text-sm" />
                            <span className="text-xs text-gray-600">円/件</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="text-xs text-gray-600 w-20">大型荷物:</label>
                            <input type="number" placeholder="2000" className="flex-1 border rounded px-2 py-1 text-sm" />
                            <span className="text-xs text-gray-600">円/件</span>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium mb-1 text-slate-700">割当車両</label>
                        <select className="w-full border rounded px-3 py-2 text-sm">
                          <option>{staff.assignedVehicle}</option>
                          <option>軽トラック1</option>
                          <option>軽トラック2</option>
                          <option>軽トラック3</option>
                          <option>未割当</option>
                        </select>
                      </div>

                      <div className="flex gap-2">
                        <Button className="flex-1 bg-blue-600 hover:bg-blue-700" size="sm">
                          <Save size={16} className="mr-1" />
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
            <h4 className="font-bold mb-3 text-slate-800">人材紹介ツリー</h4>
            <Card className="bg-white">
              <CardContent className="pt-4">
                <div className="text-sm space-y-3">
                  <div className="bg-blue-50 p-3 rounded border-l-4 border-l-blue-600">
                    <p className="font-semibold text-slate-800">
                      👤 田中太郎 (紹介者)
                    </p>
                    <div className="ml-4 pl-4 border-l-2 border-gray-300 mt-2 space-y-1">
                      <p className="text-gray-700">└ 山田太郎 (被紹介者)</p>
                      <p className="text-gray-700">└ 鈴木花子 (被紹介者)</p>
                    </div>
                  </div>
                  <div className="bg-green-50 p-3 rounded border-l-4 border-l-green-600">
                    <p className="font-semibold text-slate-800">
                      👤 佐藤花子 (紹介者)
                    </p>
                    <div className="ml-4 pl-4 border-l-2 border-gray-300 mt-2">
                      <p className="text-gray-700">└ 渡辺太郎 (被紹介者)</p>
                    </div>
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
