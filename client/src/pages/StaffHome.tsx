import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useLocation } from "wouter";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from "recharts";
import { AlertTriangle, CheckCircle, Clock, TrendingUp, X } from "lucide-react";
import { trpc } from "@/lib/trpc";

const motivationalMessages = [
  "本日もご安全に！",
  "本日も一日頑張ってください！",
  "安全第一でお願いします！",
  "今日も最高のパフォーマンスを！",
  "無事故でお願いします！",
];

const deliveryData = [
  { date: "1/1", deliveries: 45 },
  { date: "1/2", deliveries: 52 },
  { date: "1/3", deliveries: 48 },
  { date: "1/4", deliveries: 61 },
  { date: "1/5", deliveries: 55 },
  { date: "1/6", deliveries: 58 },
  { date: "1/7", deliveries: 65 },
];

const weeklyData = [
  { week: "1週目", deliveries: 320 },
  { week: "2週目", deliveries: 380 },
  { week: "3週目", deliveries: 420 },
  { week: "4週目", deliveries: 450 },
];

export default function StaffHome() {
  const [, setLocation] = useLocation();
  const staffsQuery = trpc.staff.getAll.useQuery();
  const [checkedIn, setCheckedIn] = useState(false);
  const [message, setMessage] = useState("");
  const [todayDeliveries] = useState(45);
  const [weekDeliveries] = useState(320);
  const [monthDeliveries] = useState(1570);
  const [previousDayDeliveries] = useState(42);
  const [previousWeekDeliveries] = useState(280);
  const [maxDeliveries] = useState(65);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [cancelCount, setCancelCount] = useState(0);

  useEffect(() => {
    // Set random motivational message
    const randomMessage = motivationalMessages[Math.floor(Math.random() * motivationalMessages.length)];
    setMessage(randomMessage);

    // Check if already checked in today
    const checkedInToday = localStorage.getItem("checkedInToday");
    const cancelCountToday = localStorage.getItem("cancelCountToday");
    if (checkedInToday === new Date().toDateString()) {
      setCheckedIn(true);
      setCancelCount(parseInt(cancelCountToday || "0"));
    }
  }, []);

  const handleCheckIn = () => {
    setCheckedIn(true);
    localStorage.setItem("checkedInToday", new Date().toDateString());
    localStorage.setItem("cancelCountToday", "0");
    setCancelCount(0);
  };

  const handleCancelCheckIn = () => {
    if (cancelCount < 1) {
      setCheckedIn(false);
      localStorage.removeItem("checkedInToday");
      const newCancelCount = cancelCount + 1;
      setCancelCount(newCancelCount);
      localStorage.setItem("cancelCountToday", newCancelCount.toString());
      setShowCancelConfirm(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("userType");
    localStorage.removeItem("staffId");
    localStorage.removeItem("checkedInToday");
    localStorage.removeItem("cancelCountToday");
    setLocation("/");
  };

  const dayChange = Number(((todayDeliveries - previousDayDeliveries) / previousDayDeliveries * 100).toFixed(1));
  const weekChange = Number(((weekDeliveries - previousWeekDeliveries) / previousWeekDeliveries * 100).toFixed(1));

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-blue-600 text-white p-4 sticky top-0 z-10">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <img src="/diamond-logo.png" alt="Diamond Logo" className="h-10 w-10" />
            <h1 className="text-xl font-bold">Diamond GP</h1>
          </div>
          <Button variant="ghost" size="sm" onClick={handleLogout} className="text-white hover:bg-blue-700">
            ログアウト
          </Button>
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
            {cancelCount < 1 && (
              <Button
                onClick={() => setShowCancelConfirm(true)}
                variant="outline"
                className="w-full py-4 text-base font-semibold border-red-300 text-red-600 hover:bg-red-50"
              >
                <X className="mr-2" size={18} />
                出勤をキャンセル
              </Button>
            )}
            {cancelCount >= 1 && (
              <div className="bg-yellow-50 border border-yellow-300 rounded p-3">
                <p className="text-sm text-yellow-800">
                  ※本日の出勤キャンセルは1度のみ可能です。既に使用済みです。
                </p>
              </div>
            )}
          </>
        )}

        {/* Cancel Confirmation Dialog */}
        {showCancelConfirm && (
          <Card className="border-2 border-red-300 bg-red-50">
            <CardContent className="pt-4">
              <p className="text-red-900 font-semibold mb-3">出勤をキャンセルしますか？</p>
              <p className="text-sm text-red-800 mb-4">
                このアクションは本日1度のみ可能です。
              </p>
              <div className="flex gap-2">
                <Button
                  onClick={handleCancelCheckIn}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                >
                  キャンセルする
                </Button>
                <Button
                  onClick={() => setShowCancelConfirm(false)}
                  variant="outline"
                  className="flex-1"
                >
                  戻る
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <Button
          onClick={() => setLocation("/staff/delivery/new")}
          className="w-full py-6 text-lg font-bold bg-green-600 hover:bg-green-700"
        >
          日報を提出する
        </Button>
      </div>

      {/* Performance Dashboard */}
      <div className="p-4">
        <h2 className="text-lg font-bold mb-4">本日の実績</h2>
        <div className="grid grid-cols-3 gap-3">
          <Card>
            <CardContent className="pt-4 text-center">
              <p className="text-2xl font-bold text-blue-600">{todayDeliveries}</p>
              <p className="text-xs text-gray-600">本日</p>
              <p className={`text-xs font-semibold ${dayChange >= 0 ? "text-green-600" : "text-red-600"}`}>
                {dayChange >= 0 ? "+" : ""}{dayChange.toFixed(1)}%
              </p>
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
        <Card className="border-2 border-yellow-400 bg-yellow-50">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">過去最高記録</p>
                <p className="text-3xl font-bold text-yellow-600">{maxDeliveries}件</p>
              </div>
              <TrendingUp className="text-yellow-600" size={40} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Vehicle Alert */}
      <div className="p-4">
        <Alert className="border-red-300 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            <p className="font-semibold">車検期日が近づいています</p>
            <p className="text-sm">次回車検: 2026年2月15日</p>
          </AlertDescription>
        </Alert>
      </div>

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
              // 今日の出勤状況を取得（実装予定）
              const status = "稼働中"; // TODO: 実際の出勤データから取得
              const color = "bg-green-100 text-green-800";
              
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
      <div className="p-4">
        <h3 className="text-lg font-bold mb-4">担当車両</h3>
        <Card>
          <CardContent className="pt-4 space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-600">車種:</span>
              <span className="font-semibold">軽トラック</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">ナンバー:</span>
              <span className="font-semibold">愛知 ◎ 12345</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">車検期日:</span>
              <span className="font-semibold text-red-600">2026年2月15日</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">オイル交換:</span>
              <span className="font-semibold">2026年1月20日</span>
            </div>
            <Button
              onClick={() => setLocation("/staff/repair/new")}
              className="w-full mt-4 bg-blue-600 hover:bg-blue-700"
            >
              修理予約をする
            </Button>
          </CardContent>
        </Card>
      </div>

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
