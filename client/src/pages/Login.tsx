import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLocation } from "wouter";
import { Lock, User, Phone, Key } from "lucide-react";
import { trpc } from "@/lib/trpc";

export default function Login() {
  const [, setLocation] = useLocation();
  const { data: setupData, isLoading: checkingSetup } = trpc.auth.checkSetup.useQuery();
  const adminLoginMutation = trpc.auth.adminLogin.useMutation();
  const staffLoginMutation = trpc.auth.staffLogin.useMutation();

  useEffect(() => {
    if (setupData?.needsSetup) {
      setLocation("/setup");
    }
  }, [setupData, setLocation]);
  const [staffId, setStaffId] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [adminId, setAdminId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await staffLoginMutation.mutateAsync({ staffId, phoneNumber });
      if (result.success) {
        // 管理者情報をクリア
        localStorage.removeItem("adminId");
        localStorage.setItem("userType", "staff");
        localStorage.setItem("staffId", staffId); // 入力されたstaffId文字列を保存
        setLocation("/staff");
      } else {
        setError("スタッフIDまたは電話番号が正しくありません");
      }
    } catch (err: any) {
      setError(err.message || "ログインに失敗しました");
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await adminLoginMutation.mutateAsync({ adminId, password });
      if (result.success) {
        // スタッフ情報をクリア
        localStorage.removeItem("staffId");
        localStorage.removeItem("staffName");
        localStorage.removeItem("checkedInDate");
        localStorage.removeItem("cancelCountToday");
        localStorage.setItem("userType", "admin");
        localStorage.setItem("adminId", result.adminId.toString());
        setLocation("/admin");
      } else {
        setError("管理者IDまたはパスワードが正しくありません");
      }
    } catch (err: any) {
      setError(err.message || "ログインに失敗しました");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-0 left-0 w-96 h-96 bg-blue-500 rounded-full filter blur-3xl"></div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-cyan-500 rounded-full filter blur-3xl"></div>
      </div>

      <Card className="w-full max-w-md shadow-2xl border-2 border-blue-400 bg-white/95 backdrop-blur-sm relative z-10">
        <CardHeader className="bg-gradient-to-r from-blue-600 via-blue-700 to-blue-800 text-white rounded-t-lg flex flex-col items-center py-8 shadow-lg">
          <div className="bg-white p-3 rounded-full shadow-2xl mb-4">
            <img src="/diamond-logo.png" alt="Diamond Logo" className="h-24 w-24" />
          </div>
          <CardTitle className="text-center text-3xl font-bold tracking-wide">Diamond GP on Delivery</CardTitle>
          <p className="text-center text-sm mt-2 text-blue-100 font-medium">配送業務管理システム</p>
        </CardHeader>
        <CardContent className="pt-8 pb-8">
          <Tabs defaultValue="staff" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-8 bg-gradient-to-r from-blue-100 to-blue-200 p-1 rounded-lg shadow-md">
              <TabsTrigger
                value="staff"
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-blue-700 data-[state=active]:text-white data-[state=active]:shadow-lg font-semibold"
              >
                スタッフ
              </TabsTrigger>
              <TabsTrigger
                value="admin"
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-blue-700 data-[state=active]:text-white data-[state=active]:shadow-lg font-semibold"
              >
                管理者
              </TabsTrigger>
            </TabsList>

            {/* Staff Login Tab */}
            <TabsContent value="staff">
              <form onSubmit={handleStaffLogin} className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                    <User size={18} className="text-blue-600" />
                    スタッフID
                  </label>
                  <Input
                    type="text"
                    placeholder="例: wtawada"
                    value={staffId}
                    onChange={(e) => setStaffId(e.target.value)}
                    required
                    autoComplete="username"
                    inputMode="text"
                    className="pl-10 h-12 border-2 border-blue-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-lg shadow-sm text-base"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                    <Phone size={18} className="text-blue-600" />
                    電話番号
                  </label>
                  <Input
                    type="tel"
                    placeholder="例: 08036389652"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    required
                    autoComplete="tel"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    className="pl-10 h-12 border-2 border-blue-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-lg shadow-sm text-base"
                  />
                </div>
                {error && (
                  <div className="bg-red-50 border-2 border-red-300 text-red-700 px-4 py-3 rounded-lg shadow-md">
                    <p className="text-sm font-semibold">{error}</p>
                  </div>
                )}
                <Button
                  type="submit"
                  className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold py-3 rounded-lg shadow-xl transition-all duration-300 transform hover:scale-105"
                  disabled={loading}
                >
                  {loading ? "ログイン中..." : "ログイン"}
                </Button>

              </form>
            </TabsContent>

            {/* Admin Login Tab */}
            <TabsContent value="admin">
              <form onSubmit={handleAdminLogin} className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                    <User size={18} className="text-blue-600" />
                    管理者ID
                  </label>
                  <Input
                    type="text"
                    placeholder="例: admin"
                    value={adminId}
                    onChange={(e) => setAdminId(e.target.value)}
                    required
                    autoComplete="username"
                    inputMode="text"
                    className="pl-10 h-12 border-2 border-blue-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-lg shadow-sm text-base"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                    <Lock size={18} className="text-blue-600" />
                    パスワード
                  </label>
                  <Input
                    type="password"
                    placeholder="パスワードを入力"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    className="pl-10 h-12 border-2 border-blue-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-lg shadow-sm text-base"
                  />
                </div>
                {error && (
                  <div className="bg-red-50 border-2 border-red-300 text-red-700 px-4 py-3 rounded-lg shadow-md">
                    <p className="text-sm font-semibold">{error}</p>
                  </div>
                )}
                <Button
                  type="submit"
                  className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold py-3 rounded-lg shadow-xl transition-all duration-300 transform hover:scale-105"
                  disabled={loading}
                >
                  {loading ? "ログイン中..." : "ログイン"}
                </Button>

              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
