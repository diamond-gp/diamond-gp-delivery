import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLocation } from "wouter";

export default function Login() {
  const [, setLocation] = useLocation();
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
      // Demo: Simple validation
      if (staffId === "admin123" && phoneNumber === "09012345678") {
        localStorage.setItem("userType", "staff");
        localStorage.setItem("staffId", "1");
        setLocation("/staff");
      } else {
        setError("スタッフIDまたは電話番号が正しくありません");
      }
    } catch (err) {
      setError("ログインに失敗しました");
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // Demo: Simple validation
      if (adminId === "Admin123" && password === "Admin123") {
        localStorage.setItem("userType", "admin");
        localStorage.setItem("adminId", "1");
        setLocation("/admin");
      } else {
        setError("管理者IDまたはパスワードが正しくありません");
      }
    } catch (err) {
      setError("ログインに失敗しました");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="bg-blue-600 text-white rounded-t-lg flex flex-col items-center py-6">
          <img src="/diamond-logo.png" alt="Diamond Logo" className="h-20 w-20 mb-3" />
          <CardTitle className="text-center text-2xl">Diamond GP on Delivery</CardTitle>
          <p className="text-center text-sm mt-2 text-blue-100">配送業務管理システム</p>
        </CardHeader>
        <CardContent className="pt-8">
          <Tabs defaultValue="staff" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="staff">スタッフ</TabsTrigger>
              <TabsTrigger value="admin">管理者</TabsTrigger>
            </TabsList>

            {/* Staff Login Tab */}
            <TabsContent value="staff">
              <form onSubmit={handleStaffLogin} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    スタッフID
                  </label>
                  <Input
                    type="text"
                    placeholder="例: admin123"
                    value={staffId}
                    onChange={(e) => setStaffId(e.target.value)}
                    disabled={loading}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    電話番号
                  </label>
                  <Input
                    type="tel"
                    placeholder="例: 09012345678"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    disabled={loading}
                  />
                </div>
                {error && <p className="text-red-500 text-sm">{error}</p>}
                <Button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  disabled={loading}
                >
                  {loading ? "ログイン中..." : "ログイン"}
                </Button>
                <p className="text-xs text-gray-500 mt-4">
                  デモ用: ID: admin123 / 電話: 09012345678
                </p>
              </form>
            </TabsContent>

            {/* Admin Login Tab */}
            <TabsContent value="admin">
              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    管理者ID
                  </label>
                  <Input
                    type="text"
                    placeholder="例: Admin123"
                    value={adminId}
                    onChange={(e) => setAdminId(e.target.value)}
                    disabled={loading}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    パスワード
                  </label>
                  <Input
                    type="password"
                    placeholder="パスワード"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                  />
                </div>
                {error && <p className="text-red-500 text-sm">{error}</p>}
                <Button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  disabled={loading}
                >
                  {loading ? "ログイン中..." : "ログイン"}
                </Button>
                <p className="text-xs text-gray-500 mt-4">
                  デモ用: ID: Admin123 / PW: Admin123
                </p>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
