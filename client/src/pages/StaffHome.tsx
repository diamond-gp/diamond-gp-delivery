import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useLocation } from "wouter";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from "recharts";
import { AlertTriangle, CheckCircle, Clock, TrendingUp } from "lucide-react";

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
  const [checkedIn, setCheckedIn] = useState(false);
  const [message, setMessage] = useState("");
  const [todayDeliveries] = useState(45);
  const [weekDeliveries] = useState(320);
  const [monthDeliveries] = useState(1570);
  const [previousDayDeliveries] = useState(42);
  const [previousWeekDeliveries] = useState(280);
  const [maxDeliveries] = useState(65);

  useEffect(() => {
    // Set random motivational message
    const randomMessage = motivationalMessages[Math.floor(Math.random() * motivationalMessages.length)];
    setMessage(randomMessage);

    // Check if already checked in today
    const checkedInToday = localStorage.getItem("checkedInToday");
    if (checkedInToday === new Date().toDateString()) {
      setCheckedIn(true);
    }
  }, []);

  const handleCheckIn = () => {
    setCheckedIn(true);
    localStorage.setItem("checkedInToday", new Date().toDateString());
  };

  const handleLogout = () => {
    localStorage.removeItem("userType");
    localStorage.removeItem("staffId");
    localStorage.removeItem("checkedInToday");
    setLocation("/");
  };

  const dayChange = Number(((todayDeliveries - previousDayDeliveries) / previousDayDeliveries * 100).toFixed(1));
  const weekChange = Number(((weekDeliveries - previousWeekDeliveries) / previousWeekDeliveries * 100).toFixed(1));

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-blue-600 text-white p-4 sticky top-0 z-10">
        <div className="flex justify-between items-center">
          <h1 className="text-xl font-bold">Diamond GP</h1>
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
        <Button
          onClick={handleCheckIn}
          disabled={checkedIn}
          className={`w-full py-6 text-lg font-bold ${
            checkedIn
              ? "bg-green-500 hover:bg-green-600"
              : "bg-blue-600 hover:bg-blue-700"
          }`}
        >
          {checkedIn ? (
            <>
              <CheckCircle className="mr-2" />
              出勤済み
            </>
          ) : (
            <>
              <Clock className="mr-2" />
              出勤する
            </>
          )}
        </Button>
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
          {[
            { name: "田中太郎", status: "稼働中", color: "bg-green-100 text-green-800" },
            { name: "佐藤花子", status: "半日稼働（午前）", color: "bg-yellow-100 text-yellow-800" },
            { name: "鈴木一郎", status: "半日稼働（午後）", color: "bg-yellow-100 text-yellow-800" },
            { name: "山田次郎", status: "未稼働", color: "bg-gray-100 text-gray-800" },
          ].map((member) => (
            <Card key={member.name}>
              <CardContent className="pt-4 flex justify-between items-center">
                <p className="font-medium">{member.name}</p>
                <span className={`px-3 py-1 rounded-full text-sm font-semibold ${member.color}`}>
                  {member.status}
                </span>
              </CardContent>
            </Card>
          ))}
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
