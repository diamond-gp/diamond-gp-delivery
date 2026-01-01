import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useLocation } from "wouter";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from "recharts";
import { AlertTriangle, Users, Truck, FileText, ChevronDown, ChevronUp, Eye, Edit2, Save, X, Plus, Calendar } from "lucide-react";
import DeliveryTrendCharts from "@/components/DeliveryTrendCharts";
import VehicleRepairReception from "@/components/VehicleRepairReception";

const staffDeliveryData = [
  { id: 1, name: "田中太郎", parcel: 25, post: 12, large: 8, total: 45, checkIn: "08:00", status: "稼働中", assignedVehicle: "軽トラック1", joinDate: "2024-01-15" },
  { id: 2, name: "佐藤花子", parcel: 18, post: 15, large: 5, total: 38, checkIn: "08:15", status: "稼働中", assignedVehicle: "軽トラック2", joinDate: "2024-02-01" },
  { id: 3, name: "鈴木一郎", parcel: 30, post: 18, large: 4, total: 52, checkIn: "07:45", status: "稼働中", assignedVehicle: "軽トラック3", joinDate: "2023-12-10" },
  { id: 4, name: "山田次郎", parcel: 22, post: 14, large: 5, total: 41, checkIn: "未出勤", status: "未稼働", assignedVehicle: "未割当", joinDate: "2024-03-05" },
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

// 修理履歴データ（車両IDごと）
const initialRepairRecords: Record<number, Array<{ id: number; date: string; category: string; description: string; cost: number }>> = {
  1: [
    { id: 1, date: "2025-11-15", category: "エンジン修理", description: "エンジンオイル漏れ修理", cost: 18000 },
    { id: 2, date: "2025-12-05", category: "タイヤ交換", description: "フロント2本交換", cost: 12000 },
    { id: 3, date: "2025-12-28", category: "ブレーキ修理", description: "ブレーキパッド交換", cost: 15000 },
  ],
  2: [
    { id: 1, date: "2025-12-10", category: "バッテリー交換", description: "バッテリー交換", cost: 15000 },
  ],
  3: [],
};

const dailyReportsHistory = [
  { id: 1, staffName: "田中太郎", date: "2026-01-01", parcel: 35, post: 20, large: 10, total: 65, area: "中川区", trouble: "なし" },
  { id: 2, staffName: "佐藤花子", date: "2026-01-01", parcel: 28, post: 18, large: 6, total: 52, area: "中村区", trouble: "なし" },
  { id: 3, staffName: "鈴木一郎", date: "2026-01-01", parcel: 42, post: 22, large: 8, total: 72, area: "一宮", trouble: "配達遅延1件" },
  { id: 4, staffName: "田中太郎", date: "2026-01-02", parcel: 38, post: 22, large: 8, total: 68, area: "中川区", trouble: "なし" },
  { id: 5, staffName: "佐藤花子", date: "2026-01-02", parcel: 32, post: 20, large: 5, total: 57, area: "中村区", trouble: "なし" },
];

export default function AdminHome() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("overview");
  const [expandedStaff, setExpandedStaff] = useState<number | null>(null);
  const [expandedReport, setExpandedReport] = useState<number | null>(null);
  const [editingVehicle, setEditingVehicle] = useState<number | null>(null);
  const [editingStaff, setEditingStaff] = useState<number | null>(null);
  const [showAddVehicleDialog, setShowAddVehicleDialog] = useState(false);
  const [showAddStaffDialog, setShowAddStaffDialog] = useState(false);
  const [showReportHistoryDialog, setShowReportHistoryDialog] = useState(false);
  const [showAddReferralDialog, setShowAddReferralDialog] = useState(false);
  const [repairRecords, setRepairRecords] = useState(initialRepairRecords);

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

  const handleAddRepair = (vehicleId: number, repair: Omit<{ id: number; date: string; category: string; description: string; cost: number }, "id">) => {
    setRepairRecords((prev) => {
      const vehicleRepairs = prev[vehicleId] || [];
      const newId = vehicleRepairs.length > 0 ? Math.max(...vehicleRepairs.map(r => r.id)) + 1 : 1;
      return {
        ...prev,
        [vehicleId]: [...vehicleRepairs, { ...repair, id: newId }],
      };
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-slate-900 pb-20">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-blue-800 text-white p-6 sticky top-0 z-10 shadow-2xl border-b-4 border-blue-400">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="bg-white p-2 rounded-lg shadow-lg">
              <img src="/diamond-logo.png" alt="Diamond Logo" className="h-12 w-12" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-wide">Diamond GP - 管理者画面</h1>
              <p className="text-sm text-blue-100 font-medium">配送業務管理システム</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="text-white hover:bg-blue-700 border border-white/30 px-4 py-2 rounded-lg shadow-lg"
          >
            ログアウト
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4 sticky top-24 z-10 bg-gradient-to-r from-blue-700 to-blue-800 border-b-2 border-blue-400 shadow-xl">
          <TabsTrigger
            value="overview"
            className="text-sm font-semibold text-white data-[state=active]:bg-white data-[state=active]:text-blue-800 data-[state=active]:shadow-lg"
          >
            概要
          </TabsTrigger>
          <TabsTrigger
            value="reports"
            className="text-sm font-semibold text-white data-[state=active]:bg-white data-[state=active]:text-blue-800 data-[state=active]:shadow-lg"
          >
            日報
          </TabsTrigger>
          <TabsTrigger
            value="vehicles"
            className="text-sm font-semibold text-white data-[state=active]:bg-white data-[state=active]:text-blue-800 data-[state=active]:shadow-lg"
          >
            車両
          </TabsTrigger>
          <TabsTrigger
            value="staff"
            className="text-sm font-semibold text-white data-[state=active]:bg-white data-[state=active]:text-blue-800 data-[state=active]:shadow-lg"
          >
            スタッフ
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="p-6 space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 gap-4">
            <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none shadow-2xl">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <Users size={32} className="text-blue-100" />
                  <div>
                    <p className="text-sm text-blue-100">稼働中スタッフ</p>
                    <p className="text-3xl font-bold">3人</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-none shadow-2xl">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <FileText size={32} className="text-green-100" />
                  <div>
                    <p className="text-sm text-green-100">本日の配達</p>
                    <p className="text-3xl font-bold">176件</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Staff Performance Summary */}
          <div>
            <h3 className="font-bold text-xl text-white mb-4 flex items-center gap-2">
              <Users size={24} className="text-blue-400" />
              スタッフ実績サマリー
            </h3>
            <div className="space-y-3">
              {staffDeliveryData.map((staff) => (
                <div key={staff.id}>
                  <Card
                    className="bg-gradient-to-r from-white to-blue-50 border-2 border-blue-300 shadow-xl hover:shadow-2xl transition cursor-pointer"
                    onClick={() => toggleStaffExpand(staff.id)}
                  >
                    <CardContent className="pt-4">
                      <div className="flex justify-between items-center">
                        <div className="flex-1">
                          <p className="font-bold text-lg text-slate-800">{staff.name}</p>
                          <div className="flex gap-4 mt-2 text-xs">
                            <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded font-semibold">宅配便: {staff.parcel}件</span>
                            <span className="bg-green-100 text-green-800 px-2 py-1 rounded font-semibold">ポスト: {staff.post}件</span>
                            <span className="bg-orange-100 text-orange-800 px-2 py-1 rounded font-semibold">大型: {staff.large}件</span>
                          </div>
                          <p className="text-sm text-gray-600 mt-2">加入日: {staff.joinDate}</p>
                        </div>
                        {expandedStaff === staff.id ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Attendance Info */}
                  {expandedStaff === staff.id && (
                    <Card className="mt-2 bg-gradient-to-r from-blue-50 to-white border-2 border-blue-300 shadow-lg">
                      <CardContent className="pt-4">
                        <h4 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                          <Calendar size={18} className="text-blue-600" />
                          出勤情報
                        </h4>
                        <div className="space-y-2 text-sm">
                          <p><strong>出勤時刻:</strong> {staff.checkIn}</p>
                          <p><strong>稼働状況:</strong> <span className={`px-2 py-1 rounded text-xs font-semibold ${
                            staff.status === "稼働中" ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"
                          }`}>{staff.status}</span></p>
                          <p><strong>割当車両:</strong> {staff.assignedVehicle}</p>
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
            <h4 className="font-bold text-xl text-white mb-4">配達数推移</h4>
            <Card className="bg-white border-2 border-blue-300 shadow-2xl">
              <CardContent className="pt-4">
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={deliveryTrendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip contentStyle={{ backgroundColor: "#f8f9fa", border: "1px solid #ddd" }} />
                    <Legend />
                    <Line type="monotone" dataKey="田中太郎" stroke="#3b82f6" strokeWidth={3} />
                    <Line type="monotone" dataKey="佐藤花子" stroke="#10b981" strokeWidth={3} />
                    <Line type="monotone" dataKey="鈴木一郎" stroke="#f59e0b" strokeWidth={3} />
                    <Line type="monotone" dataKey="山田次郎" stroke="#8b5cf6" strokeWidth={3} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Reports Tab */}
        <TabsContent value="reports" className="p-6 space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-xl text-white flex items-center gap-2">
              <FileText size={24} className="text-blue-400" />
              日報管理
            </h3>
            <Button
              onClick={() => setShowReportHistoryDialog(true)}
              className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white shadow-xl"
            >
              <Calendar size={18} className="mr-2" />
              過去の日報履歴
            </Button>
          </div>

          <div className="space-y-3">
            {staffDeliveryData.map((staff) => (
              <div key={staff.id}>
                <Card
                  className="cursor-pointer hover:shadow-2xl transition border-l-4 border-l-blue-500 bg-gradient-to-r from-white to-blue-50 shadow-xl"
                  onClick={() => toggleReportExpand(staff.id)}
                >
                  <CardContent className="pt-4">
                    <div className="flex justify-between items-center">
                      <div className="flex-1">
                        <p className="font-bold text-lg text-slate-800">{staff.name}</p>
                        <p className="text-sm text-gray-600 mt-1">
                          宅配便: {staff.parcel}件 | ポスト投函: {staff.post}件 | 大型: {staff.large}件 | 合計: {staff.total}件
                        </p>
                      </div>
                      <Button size="sm" variant="outline" className="flex items-center gap-1 border-2 border-blue-400">
                        <Eye size={16} />
                        詳細
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Report Details */}
                {expandedReport === staff.id && (
                  <Card className="mt-2 bg-gradient-to-r from-blue-50 to-white border-2 border-blue-300 shadow-lg">
                    <CardContent className="pt-4 space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-gradient-to-br from-blue-100 to-blue-200 p-4 rounded-lg shadow-md">
                          <p className="text-xs text-gray-700 font-semibold">宅配便</p>
                          <p className="text-3xl font-bold text-blue-700">{staff.parcel}</p>
                        </div>
                        <div className="bg-gradient-to-br from-green-100 to-green-200 p-4 rounded-lg shadow-md">
                          <p className="text-xs text-gray-700 font-semibold">ポスト投函</p>
                          <p className="text-3xl font-bold text-green-700">{staff.post}</p>
                        </div>
                        <div className="bg-gradient-to-br from-orange-100 to-orange-200 p-4 rounded-lg shadow-md">
                          <p className="text-xs text-gray-700 font-semibold">大型荷物</p>
                          <p className="text-3xl font-bold text-orange-700">{staff.large}</p>
                        </div>
                        <div className="bg-gradient-to-br from-purple-100 to-purple-200 p-4 rounded-lg shadow-md">
                          <p className="text-xs text-gray-700 font-semibold">合計</p>
                          <p className="text-3xl font-bold text-purple-700">{staff.total}</p>
                        </div>
                      </div>
                      <Button className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-lg">
                        集計精算書を確認
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            ))}
          </div>

          {/* Delivery Trend Chart */}
          <div className="mt-6">
            <h4 className="font-bold text-xl text-white mb-4">配達数推移（スタッフ別）</h4>
            <Card className="bg-white border-2 border-blue-300 shadow-2xl">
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

          {/* Weekly and Monthly Trend Charts */}
          <div className="mt-6">
            <DeliveryTrendCharts />
          </div>
        </TabsContent>

        {/* Vehicles Tab */}
        <TabsContent value="vehicles" className="p-6 space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-xl text-white flex items-center gap-2">
              <Truck size={24} className="text-blue-400" />
              車両管理
            </h3>
            <Button
              onClick={() => setShowAddVehicleDialog(true)}
              className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white shadow-xl"
            >
              <Plus size={18} className="mr-2" />
              新規追加
            </Button>
          </div>

          <div className="space-y-3">
            {vehicleData.map((vehicle) => (
              <div key={vehicle.id}>
                <Card className={`border-l-4 ${
                  vehicle.status === "至急" ? "border-l-red-600" :
                  vehicle.status === "警告" ? "border-l-yellow-600" :
                  "border-l-green-600"
                } bg-gradient-to-r from-white to-blue-50 hover:shadow-2xl transition shadow-xl`}>
                  <CardContent className="pt-4">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <p className="font-bold text-lg text-slate-800">{vehicle.name}</p>
                        <p className="text-sm text-gray-600">{vehicle.plate}</p>
                        <p className="text-sm text-gray-600 mt-1">割当: <strong>{vehicle.assignedTo}</strong></p>
                      </div>
                      <span className={`px-3 py-1 rounded-lg text-xs font-bold shadow-md ${
                        vehicle.status === "至急" ? "bg-red-100 text-red-800" :
                        vehicle.status === "警告" ? "bg-yellow-100 text-yellow-800" :
                        "bg-green-100 text-green-800"
                      }`}>
                        {vehicle.status}
                      </span>
                    </div>
                    <div className="text-sm text-gray-700 space-y-1 mb-3 bg-gradient-to-r from-gray-50 to-blue-50 p-3 rounded-lg shadow-md">
                      <p><strong>車検:</strong> {vehicle.inspection}</p>
                      <p><strong>オイル:</strong> {vehicle.oil}</p>
                      <p><strong>修理回数:</strong> {vehicle.repairCount}回 | <strong>修理費用:</strong> ¥{vehicle.totalCost.toLocaleString()}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setEditingVehicle(editingVehicle === vehicle.id ? null : vehicle.id)}
                      className="w-full flex items-center justify-center gap-2 border-2 border-blue-400 hover:bg-blue-50"
                    >
                      {editingVehicle === vehicle.id ? <X size={16} /> : <Edit2 size={16} />}
                      {editingVehicle === vehicle.id ? "編集を閉じる" : "編集・書類確認"}
                    </Button>
                  </CardContent>
                </Card>

                {/* Vehicle Edit Panel */}
                {editingVehicle === vehicle.id && (
                  <Card className="mt-2 bg-gradient-to-r from-blue-50 to-white border-2 border-blue-300 shadow-lg">
                    <CardContent className="pt-4 space-y-3">
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-slate-700">車種</label>
                        <input type="text" defaultValue={vehicle.type} className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-slate-700">ナンバープレート</label>
                        <input type="text" defaultValue={vehicle.plate} className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-slate-700">車検期日</label>
                        <input type="date" defaultValue={vehicle.inspection} className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-slate-700">オイル交換期日</label>
                        <input type="date" defaultValue={vehicle.oil} className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-slate-700">割当スタッフ</label>
                        <select defaultValue={vehicle.assignedTo} className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm">
                          <option>未割当</option>
                          <option>田中太郎</option>
                          <option>佐藤花子</option>
                          <option>鈴木一郎</option>
                          <option>山田次郎</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-slate-700">修理回数</label>
                        <input type="number" defaultValue={vehicle.repairCount} className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-slate-700">修理費用合計</label>
                        <input type="number" defaultValue={vehicle.totalCost} className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-slate-700">車検証</label>
                        <input type="file" accept="image/*,application/pdf" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-slate-700">保険証書</label>
                        <input type="file" accept="image/*,application/pdf" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
                      </div>
                      <div className="flex gap-2">
                        <Button className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-lg" size="sm">
                          <Save size={16} className="mr-1" />
                          保存
                        </Button>
                        <Button
                          variant="outline"
                          className="flex-1 border-2 border-gray-400"
                          size="sm"
                          onClick={() => setEditingVehicle(null)}
                        >
                          キャンセル
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Repair Reception Component */}
                {editingVehicle === vehicle.id && (
                  <div className="mt-3">
                    <VehicleRepairReception
                      vehicleId={vehicle.id}
                      vehicleName={vehicle.name}
                      repairRecords={repairRecords[vehicle.id] || []}
                      onAddRepair={(repair) => handleAddRepair(vehicle.id, repair)}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </TabsContent>

        {/* Staff Tab */}
        <TabsContent value="staff" className="p-6 space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-xl text-white flex items-center gap-2">
              <Users size={24} className="text-blue-400" />
              スタッフ管理
            </h3>
            <Button
              onClick={() => setShowAddStaffDialog(true)}
              className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white shadow-xl"
            >
              <Plus size={18} className="mr-2" />
              新規追加
            </Button>
          </div>

          <div className="space-y-3">
            {staffDeliveryData.map((staff) => (
              <div key={staff.id}>
                <Card className="border-l-4 border-l-blue-500 bg-gradient-to-r from-white to-blue-50 hover:shadow-2xl transition shadow-xl">
                  <CardContent className="pt-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-bold text-lg text-slate-800">{staff.name}</p>
                        <p className="text-sm text-gray-600">割当車両: {staff.assignedVehicle}</p>
                        <p className="text-sm text-gray-600">加入日: {staff.joinDate}</p>
                        <p className="text-sm text-gray-600">担当エリア: 中川区</p>
                        <p className="text-sm text-gray-600">振込先: 三菱UFJ銀行 名古屋支店 1234567</p>
                        <p className="text-sm text-gray-600">連絡先: 090-1234-5678</p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingStaff(editingStaff === staff.id ? null : staff.id)}
                        className="flex items-center gap-1 border-2 border-blue-400 hover:bg-blue-50"
                      >
                        {editingStaff === staff.id ? <X size={16} /> : <Edit2 size={16} />}
                        {editingStaff === staff.id ? "閉じる" : "編集"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Staff Edit Panel */}
                {editingStaff === staff.id && (
                  <Card className="mt-2 bg-gradient-to-r from-blue-50 to-white border-2 border-blue-300 shadow-lg">
                    <CardContent className="pt-4 space-y-3">
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-slate-700">プロフィール画像</label>
                        <input type="file" accept="image/*" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-slate-700">スタッフID</label>
                        <input type="text" placeholder="例: admin123" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-slate-700">氏名</label>
                        <input type="text" defaultValue={staff.name} className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-slate-700">電話番号</label>
                        <input type="tel" placeholder="09012345678" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-slate-700">住所</label>
                        <input type="text" placeholder="愛知県名古屋市..." className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-slate-700">振込先</label>
                        <input type="text" placeholder="銀行名・支店名・口座番号" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-slate-700">加入日</label>
                        <input type="date" defaultValue={staff.joinDate} className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
                      </div>
                      
                      {/* Size-based pricing */}
                      <div className="bg-white p-3 rounded-lg border-2 border-blue-300 shadow-md">
                        <p className="font-semibold text-sm text-slate-700 mb-2">単価（配達種別別）</p>
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <label className="text-xs text-gray-700 w-24 font-semibold">宅配便:</label>
                            <input type="number" placeholder="1000" className="flex-1 border-2 border-blue-300 rounded-lg px-2 py-1 text-sm" />
                            <span className="text-xs text-gray-600">円/件</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="text-xs text-gray-700 w-24 font-semibold">ポスト投函:</label>
                            <input type="number" placeholder="500" className="flex-1 border-2 border-blue-300 rounded-lg px-2 py-1 text-sm" />
                            <span className="text-xs text-gray-600">円/件</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="text-xs text-gray-700 w-24 font-semibold">大型荷物:</label>
                            <input type="number" placeholder="2000" className="flex-1 border-2 border-blue-300 rounded-lg px-2 py-1 text-sm" />
                            <span className="text-xs text-gray-600">円/件</span>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold mb-1 text-slate-700">割当車両</label>
                        <select defaultValue={staff.assignedVehicle} className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm">
                          <option>未割当</option>
                          <option>軽トラック1</option>
                          <option>軽トラック2</option>
                          <option>軽トラック3</option>
                        </select>
                      </div>

                      <div className="flex gap-2">
                        <Button className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-lg" size="sm">
                          <Save size={16} className="mr-1" />
                          保存
                        </Button>
                        <Button
                          variant="outline"
                          className="flex-1 border-2 border-gray-400"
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
            <h4 className="font-bold text-xl text-white mb-4">人材紹介ツリー</h4>
            <Card className="bg-gradient-to-r from-white to-blue-50 border-2 border-blue-300 shadow-2xl">
              <CardContent className="pt-4">
                <div className="text-sm space-y-3">
                  <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-lg border-l-4 border-l-blue-600 shadow-md">
                    <p className="font-bold text-slate-800">
                      👤 田中太郎 (紹介者)
                    </p>
                    <div className="ml-4 pl-4 border-l-2 border-blue-300 mt-2 space-y-1">
                      <p className="text-gray-700">└ 山田太郎 (被紹介者)</p>
                      <p className="text-gray-700">└ 鈴木花子 (被紹介者)</p>
                    </div>
                  </div>
                  <div className="bg-gradient-to-r from-green-50 to-green-100 p-4 rounded-lg border-l-4 border-l-green-600 shadow-md">
                    <p className="font-bold text-slate-800">
                      👤 佐藤花子 (紹介者)
                    </p>
                    <div className="ml-4 pl-4 border-l-2 border-green-300 mt-2">
                      <p className="text-gray-700">└ 渡辺太郎 (被紹介者)</p>
                    </div>
                  </div>
                </div>
                <Button 
                  className="w-full mt-4 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-lg"
                  onClick={() => setShowAddReferralDialog(true)}
                >
                  <Plus size={18} className="mr-2" />
                  紹介関係を追加
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Add Vehicle Dialog */}
      <Dialog open={showAddVehicleDialog} onOpenChange={setShowAddVehicleDialog}>
        <DialogContent className="bg-white max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-slate-800">車両を新規追加</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 mt-4">
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">車両名</label>
              <input type="text" placeholder="例: 軽トラック4" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">車種</label>
              <input type="text" placeholder="例: 軽トラック" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">ナンバープレート</label>
              <input type="text" placeholder="例: 愛知◎12347" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">車検期日</label>
              <input type="date" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">オイル交換期日</label>
              <input type="date" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">割当スタッフ</label>
              <select className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm">
                <option>未割当</option>
                <option>田中太郎</option>
                <option>佐藤花子</option>
                <option>鈴木一郎</option>
                <option>山田次郎</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">車検証</label>
              <input type="file" accept="image/*,application/pdf" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">保険証書</label>
              <input type="file" accept="image/*,application/pdf" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <Button
              className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 shadow-lg"
              onClick={() => {
                alert("車両が追加されました");
                setShowAddVehicleDialog(false);
              }}
            >
              <Plus size={18} className="mr-2" />
              追加
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Staff Dialog */}
      <Dialog open={showAddStaffDialog} onOpenChange={setShowAddStaffDialog}>
        <DialogContent className="bg-white max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-slate-800">スタッフを新規追加</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 mt-4">
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">スタッフID（ログイン用）</label>
              <input type="text" placeholder="例: admin123" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">電話番号（ログイン用）</label>
              <input type="tel" placeholder="例: 09012345678" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">氏名</label>
              <input type="text" placeholder="例: 山田太郎" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">住所</label>
              <input type="text" placeholder="愛知県名古屋市..." className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">振込先</label>
              <input type="text" placeholder="銀行名・支店名・口座番号" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">加入日</label>
              <input type="date" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">出向先企業</label>
              <input type="text" placeholder="例: ヤマト運輸" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
            </div>

            {/* Size-based pricing */}
            <div className="bg-white p-3 rounded-lg border-2 border-blue-300 shadow-md">
              <p className="font-semibold text-sm text-slate-700 mb-2">単価（配達種別別）</p>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <label className="text-xs text-gray-700 w-24 font-semibold">宅配便:</label>
                  <input type="number" placeholder="1000" className="flex-1 border-2 border-blue-300 rounded-lg px-2 py-1 text-sm" />
                  <span className="text-xs text-gray-600">円/件</span>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-gray-700 w-24 font-semibold">ポスト投函:</label>
                  <input type="number" placeholder="500" className="flex-1 border-2 border-blue-300 rounded-lg px-2 py-1 text-sm" />
                  <span className="text-xs text-gray-600">円/件</span>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-gray-700 w-24 font-semibold">大型荷物:</label>
                  <input type="number" placeholder="2000" className="flex-1 border-2 border-blue-300 rounded-lg px-2 py-1 text-sm" />
                  <span className="text-xs text-gray-600">円/件</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">リース代</label>
              <input type="number" placeholder="例: 30000" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">ロイヤリティ</label>
              <input type="number" placeholder="例: 5000" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">割当車両</label>
              <select className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm">
                <option>未割当</option>
                <option>軽トラック1</option>
                <option>軽トラック2</option>
                <option>軽トラック3</option>
              </select>
            </div>
            <Button
              className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 shadow-lg"
              onClick={() => {
                alert("スタッフが追加されました");
                setShowAddStaffDialog(false);
              }}
            >
              <Plus size={18} className="mr-2" />
              追加
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Report History Dialog */}
      <Dialog open={showReportHistoryDialog} onOpenChange={setShowReportHistoryDialog}>
        <DialogContent className="bg-white max-h-[80vh] overflow-y-auto max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-slate-800">過去の日報履歴</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 mt-4">
            {dailyReportsHistory.map((report) => (
              <Card key={report.id} className="bg-gradient-to-r from-white to-blue-50 border-2 border-blue-300 shadow-md">
                <CardContent className="pt-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="font-bold text-slate-800">{report.staffName}</p>
                      <p className="text-xs text-gray-600">{report.date} | {report.area}</p>
                    </div>
                    <span className="text-sm font-semibold text-blue-600">合計: {report.total}件</span>
                  </div>
                  <div className="flex gap-2 text-xs mt-2">
                    <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded">宅配便: {report.parcel}件</span>
                    <span className="bg-green-100 text-green-800 px-2 py-1 rounded">ポスト: {report.post}件</span>
                    <span className="bg-orange-100 text-orange-800 px-2 py-1 rounded">大型: {report.large}件</span>
                  </div>
                  <p className="text-xs text-gray-600 mt-2">
                    <strong>トラブル:</strong> {report.trouble}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Referral Dialog */}
      <Dialog open={showAddReferralDialog} onOpenChange={setShowAddReferralDialog}>
        <DialogContent className="bg-white max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-slate-800">紹介関係を追加</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 mt-4">
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">紹介者（既存スタッフ）</label>
              <select className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm">
                <option>選択してください</option>
                <option>田中太郎</option>
                <option>佐藤花子</option>
                <option>鈴木一郎</option>
                <option>山田次郎</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">被紹介者（新規または既存スタッフ）</label>
              <input type="text" placeholder="例: 渡辺太郎" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">紹介日</label>
              <input type="date" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">備考</label>
              <textarea placeholder="紹介に関する追加情報" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" rows={3} />
            </div>
            <Button
              className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 shadow-lg"
              onClick={() => {
                alert("紹介関係が追加されました");
                setShowAddReferralDialog(false);
              }}
            >
              <Plus size={18} className="mr-2" />
              追加
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
