import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLocation } from "wouter";
import { User, Lock, Mail } from "lucide-react";
import { trpc } from "@/lib/trpc";

export default function InitialSetup() {
  const [, setLocation] = useLocation();
  const setupAdminMutation = trpc.auth.setupAdmin.useMutation();
  const [adminId, setAdminId] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Validation
    if (!adminId || !password || !name) {
      setError("管理者ID、パスワード、氏名は必須です");
      return;
    }

    if (password.length < 8) {
      setError("パスワードは8文字以上で設定してください");
      return;
    }

    if (password !== confirmPassword) {
      setError("パスワードが一致しません");
      return;
    }

    setLoading(true);

    try {
      await setupAdminMutation.mutateAsync({ adminId, password, name, email });
      localStorage.setItem("userType", "admin");
      localStorage.setItem("adminId", adminId);
      setLocation("/admin");
    } catch (err: any) {
      setError(err.message || "管理者登録に失敗しました");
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
          <CardTitle className="text-center text-3xl font-bold tracking-wide">初期設定</CardTitle>
          <p className="text-center text-sm mt-2 text-blue-100 font-medium">管理者アカウントを作成してください</p>
        </CardHeader>
        <CardContent className="pt-8 pb-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                <User size={18} className="text-blue-600" />
                管理者ID <span className="text-red-500">*</span>
              </label>
              <Input
                type="text"
                placeholder="例: admin001"
                value={adminId}
                onChange={(e) => setAdminId(e.target.value)}
                disabled={loading}
                className="border-2 border-blue-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-lg shadow-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                <User size={18} className="text-blue-600" />
                氏名 <span className="text-red-500">*</span>
              </label>
              <Input
                type="text"
                placeholder="例: 山田太郎"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={loading}
                className="border-2 border-blue-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-lg shadow-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                <Mail size={18} className="text-blue-600" />
                メールアドレス（任意）
              </label>
              <Input
                type="email"
                placeholder="例: admin@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                className="border-2 border-blue-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-lg shadow-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                <Lock size={18} className="text-blue-600" />
                パスワード <span className="text-red-500">*</span>
              </label>
              <Input
                type="password"
                placeholder="8文字以上"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                className="border-2 border-blue-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-lg shadow-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                <Lock size={18} className="text-blue-600" />
                パスワード（確認） <span className="text-red-500">*</span>
              </label>
              <Input
                type="password"
                placeholder="もう一度入力してください"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={loading}
                className="border-2 border-blue-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-lg shadow-sm"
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
              {loading ? "登録中..." : "管理者アカウントを作成"}
            </Button>

            <div className="bg-yellow-50 border-2 border-yellow-200 rounded-lg p-3 shadow-md">
              <p className="text-xs text-gray-700">
                <strong>注意:</strong> このアカウントは初回のみ作成できます。管理者ID とパスワードは必ず記録してください。
              </p>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
