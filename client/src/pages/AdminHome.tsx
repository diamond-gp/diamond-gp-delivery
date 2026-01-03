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
import { trpc } from "@/lib/trpc";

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
  const [showEditReferralDialog, setShowEditReferralDialog] = useState(false);
  const [editingReferral, setEditingReferral] = useState<{ staffId: number; currentReferrerId: number | null } | null>(null);
  const [showSettlementImageDialog, setShowSettlementImageDialog] = useState(false);
  const [selectedSettlementImage, setSelectedSettlementImage] = useState<string | null>(null);
  const [newStaffForm, setNewStaffForm] = useState({
    staffId: '',
    phoneNumber: '',
    name: '',
    address: '',
    bankInfo: '',
    joinDate: '',
    dispatchCompany: '',
    priceParcel: 0,
    pricePost: 0,
    priceLarge: 0,
    monthlyLease: 0,
    royalty: 0,
    assignedVehicleId: null as number | null
  });
  const [newVehicleForm, setNewVehicleForm] = useState({
    vehicleType: '',
    licensePlate: '',
    inspectionDueDate: '',
    oilChangeDueDate: '',
    assignedStaffId: null as number | null,
  });
  const [newReferralForm, setNewReferralForm] = useState({
    referrerId: null as number | null,
    referredStaffId: null as number | null,
  });
  const [adminIdForm, setAdminIdForm] = useState({
    currentAdminId: 'admin123',
    newAdminId: '',
    currentPassword: '',
  });
  const [passwordForm, setPasswordForm] = useState({
    adminId: 'admin123',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // tRPC queries
  const { data: staffs = [], refetch: refetchStaffs } = trpc.staff.getAll.useQuery(undefined, { refetchInterval: 5000 });
  const { data: vehicles = [], refetch: refetchVehicles } = trpc.vehicle.getAll.useQuery(undefined, { refetchInterval: 5000 });
  const { data: dailyReports = [], refetch: refetchReports } = trpc.dailyReport.getAll.useQuery(undefined, {
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    refetchInterval: 5000,
  });
  const { data: attendanceRecords = [] } = trpc.attendance.getAll.useQuery(undefined, { refetchInterval: 5000 });
  
  // tRPC mutations
  const addStaffMutation = trpc.staff.add.useMutation({
    onSuccess: () => refetchStaffs(),
  });
  const addVehicleMutation = trpc.vehicle.add.useMutation({
    onSuccess: () => refetchVehicles(),
  });
  const updateStaffMutation = trpc.staff.update.useMutation({
    onSuccess: () => refetchStaffs(),
  });
  const updateVehicleMutation = trpc.vehicle.update.useMutation({
    onSuccess: () => refetchVehicles(),
  });
  const deleteStaffMutation = trpc.staff.delete.useMutation({
    onSuccess: () => refetchStaffs(),
  });
  const deleteVehicleMutation = trpc.vehicle.delete.useMutation({
    onSuccess: () => refetchVehicles(),
  });
  const updateAdminIdMutation = trpc.admin.updateAdminId.useMutation();
  const updatePasswordMutation = trpc.admin.updatePassword.useMutation();
  const deleteReportMutation = trpc.dailyReport.delete.useMutation({
    onSuccess: () => refetchReports(),
  });
  
  const [repairRecords, setRepairRecords] = useState<Record<number, Array<{ id: number; date: string; category: string; description: string; cost: number }>>>({})

  // Transform database data to display format
  const staffDeliveryData = staffs.map(staff => {
    // Get today's report for this staff
    const todayDate = new Date();
    const todayString = todayDate.toISOString().split('T')[0]; // YYYY-MM-DD format
    
    const todayReport = dailyReports.find(r => {
      if (r.staffId !== staff.id) return false;
      const reportDate = r.reportDate instanceof Date ? r.reportDate.toISOString().split('T')[0] : r.reportDate;
      return reportDate === todayString;
    });
    const latestReport = todayReport;
    
    const largeCount = (latestReport?.largeItem160 || 0) + (latestReport?.largeItem170 || 0) + (latestReport?.largeItem180 || 0) + (latestReport?.largeItem200 || 0);
    const cashOnDeliveryCount = latestReport?.cashOnDelivery || 0;
    
    // Get today's attendance record
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayAttendance = attendanceRecords.find(a => {
      if (!a.attendanceDate) return false;
      const attendanceDate = a.attendanceDate instanceof Date ? a.attendanceDate : new Date(a.attendanceDate);
      attendanceDate.setHours(0, 0, 0, 0);
      return a.staffId === staff.id && attendanceDate.getTime() === today.getTime();
    });
    
    let checkInStatus = "未出勤";
    if (todayAttendance && todayAttendance.checkInTime) {
      const checkInTime = todayAttendance.checkInTime instanceof Date ? todayAttendance.checkInTime : new Date(todayAttendance.checkInTime);
      checkInStatus = `${checkInTime.getHours()}:${String(checkInTime.getMinutes()).padStart(2, '0')}`;
    }
    
    return {
      id: staff.id,
      name: staff.staffId, // Use staffId as display name
      parcel: latestReport?.parcelCount || 0,
      post: latestReport?.postCount || 0,
      large: largeCount,
      total: (latestReport?.parcelCount || 0) + (latestReport?.postCount || 0) + largeCount + cashOnDeliveryCount,
      checkIn: checkInStatus,
      status: staff.status === "active" ? "稼働中" : "未稼働",
      assignedVehicle: staff.assignedVehicleId ? `車両${staff.assignedVehicleId}` : "未割当",
      joinDate: staff.joinDate || "",
      staffId: staff.staffId,
      phoneNumber: staff.phoneNumber,
      assignedAreaId: staff.assignedAreaId,
      bankName: staff.bankName,
      accountNumber: staff.accountNumber,
      profileImageUrl: staff.profileImageUrl,
      accountHolder: staff.accountHolder,
    };
  });

  const vehicleData = vehicles.map(vehicle => ({
    id: vehicle.id,
    name: `車両${vehicle.id}`,
    plate: vehicle.licensePlate,
    type: vehicle.vehicleType,
    assignedTo: vehicle.assignedStaffId ? `スタッフ${vehicle.assignedStaffId}` : "未割当",
    inspection: vehicle.inspectionDueDate instanceof Date ? vehicle.inspectionDueDate.toISOString().split('T')[0] : vehicle.inspectionDueDate,
    oil: vehicle.oilChangeDueDate instanceof Date ? vehicle.oilChangeDueDate.toISOString().split('T')[0] : vehicle.oilChangeDueDate,
    status: vehicle.status === "available" ? "正常" : vehicle.status === "maintenance" ? "修理中" : "使用不可",
    repairCount: vehicle.repairCount || 0,
    totalCost: Number(vehicle.totalRepairCost) || 0,
  }));

  const dailyReportsHistory = dailyReports.map(report => {
    const staff = staffs.find(s => s.id === report.staffId);
    const largeCount = (report.largeItem160 || 0) + (report.largeItem170 || 0) + (report.largeItem180 || 0) + (report.largeItem200 || 0);
    return {
      id: report.id,
      staffName: staff?.staffId || "不明",
      date: report.reportDate instanceof Date ? report.reportDate.toISOString().split('T')[0] : report.reportDate,
      parcel: report.parcelCount || 0,
      post: report.postCount || 0,
      large: largeCount,
      total: (report.parcelCount || 0) + (report.postCount || 0) + largeCount,
      area: report.assignedArea || "不明",
      trouble: report.troubleReport || "なし",
    };
  });

  // Generate delivery trend data from dailyReports
  const deliveryTrendData = (() => {
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return date.toISOString().split('T')[0];
    });

    return last7Days.map(date => {
      const dayReports = dailyReports.filter(r => {
        const reportDate = r.reportDate instanceof Date ? r.reportDate.toISOString().split('T')[0] : r.reportDate;
        return reportDate === date;
      });
      const result: any = { date: new Date(date).toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' }) };
      
      staffs.forEach(staff => {
        const staffReport = dayReports.find(r => r.staffId === staff.id);
        if (staffReport) {
          const largeCount = (staffReport.largeItem160 || 0) + (staffReport.largeItem170 || 0) + (staffReport.largeItem180 || 0) + (staffReport.largeItem200 || 0);
          const cashOnDeliveryCount = staffReport.cashOnDelivery || 0;
          result[staff.staffId] = (staffReport.parcelCount || 0) + (staffReport.postCount || 0) + largeCount + cashOnDeliveryCount;
        } else {
          result[staff.staffId] = 0;
        }
      });
      
      return result;
    });
  })();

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
        <TabsList className="grid w-full grid-cols-5 sticky top-24 z-10 bg-gradient-to-r from-blue-700 to-blue-800 border-b-2 border-blue-400 shadow-xl">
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
          <TabsTrigger
            value="settings"
            className="text-sm font-semibold text-white data-[state=active]:bg-white data-[state=active]:text-blue-800 data-[state=active]:shadow-lg"
          >
            設定
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="p-6 space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 gap-4">
            <Card 
              className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none shadow-2xl cursor-pointer hover:shadow-3xl transition-all group"
              onClick={() => {
                const activeStaffs = staffs.filter(s => s.status === 'active');
                const staffNames = activeStaffs.map(s => s.accountHolder || s.staffId).join('\n');
                alert(`稼働中スタッフ:\n${staffNames}`);
              }}
              title={staffs.filter(s => s.status === 'active').map(s => s.accountHolder || s.staffId).join(', ')}
            >
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <Users size={32} className="text-blue-100 group-hover:scale-110 transition-transform" />
                  <div>
                    <p className="text-sm text-blue-100">稼働中スタッフ</p>
                    <p className="text-3xl font-bold">{staffs.filter(s => s.status === 'active').length}人</p>
                    <p className="text-xs text-blue-100 mt-1 opacity-75 group-hover:opacity-100">クリックで詳細表示</p>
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
                    <p className="text-3xl font-bold">{staffDeliveryData.reduce((sum, staff) => sum + staff.total, 0)}件</p>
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
                          <p className="text-sm text-gray-600 mt-2">加入日: {staff.joinDate instanceof Date ? staff.joinDate.toISOString().split('T')[0] : staff.joinDate || '未設定'}</p>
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
                    {staffs.map((staff, index) => {
                      const colors = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444", "#ec4899"];
                      return (
                        <Line
                          key={staff.id}
                          type="monotone"
                          dataKey={staff.staffId}
                          stroke={colors[index % colors.length]}
                          strokeWidth={3}
                        />
                      );
                    })}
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
                      <Button 
                        className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-lg"
                        onClick={(e) => {
                          e.stopPropagation();
                          const latestReport = dailyReports
                            .filter(r => r.staffId === staff.id)
                            .sort((a, b) => {
                              const dateA = a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt);
                              const dateB = b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt);
                              return dateB.getTime() - dateA.getTime();
                            })[0];
                          
                          if (latestReport?.settlementImageUrl) {
                            setSelectedSettlementImage(latestReport.settlementImageUrl);
                            setShowSettlementImageDialog(true);
                          } else {
                            alert('集計精算書が登録されていません。');
                          }
                        }}
                      >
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
                    {staffs.map((staff, index) => {
                      const colors = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444", "#ec4899"];
                      return (
                        <Bar
                          key={staff.id}
                          dataKey={staff.staffId}
                          fill={colors[index % colors.length]}
                        />
                      );
                    })}
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Weekly and Monthly Trend Charts */}
          <div className="mt-6">
            <DeliveryTrendCharts />
          </div>

          {/* Daily Reports History Table */}
          <div className="mt-6">
            <h4 className="font-bold text-xl text-white mb-4">日報履歴（表形式）</h4>
            <Card className="bg-white border-2 border-blue-300 shadow-2xl">
              <CardContent className="pt-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gradient-to-r from-blue-600 to-blue-700 text-white">
                        <th className="px-4 py-3 text-left font-semibold">日付</th>
                        <th className="px-4 py-3 text-left font-semibold">スタッフ</th>
                        <th className="px-4 py-3 text-left font-semibold">担当エリア</th>
                        <th className="px-4 py-3 text-right font-semibold">宅配便</th>
                        <th className="px-4 py-3 text-right font-semibold">ポスト</th>
                        <th className="px-4 py-3 text-right font-semibold">160サイズ</th>
                        <th className="px-4 py-3 text-right font-semibold">170サイズ</th>
                        <th className="px-4 py-3 text-right font-semibold">180サイズ</th>
                        <th className="px-4 py-3 text-right font-semibold">200サイズ</th>
                        <th className="px-4 py-3 text-right font-semibold">合計</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dailyReports
                        .sort((a, b) => {
                          const dateA = a.reportDate instanceof Date ? a.reportDate : new Date(a.reportDate);
                          const dateB = b.reportDate instanceof Date ? b.reportDate : new Date(b.reportDate);
                          return dateB.getTime() - dateA.getTime();
                        })
                        .map((report, index) => {
                          const staff = staffs.find(s => s.id === report.staffId);
                          const reportDate = report.reportDate instanceof Date ? report.reportDate : new Date(report.reportDate);
                          const largeTotal = (report.largeItem160 || 0) + (report.largeItem170 || 0) + (report.largeItem180 || 0) + (report.largeItem200 || 0);
                          const total = (report.parcelCount || 0) + (report.postCount || 0) + largeTotal;
                          
                          return (
                            <tr key={report.id} className={index % 2 === 0 ? 'bg-blue-50' : 'bg-white'}>
                              <td className="px-4 py-3 border-b border-gray-200">
                                {reportDate.toLocaleDateString('ja-JP', { year: 'numeric', month: '2-digit', day: '2-digit' })}
                              </td>
                              <td className="px-4 py-3 border-b border-gray-200 font-semibold text-blue-700">
                                {staff?.accountHolder || staff?.staffId || '不明'}
                              </td>
                              <td className="px-4 py-3 border-b border-gray-200">
                                {report.assignedArea || '-'}
                              </td>
                              <td className="px-4 py-3 border-b border-gray-200 text-right">
                                {report.parcelCount || 0}
                              </td>
                              <td className="px-4 py-3 border-b border-gray-200 text-right">
                                {report.postCount || 0}
                              </td>
                              <td className="px-4 py-3 border-b border-gray-200 text-right">
                                {report.largeItem160 || 0}
                              </td>
                              <td className="px-4 py-3 border-b border-gray-200 text-right">
                                {report.largeItem170 || 0}
                              </td>
                              <td className="px-4 py-3 border-b border-gray-200 text-right">
                                {report.largeItem180 || 0}
                              </td>
                              <td className="px-4 py-3 border-b border-gray-200 text-right">
                                {report.largeItem200 || 0}
                              </td>
                              <td className="px-4 py-3 border-b border-gray-200 text-right font-bold text-purple-700">
                                {total}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                  {dailyReports.length === 0 && (
                    <p className="text-center text-gray-500 py-8">日報データがありません</p>
                  )}
                </div>
              </CardContent>
            </Card>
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
                          {staffs.map(staff => (
                            <option key={staff.id} value={staff.id}>
                              {staff.accountHolder || staff.staffId}
                            </option>
                          ))}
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
                        <Button
                          variant="outline"
                          className="flex-1 border-2 border-red-400 text-red-600 hover:bg-red-50"
                          size="sm"
                          onClick={async () => {
                            if (window.confirm('本当にこの車両を削除しますか？')) {
                              try {
                                await deleteVehicleMutation.mutateAsync({ id: vehicle.id });
                                alert('車両が削除されました');
                                setEditingVehicle(null);
                              } catch (error) {
                                console.error('Failed to delete vehicle:', error);
                                alert('車両の削除に失敗しました');
                              }
                            }
                          }}
                        >
                          削除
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
                      <div className="flex items-center gap-4">
                        {/* Profile Image */}
                        <div className="flex-shrink-0">
                          {staff.profileImageUrl ? (
                            <img
                              src={staff.profileImageUrl}
                              alt={staff.name}
                              className="w-16 h-16 rounded-full object-cover border-2 border-blue-300"
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white font-bold text-xl border-2 border-blue-300">
                              {(staff.accountHolder || staff.name || '?').charAt(0)}
                            </div>
                          )}
                        </div>
                        {/* Staff Info */}
                        <div>
                          <p className="font-bold text-lg text-slate-800">{staff.name}</p>
                          <p className="text-sm text-gray-600">割当車両: {staff.assignedVehicle}</p>
                          <p className="text-sm text-gray-600">加入日: {staff.joinDate instanceof Date ? staff.joinDate.toISOString().split('T')[0] : staff.joinDate || '未設定'}</p>
                          <p className="text-sm text-gray-600">担当エリア: 中川区</p>
                          <p className="text-sm text-gray-600">振込先: 三菱UFJ銀行 名古屋支店 1234567</p>
                          <p className="text-sm text-gray-600">連絡先: 090-1234-5678</p>
                        </div>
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
                        <input type="date" defaultValue={staff.joinDate instanceof Date ? staff.joinDate.toISOString().split('T')[0] : staff.joinDate || ''} className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" />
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
                        <Button
                          variant="destructive"
                          className="flex-1 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 shadow-lg"
                          size="sm"
                          onClick={() => {
                            if (window.confirm(`本当にスタッフ「${staff.name}」を削除しますか？`)) {
                              deleteStaffMutation.mutate({ id: staff.id });
                              setEditingStaff(null);
                            }
                          }}
                        >
                          削除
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
                  {(() => {
                    // Build referral tree from staffs data
                    const referrers = staffs.filter(s => 
                      staffs.some(other => other.referrerId === s.id)
                    );
                    
                    if (referrers.length === 0) {
                      return (
                        <p className="text-gray-500 text-center py-4">
                          紹介関係のデータがありません
                        </p>
                      );
                    }
                    
                    const colors = [
                      { bg: "from-blue-50 to-blue-100", border: "border-l-blue-600", line: "border-blue-300" },
                      { bg: "from-green-50 to-green-100", border: "border-l-green-600", line: "border-green-300" },
                      { bg: "from-purple-50 to-purple-100", border: "border-l-purple-600", line: "border-purple-300" },
                      { bg: "from-orange-50 to-orange-100", border: "border-l-orange-600", line: "border-orange-300" },
                    ];
                    
                    // Calculate days since join date
                    const getDaysSinceJoin = (joinDate: string | Date | null) => {
                      if (!joinDate) return null;
                      const join = new Date(joinDate);
                      const today = new Date();
                      const diffTime = Math.abs(today.getTime() - join.getTime());
                      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                      return diffDays;
                    };
                    
                    return referrers.map((referrer, index) => {
                      const referees = staffs.filter(s => s.referrerId === referrer.id);
                      const colorSet = colors[index % colors.length];
                      const referrerDays = getDaysSinceJoin(referrer.joinDate);
                      const isReferrerActive = referrer.status === "active";
                      
                      return (
                        <div key={referrer.id} className={`bg-gradient-to-r ${colorSet.bg} p-4 rounded-lg border-l-4 ${colorSet.border} shadow-md transition-opacity ${isReferrerActive ? 'opacity-100' : 'opacity-50'}`}>
                          <div className="flex justify-between items-center">
                            <div>
                              <p className="font-bold text-slate-800">
                                👤 {referrer.accountHolder || referrer.staffId} (紹介者)
                              </p>
                              {referrerDays !== null && (
                                <p className="text-xs text-gray-600 mt-1">
                                  在籍期間: {referrerDays}日 ({Math.floor(referrerDays / 30)}ヶ月)
                                </p>
                              )}
                              <p className="text-xs text-gray-600 mt-1">
                                紹介人数: {referees.length}人
                              </p>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-xs"
                                onClick={() => {
                                  setEditingReferral({ staffId: referrer.id, currentReferrerId: referrer.referrerId || null });
                                  setShowEditReferralDialog(true);
                                }}
                              >
                                <Edit2 size={14} />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-xs text-red-600 hover:bg-red-50"
                                onClick={async () => {
                                  if (confirm(`${referrer.accountHolder || referrer.staffId}の紹介関係を削除しますか？`)) {
                                    try {
                                      await updateStaffMutation.mutateAsync({
                                        id: referrer.id,
                                        referrerId: null,
                                      });
                                      alert('紹介関係を削除しました');
                                    } catch (error) {
                                      alert('削除に失敗しました');
                                    }
                                  }
                                }}
                              >
                                <X size={14} />
                              </Button>
                            </div>
                          </div>
                          {referees.length > 0 && (
                            <div className={`ml-4 pl-4 border-l-2 ${colorSet.line} mt-3 space-y-2`}>
                              {referees.map(referee => {
                                const refereeDays = getDaysSinceJoin(referee.joinDate);
                                const isRefereeActive = referee.status === "active";
                                return (
                                  <div key={referee.id} className={`bg-white/50 p-2 rounded transition-opacity ${isRefereeActive ? 'opacity-100' : 'opacity-50'}`}>
                                    <div className="flex justify-between items-center">
                                      <div>
                                        <p className="text-gray-700 font-semibold">
                                          └ {referee.accountHolder || referee.staffId} (被紹介者)
                                        </p>
                                        {refereeDays !== null && (
                                          <p className="text-xs text-gray-600 ml-4 mt-1">
                                            在籍期間: {refereeDays}日 ({Math.floor(refereeDays / 30)}ヶ月)
                                          </p>
                                        )}
                                      </div>
                                      <div className="flex gap-2">
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          className="h-7 px-2 text-xs"
                                          onClick={() => {
                                            setEditingReferral({ staffId: referee.id, currentReferrerId: referee.referrerId || null });
                                            setShowEditReferralDialog(true);
                                          }}
                                        >
                                          <Edit2 size={14} />
                                        </Button>
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          className="h-7 px-2 text-xs text-red-600 hover:bg-red-50"
                                          onClick={async () => {
                                            if (confirm(`${referee.accountHolder || referee.staffId}の紹介関係を削除しますか？`)) {
                                              try {
                                                await updateStaffMutation.mutateAsync({
                                                  id: referee.id,
                                                  referrerId: null,
                                                });
                                                alert('紹介関係を削除しました');
                                              } catch (error) {
                                                alert('削除に失敗しました');
                                              }
                                            }
                                          }}
                                        >
                                          <X size={14} />
                                        </Button>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    });
                  })()}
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

        {/* Settings Tab */}
        <TabsContent value="settings" className="p-6 space-y-6">
          <Card className="bg-gradient-to-br from-slate-800 to-slate-900 border-2 border-blue-400 shadow-2xl">
            <CardHeader>
              <CardTitle className="text-2xl font-bold text-white flex items-center gap-2">
                🔒 アカウント設定
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* ログインID変更セクション */}
              <div className="bg-slate-700/50 p-6 rounded-xl border-2 border-blue-300/30 shadow-lg">
                <h3 className="text-lg font-bold text-white mb-4">ログインID変更</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold mb-2 text-slate-300">現在のログインID</label>
                    <input 
                      type="text" 
                      className="w-full border-2 border-blue-300 rounded-lg px-4 py-2 text-sm bg-slate-600 text-white" 
                      value={adminIdForm.currentAdminId} 
                      disabled 
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-2 text-slate-300">新しいログインID</label>
                    <input 
                      type="text" 
                      placeholder="例: Admin002" 
                      className="w-full border-2 border-blue-300 rounded-lg px-4 py-2 text-sm bg-slate-800 text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/50" 
                      value={adminIdForm.newAdminId}
                      onChange={(e) => setAdminIdForm({...adminIdForm, newAdminId: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-2 text-slate-300">現在のパスワード（確認用）</label>
                    <input 
                      type="password" 
                      placeholder="現在のパスワードを入力" 
                      className="w-full border-2 border-blue-300 rounded-lg px-4 py-2 text-sm bg-slate-800 text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/50" 
                      value={adminIdForm.currentPassword}
                      onChange={(e) => setAdminIdForm({...adminIdForm, currentPassword: e.target.value})}
                    />
                  </div>
                  <Button 
                    className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-lg"
                    onClick={async () => {
                      if (!adminIdForm.newAdminId) {
                        alert('新しいログインIDを入力してください');
                        return;
                      }
                      if (!adminIdForm.currentPassword) {
                        alert('現在のパスワードを入力してください');
                        return;
                      }
                      try {
                        await updateAdminIdMutation.mutateAsync(adminIdForm);
                        alert('ログインIDを変更しました。次回から新しいIDでログインしてください。');
                        setAdminIdForm({
                          currentAdminId: adminIdForm.newAdminId,
                          newAdminId: '',
                          currentPassword: '',
                        });
                      } catch (error: any) {
                        alert(error.message || 'ログインIDの変更に失敗しました');
                      }
                    }}
                  >
                    <Save size={18} className="mr-2" />
                    ログインIDを変更
                  </Button>
                </div>
              </div>

              {/* パスワード変更セクション */}
              <div className="bg-slate-700/50 p-6 rounded-xl border-2 border-blue-300/30 shadow-lg">
                <h3 className="text-lg font-bold text-white mb-4">パスワード変更</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold mb-2 text-slate-300">現在のパスワード</label>
                    <input 
                      type="password" 
                      placeholder="現在のパスワードを入力" 
                      className="w-full border-2 border-blue-300 rounded-lg px-4 py-2 text-sm bg-slate-800 text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/50" 
                      value={passwordForm.currentPassword}
                      onChange={(e) => setPasswordForm({...passwordForm, currentPassword: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-2 text-slate-300">新しいパスワード</label>
                    <input 
                      type="password" 
                      placeholder="新しいパスワードを入力" 
                      className="w-full border-2 border-blue-300 rounded-lg px-4 py-2 text-sm bg-slate-800 text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/50" 
                      value={passwordForm.newPassword}
                      onChange={(e) => setPasswordForm({...passwordForm, newPassword: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-2 text-slate-300">新しいパスワード（確認用）</label>
                    <input 
                      type="password" 
                      placeholder="新しいパスワードを再入力" 
                      className="w-full border-2 border-blue-300 rounded-lg px-4 py-2 text-sm bg-slate-800 text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/50" 
                      value={passwordForm.confirmPassword}
                      onChange={(e) => setPasswordForm({...passwordForm, confirmPassword: e.target.value})}
                    />
                  </div>
                  <Button 
                    className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-lg"
                    onClick={async () => {
                      if (!passwordForm.currentPassword) {
                        alert('現在のパスワードを入力してください');
                        return;
                      }
                      if (!passwordForm.newPassword) {
                        alert('新しいパスワードを入力してください');
                        return;
                      }
                      if (passwordForm.newPassword.length < 8) {
                        alert('パスワードは8文字以上で入力してください');
                        return;
                      }
                      if (passwordForm.newPassword !== passwordForm.confirmPassword) {
                        alert('新しいパスワードと確認用パスワードが一致しません');
                        return;
                      }
                      try {
                        await updatePasswordMutation.mutateAsync({
                          adminId: passwordForm.adminId,
                          currentPassword: passwordForm.currentPassword,
                          newPassword: passwordForm.newPassword,
                        });
                        alert('パスワードを変更しました');
                        setPasswordForm({
                          adminId: passwordForm.adminId,
                          currentPassword: '',
                          newPassword: '',
                          confirmPassword: '',
                        });
                      } catch (error: any) {
                        alert(error.message || 'パスワードの変更に失敗しました');
                      }
                    }}
                  >
                    <Save size={18} className="mr-2" />
                    パスワードを変更
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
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
              <label className="block text-sm font-semibold mb-1 text-slate-700">車種</label>
              <input 
                type="text" 
                placeholder="例: 軽トラック" 
                className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm"
                value={newVehicleForm.vehicleType}
                onChange={(e) => setNewVehicleForm({ ...newVehicleForm, vehicleType: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">ナンバープレート</label>
              <input 
                type="text" 
                placeholder="例: 愛知◎12347" 
                className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm"
                value={newVehicleForm.licensePlate}
                onChange={(e) => setNewVehicleForm({ ...newVehicleForm, licensePlate: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">車検期日</label>
              <input 
                type="date" 
                className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm"
                value={newVehicleForm.inspectionDueDate}
                onChange={(e) => setNewVehicleForm({ ...newVehicleForm, inspectionDueDate: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">オイル交換期日</label>
              <input 
                type="date" 
                className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm"
                value={newVehicleForm.oilChangeDueDate}
                onChange={(e) => setNewVehicleForm({ ...newVehicleForm, oilChangeDueDate: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">割当スタッフ</label>
              <select 
                className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm"
                value={newVehicleForm.assignedStaffId || ''}
                onChange={(e) => setNewVehicleForm({ ...newVehicleForm, assignedStaffId: e.target.value ? Number(e.target.value) : null })}
              >
                <option value="">未割当</option>
                {staffs.map(staff => (
                  <option key={staff.id} value={staff.id}>
                    {staff.accountHolder || staff.staffId}
                  </option>
                ))}
              </select>
            </div>
            <Button
              className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 shadow-lg"
              onClick={async () => {
                if (!newVehicleForm.vehicleType || !newVehicleForm.licensePlate || !newVehicleForm.inspectionDueDate || !newVehicleForm.oilChangeDueDate) {
                  alert('必須項目を入力してください');
                  return;
                }
                try {
                  const result = await addVehicleMutation.mutateAsync({
                    vehicleType: newVehicleForm.vehicleType,
                    licensePlate: newVehicleForm.licensePlate,
                    inspectionDueDate: newVehicleForm.inspectionDueDate,
                    oilChangeDueDate: newVehicleForm.oilChangeDueDate,
                  });
                  
                  // Update staff's assignedVehicleId if a staff is selected
                  if (newVehicleForm.assignedStaffId && result.id) {
                    await updateStaffMutation.mutateAsync({
                      id: newVehicleForm.assignedStaffId,
                      assignedVehicleId: result.id,
                    });
                  }
                  
                  alert('車両が追加され、スタッフに割り当てられました');
                  setShowAddVehicleDialog(false);
                  setNewVehicleForm({
                    vehicleType: '',
                    licensePlate: '',
                    inspectionDueDate: '',
                    oilChangeDueDate: '',
                    assignedStaffId: null,
                  });
                } catch (error) {
                  console.error('Failed to add vehicle:', error);
                  alert('車両の追加に失敗しました');
                }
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
              <input type="text" placeholder="例: admin123" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" value={newStaffForm.staffId} onChange={(e) => setNewStaffForm({...newStaffForm, staffId: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">電話番号（ログイン用）</label>
              <input type="tel" placeholder="例: 09012345678" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" value={newStaffForm.phoneNumber} onChange={(e) => setNewStaffForm({...newStaffForm, phoneNumber: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">氏名</label>
              <input type="text" placeholder="例: 山田太郎" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" value={newStaffForm.name} onChange={(e) => setNewStaffForm({...newStaffForm, name: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">住所</label>
              <input type="text" placeholder="愛知県名古屋市..." className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" value={newStaffForm.address} onChange={(e) => setNewStaffForm({...newStaffForm, address: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">振込先</label>
              <input type="text" placeholder="例: 大垣共立銀行・本店・1234567" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" value={newStaffForm.bankInfo} onChange={(e) => setNewStaffForm({...newStaffForm, bankInfo: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">加入日</label>
              <input type="date" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" value={newStaffForm.joinDate} onChange={(e) => setNewStaffForm({...newStaffForm, joinDate: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">出向先企業</label>
              <input type="text" placeholder="例: ヤマト運輸" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" value={newStaffForm.dispatchCompany} onChange={(e) => setNewStaffForm({...newStaffForm, dispatchCompany: e.target.value})} />
            </div>

            {/* Size-based pricing */}
            <div className="bg-white p-3 rounded-lg border-2 border-blue-300 shadow-md">
              <p className="font-semibold text-sm text-slate-700 mb-2">単価（配達種別別）</p>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <label className="text-xs text-gray-700 w-24 font-semibold">宅配便:</label>
                  <input type="number" placeholder="1000" className="flex-1 border-2 border-blue-300 rounded-lg px-2 py-1 text-sm" value={newStaffForm.priceParcel} onChange={(e) => setNewStaffForm({...newStaffForm, priceParcel: Number(e.target.value)})} />
                  <span className="text-xs text-gray-600">円/件</span>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-gray-700 w-24 font-semibold">ポスト投函:</label>
                  <input type="number" placeholder="500" className="flex-1 border-2 border-blue-300 rounded-lg px-2 py-1 text-sm" value={newStaffForm.pricePost} onChange={(e) => setNewStaffForm({...newStaffForm, pricePost: Number(e.target.value)})} />
                  <span className="text-xs text-gray-600">円/件</span>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-gray-700 w-24 font-semibold">大型荷物:</label>
                  <input type="number" placeholder="2000" className="flex-1 border-2 border-blue-300 rounded-lg px-2 py-1 text-sm" value={newStaffForm.priceLarge} onChange={(e) => setNewStaffForm({...newStaffForm, priceLarge: Number(e.target.value)})} />
                  <span className="text-xs text-gray-600">円/件</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">リース代</label>
              <input type="number" placeholder="例: 30000" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" value={newStaffForm.monthlyLease} onChange={(e) => setNewStaffForm({...newStaffForm, monthlyLease: Number(e.target.value)})} />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">ロイヤリティ</label>
              <input type="number" placeholder="例: 5000" className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" value={newStaffForm.royalty} onChange={(e) => setNewStaffForm({...newStaffForm, royalty: Number(e.target.value)})} />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">割当車両</label>
              <select className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm" value={newStaffForm.assignedVehicleId || ''} onChange={(e) => setNewStaffForm({...newStaffForm, assignedVehicleId: e.target.value ? Number(e.target.value) : null})}>
                <option value="">未割当</option>
                {vehicles.map((v) => <option key={v.id} value={v.id}>{v.vehicleType} ({v.licensePlate})</option>)}
              </select>
            </div>
            <Button
              className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 shadow-lg"
              onClick={async () => {
                console.log('追加ボタンがクリックされました');
                console.log('newStaffForm:', newStaffForm);
                try {
                  // 銀行情報を分割（全角スペースまたは「・」で区切る）
                  const bankInfoParts = newStaffForm.bankInfo.split(/[・\s　]+/).filter(p => p.trim());
                  await addStaffMutation.mutateAsync({
                    staffId: newStaffForm.staffId,
                    phoneNumber: newStaffForm.phoneNumber,
                    address: newStaffForm.address,
                    bankName: bankInfoParts[0] || '',
                    bankBranch: bankInfoParts[1] || '',
                    accountNumber: bankInfoParts[2] || '',
                    accountHolder: newStaffForm.name,
                    accountType: 'ordinary',
                    joinDate: newStaffForm.joinDate || new Date().toISOString().split('T')[0],
                    dispatchCompany: newStaffForm.dispatchCompany,
                    priceParcel: newStaffForm.priceParcel,
                    pricePost: newStaffForm.pricePost,
                    priceSize160: 0,
                    priceSize170: 0,
                    priceSize180: 0,
                    priceSize200: 0,
                    priceCashOnDelivery: 0,
                    monthlyLeaseAmount: newStaffForm.monthlyLease,
                    royaltyRate: newStaffForm.royalty,
                    assignedVehicleId: newStaffForm.assignedVehicleId,
                    status: 'active'
                  });
                  alert("スタッフが追加されました");
                  setShowAddStaffDialog(false);
                  setNewStaffForm({
                    staffId: '',
                    phoneNumber: '',
                    name: '',
                    address: '',
                    bankInfo: '',
                    joinDate: '',
                    dispatchCompany: '',
                    priceParcel: 0,
                    pricePost: 0,
                    priceLarge: 0,
                    monthlyLease: 0,
                    royalty: 0,
                    assignedVehicleId: null
                  });
                  refetchStaffs();
                } catch (error) {
                  alert("スタッフの追加に失敗しました: " + (error as Error).message);
                }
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
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-blue-600">合計: {report.total}件</span>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => {
                          if (window.confirm(`${report.staffName}の${report.date}の日報を削除しますか？`)) {
                            deleteReportMutation.mutate(
                              { id: report.id },
                              {
                                onSuccess: () => {
                                  alert('日報を削除しました。');
                                },
                                onError: (error) => {
                                  console.error('Failed to delete report:', error);
                                  alert('日報の削除に失敗しました。');
                                },
                              }
                            );
                          }
                        }}
                      >
                        削除
                      </Button>
                    </div>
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
              <select 
                className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm"
                value={newReferralForm.referrerId || ''}
                onChange={(e) => setNewReferralForm({ ...newReferralForm, referrerId: e.target.value ? Number(e.target.value) : null })}
              >
                <option value="">選択してください</option>
                {staffs.map(staff => (
                  <option key={staff.id} value={staff.id}>
                    {staff.accountHolder || staff.staffId}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">被紹介者（既存スタッフ）</label>
              <select 
                className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm"
                value={newReferralForm.referredStaffId || ''}
                onChange={(e) => setNewReferralForm({ ...newReferralForm, referredStaffId: e.target.value ? Number(e.target.value) : null })}
              >
                <option value="">選択してください</option>
                {staffs.filter(s => s.id !== newReferralForm.referrerId).map(staff => (
                  <option key={staff.id} value={staff.id}>
                    {staff.accountHolder || staff.staffId}
                  </option>
                ))}
              </select>
            </div>
            <Button
              className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 shadow-lg"
              onClick={async () => {
                if (!newReferralForm.referrerId || !newReferralForm.referredStaffId) {
                  alert('紹介者と被紹介者を選択してください');
                  return;
                }
                try {
                  await updateStaffMutation.mutateAsync({
                    id: newReferralForm.referredStaffId,
                    referrerId: newReferralForm.referrerId,
                  });
                  alert('紹介関係が追加されました');
                  setShowAddReferralDialog(false);
                  setNewReferralForm({
                    referrerId: null,
                    referredStaffId: null,
                  });
                } catch (error) {
                  console.error('Failed to add referral:', error);
                  alert('紹介関係の追加に失敗しました');
                }
              }}
            >
              <Plus size={18} className="mr-2" />
              追加
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Referral Dialog */}
      <Dialog open={showEditReferralDialog} onOpenChange={setShowEditReferralDialog}>
        <DialogContent className="bg-gradient-to-br from-white to-blue-50 border-2 border-blue-300 shadow-2xl max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-blue-900">紹介関係を編集</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700">新しい紹介者を選択</label>
              <select 
                className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm"
                value={editingReferral?.currentReferrerId || ''}
                onChange={(e) => {
                  if (editingReferral) {
                    setEditingReferral({
                      ...editingReferral,
                      currentReferrerId: e.target.value ? Number(e.target.value) : null,
                    });
                  }
                }}
              >
                <option value="">紹介者なし</option>
                {staffs.filter(s => s.id !== editingReferral?.staffId).map(staff => (
                  <option key={staff.id} value={staff.id}>
                    {staff.accountHolder || staff.staffId}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <Button
                className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-lg"
                onClick={async () => {
                  if (!editingReferral) return;
                  try {
                    await updateStaffMutation.mutateAsync({
                      id: editingReferral.staffId,
                      referrerId: editingReferral.currentReferrerId,
                    });
                    alert('紹介関係を更新しました');
                    setShowEditReferralDialog(false);
                    setEditingReferral(null);
                  } catch (error) {
                    console.error('Failed to update referral:', error);
                    alert('更新に失敗しました');
                  }
                }}
              >
                <Save size={18} className="mr-2" />
                保存
              </Button>
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setShowEditReferralDialog(false);
                  setEditingReferral(null);
                }}
              >
                キャンセル
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Settlement Image Dialog */}
      <Dialog open={showSettlementImageDialog} onOpenChange={setShowSettlementImageDialog}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>集計精算書</DialogTitle>
          </DialogHeader>
          <div className="mt-4">
            {selectedSettlementImage ? (
              <img 
                src={selectedSettlementImage} 
                alt="集計精算書" 
                className="w-full h-auto rounded-lg shadow-lg"
              />
            ) : (
              <p className="text-center text-gray-500">画像がありません。</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
