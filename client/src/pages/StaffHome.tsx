import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLocation } from "wouter";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from "recharts";
import { AlertTriangle, CheckCircle, Clock, TrendingUp, X, ChevronLeft, ChevronRight, MessageCircle } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

const motivationalMessages = [
  "本日もご安全に！",
  "本日も一日頑張ってください！",
  "安全第一でお願いします！",
  "今日も最高のパフォーマンスを！",
  "無事故でお願いします！",
];

// 日本時間で日付を取得する関数
function getJSTDate(date: Date = new Date()): Date {
  const utc = date.getTime() + (date.getTimezoneOffset() * 60000);
  const jstOffset = 9 * 60 * 60000; // JST is UTC+9
  return new Date(utc + jstOffset);
}

// 日本時間で日付文字列を取得する関数（YYYY-MM-DD形式）
function getJSTDateString(date: Date = new Date()): string {
  const jstDate = getJSTDate(date);
  return jstDate.toISOString().split('T')[0];
}

export default function StaffHome() {
  const [, setLocation] = useLocation();
  const staffId = localStorage.getItem("staffId");
  const utils = trpc.useUtils();
  
  // 管理者のアクセスをチェック
  useEffect(() => {
    const adminId = localStorage.getItem("adminId");
    if (adminId && !staffId) {
      // 管理者がスタッフページにアクセスした場合、管理者ページにリダイレクト
      setLocation("/admin");
    } else if (!staffId) {
      // スタッフIDがない場合、ログインページにリダイレクト
      setLocation("/");
    }
  }, [staffId, setLocation]);
  
  // データ取得
  const staffsQuery = trpc.staff.getAll.useQuery(undefined, { refetchInterval: 5000 });
  const dailyReportsQuery = trpc.dailyReport.getAll.useQuery(undefined, { refetchInterval: 5000 });
  const vehiclesQuery = trpc.vehicle.getAll.useQuery(undefined, { refetchInterval: 5000 });
  const attendanceQuery = trpc.attendance.getAll.useQuery(undefined, { refetchInterval: 5000 });
  
  // 出勤記録のmutation
  const checkInMutation = trpc.attendance.checkIn.useMutation({
    onSuccess: async () => {
      await utils.attendance.getByStaffAndDate.invalidate();
      await utils.attendance.getAll.invalidate();
      // データの再取得を確実にする
      await utils.attendance.getByStaffAndDate.refetch();
      toast.success("出勤しました");
    },
  });
  // Note: attendanceRecords are fetched per staff, not all at once
  
  // 現在のスタッフ情報を取得
  const currentStaff = staffsQuery.data?.find(s => s.staffId === staffId);
  
  // 本日の出勤状態をデータベースから取得（最新のレコードを取得）
  const todayString = getJSTDateString();
  const todayAttendanceRecords = attendanceQuery.data?.filter(a => {
    const attendanceDate = a.attendanceDate instanceof Date ? a.attendanceDate : new Date(a.attendanceDate);
    const attendanceDateString = attendanceDate.toISOString().split('T')[0];
    return a.staffId === currentStaff?.id && attendanceDateString === todayString;
  }).sort((a, b) => b.id - a.id); // idの降順でソート
  const todayAttendanceRecord = todayAttendanceRecords?.[0]; // 最新のレコードを取得
  // checkInTimeがnullの場合はキャンセル済みと判定
  const checkedIn = !!todayAttendanceRecord && !!todayAttendanceRecord.checkInTime;
  const [localCheckedIn, setLocalCheckedIn] = useState(false);
  const [message, setMessage] = useState("");
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showMaxRecordDetail, setShowMaxRecordDetail] = useState(false);
  const [showContactAdminDialog, setShowContactAdminDialog] = useState(false);
  const [showNotificationDialog, setShowNotificationDialog] = useState(false);
  const [cancelCount, setCancelCount] = useState(0);
  const [selectedDateOffset, setSelectedDateOffset] = useState(0); // 0=今日, -1=昨日, -2=一昨日...
  
  // 現在のスタッフの車両情報を取得
  const currentVehicle = vehiclesQuery.data?.find(v => v.assignedStaffId === currentStaff?.id);

  // 選択された日付の日報データを取得
  const selectedDate = new Date();
  selectedDate.setDate(selectedDate.getDate() + selectedDateOffset);
  // reportDateと同じ形式（UTC時刻のYYYY-MM-DD）で比較する
  const selectedDateString = selectedDate.toISOString().split('T')[0];
  
  const selectedDayReport = dailyReportsQuery.data?.find(r => {
    const reportDate = r.reportDate instanceof Date ? r.reportDate : new Date(r.reportDate);
    // reportDateは既にUTC正午（日本時間の日付）として保存されているため、時刻部分を無視して日付部分のみを比較
    const reportDateString = reportDate.toISOString().split('T')[0];
    return reportDateString === selectedDateString && r.staffId === currentStaff?.id;
  });

  // 本日の実績を計算
  const todayDeliveries = selectedDayReport 
    ? (selectedDayReport.parcelCount || 0) + (selectedDayReport.postCount || 0) + 
      (selectedDayReport.largeItem160 || 0) + (selectedDayReport.largeItem170 || 0) + 
      (selectedDayReport.largeItem180 || 0) + (selectedDayReport.largeItem200 || 0) + 
      (selectedDayReport.cashOnDelivery || 0)
    : 0;

  // 今週の実績を計算
  const weekDeliveries = dailyReportsQuery.data
    ?.filter(r => {
      if (r.staffId !== currentStaff?.id) return false;
      const reportDate = r.reportDate instanceof Date ? r.reportDate : new Date(r.reportDate);
      const reportDateString = reportDate.toISOString().split('T')[0];
      const today = getJSTDate();
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - today.getDay()); // 週の始まり（日曜日）
      const weekStartString = getJSTDateString(weekStart);
      const todayString = getJSTDateString(today);
      return reportDateString >= weekStartString && reportDateString <= todayString;
    })
    .reduce((sum, r) => {
      return sum + (r.parcelCount || 0) + (r.postCount || 0) + 
        (r.largeItem160 || 0) + (r.largeItem170 || 0) + 
        (r.largeItem180 || 0) + (r.largeItem200 || 0) + 
        (r.cashOnDelivery || 0);
    }, 0) || 0;

  // 今月の実績を計算
  const monthDeliveries = dailyReportsQuery.data
    ?.filter(r => {
      if (r.staffId !== currentStaff?.id) return false;
      const reportDate = r.reportDate instanceof Date ? r.reportDate : new Date(r.reportDate);
      const reportDateString = reportDate.toISOString().split('T')[0];
      const today = getJSTDate();
      const currentMonth = today.getMonth();
      const currentYear = today.getFullYear();
      // reportDateStringをDateオブジェクトに変換して比較
      const reportDateObj = new Date(reportDateString);
      return reportDateObj.getMonth() === currentMonth && 
             reportDateObj.getFullYear() === currentYear;
    })
    .reduce((sum, r) => {
      return sum + (r.parcelCount || 0) + (r.postCount || 0) + 
        (r.largeItem160 || 0) + (r.largeItem170 || 0) + 
        (r.largeItem180 || 0) + (r.largeItem200 || 0) + 
        (r.cashOnDelivery || 0);
    }, 0) || 0;

  // 前日の実績を計算
  const previousDay = new Date(getJSTDate());
  previousDay.setDate(previousDay.getDate() - 1);
  const previousDayString = getJSTDateString(previousDay);
  const previousDayReport = dailyReportsQuery.data?.find(r => {
    const reportDate = r.reportDate instanceof Date ? r.reportDate : new Date(r.reportDate);
    const reportDateString = getJSTDateString(reportDate);
    return reportDateString === previousDayString && r.staffId === currentStaff?.id;
  });
  const previousDayDeliveries = previousDayReport 
    ? (previousDayReport.parcelCount || 0) + (previousDayReport.postCount || 0) + 
      (previousDayReport.largeItem160 || 0) + (previousDayReport.largeItem170 || 0) + 
      (previousDayReport.largeItem180 || 0) + (previousDayReport.largeItem200 || 0) + 
      (previousDayReport.cashOnDelivery || 0)
    : 0;

  // 前週の実績を計算
  const previousWeekStart = new Date(getJSTDate());
  previousWeekStart.setDate(previousWeekStart.getDate() - previousWeekStart.getDay() - 7);
  const previousWeekEnd = new Date(previousWeekStart);
  previousWeekEnd.setDate(previousWeekStart.getDate() + 6);
  const previousWeekDeliveries = dailyReportsQuery.data
    ?.filter(r => {
      if (r.staffId !== currentStaff?.id) return false;
      const reportDate = r.reportDate instanceof Date ? r.reportDate : new Date(r.reportDate);
      return reportDate >= previousWeekStart && reportDate <= previousWeekEnd;
    })
    .reduce((sum, r) => {
      return sum + (r.parcelCount || 0) + (r.postCount || 0) + 
        (r.largeItem160 || 0) + (r.largeItem170 || 0) + 
        (r.largeItem180 || 0) + (r.largeItem200 || 0) + 
        (r.cashOnDelivery || 0);
    }, 0) || 0;

  // 過去最高記録を計算
  const maxRecord = dailyReportsQuery.data
    ?.filter(r => r.staffId === currentStaff?.id)
    .map(r => ({
      total: (r.parcelCount || 0) + (r.postCount || 0) + 
        (r.largeItem160 || 0) + (r.largeItem170 || 0) + 
        (r.largeItem180 || 0) + (r.largeItem200 || 0) + 
        (r.cashOnDelivery || 0),
      date: r.reportDate instanceof Date ? r.reportDate : new Date(r.reportDate),
      report: r
    }))
    .sort((a, b) => b.total - a.total)[0];

  const maxDeliveries = maxRecord?.total || 0;
  const maxDeliveryDate = maxRecord?.date;

  // 日別配達数推移データ（過去7日間）
  const deliveryData = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(getJSTDate());
    date.setDate(date.getDate() - (6 - i));
    const dateString = getJSTDateString(date);
    
    const dayReport = dailyReportsQuery.data?.find(r => {
      const reportDate = r.reportDate instanceof Date ? r.reportDate : new Date(r.reportDate);
      const reportDateString = getJSTDateString(reportDate);
      return reportDateString === dateString && r.staffId === currentStaff?.id;
    });
    
    const deliveries = dayReport 
      ? (dayReport.parcelCount || 0) + (dayReport.postCount || 0) + 
        (dayReport.largeItem160 || 0) + (dayReport.largeItem170 || 0) + 
        (dayReport.largeItem180 || 0) + (dayReport.largeItem200 || 0) + 
        (dayReport.cashOnDelivery || 0)
      : 0;
    
    return {
      date: `${date.getMonth() + 1}/${date.getDate()}`,
      deliveries
    };
  });

  // 週別配達数推移データ（過去4週間）
  const weeklyData = Array.from({ length: 4 }, (_, i) => {
    const weekStart = new Date(getJSTDate());
    weekStart.setDate(weekStart.getDate() - weekStart.getDay() - (3 - i) * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    
    const weekDeliveries = dailyReportsQuery.data
      ?.filter(r => {
        if (r.staffId !== currentStaff?.id) return false;
        const reportDate = r.reportDate instanceof Date ? r.reportDate : new Date(r.reportDate);
        return reportDate >= weekStart && reportDate <= weekEnd;
      })
      .reduce((sum, r) => {
        return sum + (r.parcelCount || 0) + (r.postCount || 0) + 
          (r.largeItem160 || 0) + (r.largeItem170 || 0) + 
          (r.largeItem180 || 0) + (r.largeItem200 || 0) + 
          (r.cashOnDelivery || 0);
      }, 0) || 0;
    
    return {
      week: `${i + 1}週目`,
      deliveries: weekDeliveries
    };
  });

  useEffect(() => {
    // Set random motivational message
    const randomMessage = motivationalMessages[Math.floor(Math.random() * motivationalMessages.length)];
    setMessage(randomMessage);

    // Check if already checked in today (using JST)
    const checkedInDate = localStorage.getItem("checkedInDate");
    const todayString = getJSTDateString();
    
    if (checkedInDate === todayString) {
      setLocalCheckedIn(true);
    } else {
      // 日付が変わったらリセット
      localStorage.removeItem("checkedInDate");
      setCancelCount(0);
    }

    // データベースから本日のcancelCountを取得
    if (todayAttendanceRecord) {
      setCancelCount(todayAttendanceRecord.cancelCount || 0);
    }
  }, [todayAttendanceRecord]);

  const handleCheckIn = async () => {
    if (!currentStaff) return;
    
    try {
      // attendanceDateをUTC正午として送信し、タイムゾーンの影響を受けないようにする
      const todayStr = getJSTDateString();
      const attendanceDateWithNoon = `${todayStr}T12:00:00.000Z`;
      await checkInMutation.mutateAsync({
        staffId: currentStaff.id,
        attendanceDate: attendanceDateWithNoon,
       });
      
      localStorage.setItem("checkedInDate", todayStr);
      // cancelCountはデータベースから自動的に取得されるので、ここでは設定しない
    } catch (error: any) {
      if (error.message.includes("Already checked in")) {
        alert("本日は既に出勤済みです。");
      } else {
        alert("出勤記録に失敗しました。");
      }
    }
  };

  const cancelCheckInMutation = trpc.attendance.cancelCheckIn.useMutation({
    onSuccess: (result) => {
      // キャンセル回数を更新
      setCancelCount(result.cancelCount);
      setShowCancelConfirm(false);
      
      // データを再取得
      utils.attendance.getByStaffAndDate.invalidate();
      utils.attendance.getAll.invalidate();
      
      // localStorageを削除して再出勤できるようにする
      localStorage.removeItem("checkedInDate");
      setLocalCheckedIn(false);
      
      alert(`出勤をキャンセルしました。残りキャンセル回数: ${2 - result.cancelCount}回`);
    },
    onError: (error: any) => {
      alert(error.message || "キャンセルに失敗しました");
      setShowCancelConfirm(false);
    },
  });

  const handleCancelCheckIn = () => {
    if (!currentStaff) return;
    
    const todayString = getJSTDateString();
    cancelCheckInMutation.mutate({
      staffId: currentStaff.id,
      attendanceDate: todayString,
    });
  };

  const contactAdminMutation = trpc.notification.contactAdmin.useMutation({
    onSuccess: () => {
      alert("管理者に連絡しました。");
      setShowContactAdminDialog(false);
    },
    onError: (error: any) => {
      alert(error.message || "連絡に失敗しました。");
    },
  });

  const handleContactAdmin = () => {
    if (!currentStaff) return;
    contactAdminMutation.mutate({
      staffId: currentStaff.id,
      message: "出勤キャンセルの上限に達しました。出勤記録をリセットしてください。",
    });
  };

  const handleLogout = () => {
    localStorage.removeItem("userType");
    localStorage.removeItem("staffId");
    localStorage.removeItem("checkedInDate");
    localStorage.removeItem("cancelCountToday");
    localStorage.removeItem("cancelDate");
    setLocation("/");
  };

  const dayChange = previousDayDeliveries > 0 
    ? Number(((todayDeliveries - previousDayDeliveries) / previousDayDeliveries * 100).toFixed(1))
    : 0;
  const weekChange = previousWeekDeliveries > 0
    ? Number(((weekDeliveries - previousWeekDeliveries) / previousWeekDeliveries * 100).toFixed(1))
    : 0;

  // 日付選択ボタンのハンドラー
  const handlePreviousDay = () => {
    if (selectedDateOffset > -7) {
      setSelectedDateOffset(selectedDateOffset - 1);
    }
  };

  const handleToday = () => {
    setSelectedDateOffset(0);
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-blue-600 text-white p-4 sticky top-0 z-10">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <img src="/diamond-logo.png" alt="Diamond Logo" className="h-10 w-10" />
            <h1 className="text-xl font-bold">Diamond GP</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowNotificationDialog(true)} className="text-white hover:bg-blue-700">
              <MessageCircle className="mr-1" size={16} />
              通知
            </Button>
            <Button variant="ghost" size="sm" onClick={handleLogout} className="text-white hover:bg-blue-700">
              ログアウト
            </Button>
          </div>
        </div>
      </div>

      {/* Motivational Message */}
      <div className="bg-blue-50 border-l-4 border-blue-600 p-4 m-4">
        <p className="text-blue-900 font-semibold text-center">{message}</p>
      </div>

      {/* Action Buttons */}
      <div className="p-4 space-y-3">
        {!checkedIn ? (
          <Button
            onClick={handleCheckIn}
            className="w-full py-6 text-lg font-bold bg-blue-600 hover:bg-blue-700"
          >
            <Clock className="mr-2" />
            出勤する
          </Button>
        ) : (
          <>
            <Button
              disabled
              className="w-full py-6 text-lg font-bold bg-green-500 hover:bg-green-600"
            >
              <CheckCircle className="mr-2" />
              出勤済み
            </Button>
            {(todayAttendanceRecord?.cancelCount || 0) < 2 && (
              <Button
                onClick={() => setShowCancelConfirm(true)}
                variant="outline"
                className="w-full py-4 text-base font-semibold border-red-300 text-red-600 hover:bg-red-50"
              >
                <X className="mr-2" size={18} />
                出勤をキャンセル
              </Button>
            )}
            {(todayAttendanceRecord?.cancelCount || 0) === 1 && (
              <div className="bg-yellow-50 border border-yellow-300 rounded p-3">
                <p className="text-sm text-yellow-800">
                  ※本日の出勤キャンセルは残り1回です。
                </p>
              </div>
            )}
            {(todayAttendanceRecord?.cancelCount || 0) >= 2 && (
              <div className="space-y-3">
                <div className="bg-red-50 border border-red-300 rounded p-3">
                  <p className="text-sm text-red-800 font-semibold">
                    ※キャンセル回数が上限に達しました。
                  </p>
                </div>
                <Button
                  onClick={() => setShowContactAdminDialog(true)}
                  variant="outline"
                  className="w-full py-4 text-base font-semibold border-blue-300 text-blue-600 hover:bg-blue-50"
                >
                  <MessageCircle className="mr-2" size={18} />
                  管理者へ連絡する
                </Button>
              </div>
            )}
          </>
        )}

        {/* Cancel Confirmation Dialog */}
        <Dialog open={showCancelConfirm} onOpenChange={setShowCancelConfirm}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>出勤をキャンセルしますか？</DialogTitle>
              <DialogDescription>
                このアクションは本日1度のみ可能です。
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                onClick={() => setShowCancelConfirm(false)}
                variant="outline"
              >
                戻る
              </Button>
              <Button
                onClick={handleCancelCheckIn}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                キャンセルする
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Contact Admin Dialog */}
        <Dialog open={showContactAdminDialog} onOpenChange={setShowContactAdminDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>管理者へ連絡</DialogTitle>
              <DialogDescription>
                出勤キャンセルの上限に達しました。管理者に連絡しますか？
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                onClick={() => setShowContactAdminDialog(false)}
                variant="outline"
              >
                キャンセル
              </Button>
              <Button
                onClick={handleContactAdmin}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                連絡する
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Notification Dialog */}
        <Dialog open={showNotificationDialog} onOpenChange={setShowNotificationDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>通知</DialogTitle>
              <DialogDescription>
                管理者からの通知を表示します。
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div className="bg-blue-50 border border-blue-300 rounded p-3">
                <p className="text-sm text-blue-800">
                  現在、通知はありません。
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={() => setShowNotificationDialog(false)}
                variant="outline"
              >
                閉じる
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Button
          onClick={() => setLocation("/staff/delivery/new")}
          className="w-full py-6 text-lg font-bold bg-green-600 hover:bg-green-700"
        >
          日報を提出する
        </Button>
      </div>

      {/* Performance Dashboard */}
      <div className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">本日の実績</h2>
          <div className="flex gap-2">
            <Button
              onClick={handlePreviousDay}
              disabled={selectedDateOffset <= -7}
              variant="outline"
              size="sm"
              className="px-2"
            >
              <ChevronLeft size={16} />
              前日
            </Button>
            <Button
              onClick={handleToday}
              disabled={selectedDateOffset === 0}
              variant="outline"
              size="sm"
            >
              今日
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Card>
            <CardContent className="pt-4 text-center">
              <p className="text-2xl font-bold text-blue-600">{todayDeliveries}</p>
              <p className="text-xs text-gray-600">
                {selectedDateOffset === 0 ? "本日" : `${Math.abs(selectedDateOffset)}日前`}
              </p>
              {selectedDateOffset === 0 && (
                <p className={`text-xs font-semibold ${dayChange >= 0 ? "text-green-600" : "text-red-600"}`}>
                  {dayChange >= 0 ? "+" : ""}{dayChange.toFixed(1)}%
                </p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 text-center">
              <p className="text-2xl font-bold text-blue-600">{weekDeliveries}</p>
              <p className="text-xs text-gray-600">今週</p>
              <p className={`text-xs font-semibold ${weekChange >= 0 ? "text-green-600" : "text-red-600"}`}>
                {weekChange >= 0 ? "+" : ""}{weekChange.toFixed(1)}%
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 text-center">
              <p className="text-2xl font-bold text-blue-600">{monthDeliveries}</p>
              <p className="text-xs text-gray-600">今月</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Highlight: Best Record */}
      <div className="p-4">
        <Card 
          className="border-2 border-yellow-400 bg-yellow-50 cursor-pointer hover:bg-yellow-100 transition-colors"
          onClick={() => setShowMaxRecordDetail(true)}
        >
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">過去最高記録</p>
                <p className="text-3xl font-bold text-yellow-600">{maxDeliveries}件</p>
                {maxDeliveryDate && (
                  <p className="text-xs text-gray-500 mt-1">
                    {maxDeliveryDate.toLocaleDateString('ja-JP')}
                  </p>
                )}
              </div>
              <TrendingUp className="text-yellow-600" size={40} />
            </div>
          </CardContent>
        </Card>

        {/* Max Record Detail Dialog */}
        <Dialog open={showMaxRecordDetail} onOpenChange={setShowMaxRecordDetail}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>過去最高記録の詳細</DialogTitle>
            </DialogHeader>
            {maxRecord && (
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">日付:</span>
                  <span className="font-semibold">{maxRecord.date.toLocaleDateString('ja-JP')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">合計配達数:</span>
                  <span className="font-semibold text-yellow-600 text-xl">{maxRecord.total}件</span>
                </div>
                <div className="border-t pt-3 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">宅配便:</span>
                    <span>{maxRecord.report.parcelCount || 0}件</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">ポスト投函:</span>
                    <span>{maxRecord.report.postCount || 0}件</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">160サイズ:</span>
                    <span>{maxRecord.report.largeItem160 || 0}件</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">170サイズ:</span>
                    <span>{maxRecord.report.largeItem170 || 0}件</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">180サイズ:</span>
                    <span>{maxRecord.report.largeItem180 || 0}件</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">200サイズ:</span>
                    <span>{maxRecord.report.largeItem200 || 0}件</span>
                  </div>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button onClick={() => setShowMaxRecordDetail(false)}>閉じる</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Vehicle Alert */}
      {currentVehicle && currentVehicle.inspectionDueDate && (
        <div className="p-4">
          <Alert className="border-red-300 bg-red-50">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              <p className="font-semibold">車検期日が近づいています</p>
              <p className="text-sm">
                次回車検: {new Date(currentVehicle.inspectionDueDate).toLocaleDateString('ja-JP')}
              </p>
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* Daily Delivery Chart */}
      <div className="p-4">
        <h3 className="text-lg font-bold mb-4">配達数推移（日別）</h3>
        <Card>
          <CardContent className="pt-4">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={deliveryData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="deliveries" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Weekly Delivery Chart */}
      <div className="p-4">
        <h3 className="text-lg font-bold mb-4">配達数推移（週別）</h3>
        <Card>
          <CardContent className="pt-4">
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="week" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="deliveries" stroke="#3b82f6" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Team Status */}
      <div className="p-4">
        <h3 className="text-lg font-bold mb-4">チーム稼働状況</h3>
        <div className="space-y-2">
          {staffsQuery.data && staffsQuery.data.length > 0 ? (
            staffsQuery.data.map((staff) => {
              // 今日の出勤状況を取得
              const todayString = getJSTDateString();
              const todayAttendance = attendanceQuery.data?.find(a => {
                const attendanceDate = a.attendanceDate instanceof Date ? a.attendanceDate : new Date(a.attendanceDate);
                // attendanceDateはUTC日付として保存されているが、実際は日本時間の日付を表す
                // 例：2026-01-02T00:00:00.000Z は実際には 2026-01-02 (日本時間) を意味する
                const attendanceDateString = attendanceDate.toISOString().split('T')[0];
                return a.staffId === staff.id && attendanceDateString === todayString;
              });
              
              const status = todayAttendance ? "稼働中" : "未出勤";
              const color = todayAttendance ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600";
              
              return (
                <Card key={staff.id}>
                  <CardContent className="pt-4 flex justify-between items-center">
                    <p className="font-medium">{staff.accountHolder || staff.staffId}</p>
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${color}`}>
                      {status}
                    </span>
                  </CardContent>
                </Card>
              );
            })
          ) : (
            <p className="text-gray-500 text-center py-4">スタッフデータがありません</p>
          )}
        </div>
      </div>

      {/* Vehicle Info */}
      {currentVehicle ? (
        <div className="p-4">
          <h3 className="text-lg font-bold mb-4">担当車両</h3>
          <Card>
            <CardContent className="pt-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">車種:</span>
                <span className="font-semibold">{currentVehicle.vehicleType || "未設定"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">ナンバー:</span>
                <span className="font-semibold">{currentVehicle.licensePlate || "未設定"}</span>
              </div>
              {currentVehicle.inspectionDueDate && (
                <div className="flex justify-between">
                  <span className="text-gray-600">車検期日:</span>
                  <span className="font-semibold text-red-600">
                    {new Date(currentVehicle.inspectionDueDate).toLocaleDateString('ja-JP')}
                  </span>
                </div>
              )}
              {currentVehicle.oilChangeDueDate && (
                <div className="flex justify-between">
                  <span className="text-gray-600">オイル交換:</span>
                  <span className="font-semibold">
                    {new Date(currentVehicle.oilChangeDueDate).toLocaleDateString('ja-JP')}
                  </span>
                </div>
              )}
              <Button
                onClick={() => setLocation("/staff/repair/new")}
                className="w-full mt-4 bg-blue-600 hover:bg-blue-700"
              >
                修理予約をする
              </Button>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="p-4">
          <h3 className="text-lg font-bold mb-4">担当車両</h3>
          <Card>
            <CardContent className="pt-4">
              <p className="text-gray-500 text-center py-4">担当車両が設定されていません</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Referral Section */}
      <div className="p-4">
        <h3 className="text-lg font-bold mb-4">人材紹介</h3>
        <Button
          onClick={() => setLocation("/staff/referral")}
          className="w-full bg-purple-600 hover:bg-purple-700"
        >
          人材を紹介する
        </Button>
      </div>
    </div>
  );
}
