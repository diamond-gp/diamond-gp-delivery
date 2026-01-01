import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLocation } from "wouter";
import { ArrowLeft, QrCode } from "lucide-react";

export default function StaffReferral() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<"form" | "qr">("form");
  const [formData, setFormData] = useState({
    referreeName: "",
    referreePhoneNumber: "",
    referreeAddress: "",
    startDate: "",
    commitment: "気になる",
  });
  const [qrCode, setQrCode] = useState<string | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Generate QR code data
    const qrData = `https://diamond-gp.example.com/admin/referral/${Math.random().toString(36).substr(2, 9)}`;
    setQrCode(qrData);
    setStep("qr");
  };

  const handleDownloadQR = () => {
    alert("QRコードをダウンロードしました");
  };

  const commitmentOptions = ["気になる", "検討している", "すぐに働きたい"];

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-blue-600 text-white p-4 sticky top-0 z-10 flex items-center">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            if (step === "qr") {
              setStep("form");
            } else {
              setLocation("/staff");
            }
          }}
          className="text-white hover:bg-blue-700 mr-2"
        >
          <ArrowLeft size={20} />
        </Button>
        <img src="/diamond-logo.png" alt="Diamond Logo" className="h-8 w-8 mr-2" />
        <h1 className="text-xl font-bold">人材紹介</h1>
      </div>

      {step === "form" ? (
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="pt-4">
              <p className="text-sm text-blue-900">
                配送ドライバーとして働きたい方を紹介してください。紹介者情報を入力すると、QRコードが生成されます。
              </p>
            </CardContent>
          </Card>

          {/* Referree Name */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">紹介者氏名</CardTitle>
            </CardHeader>
            <CardContent>
              <Input
                type="text"
                name="referreeName"
                value={formData.referreeName}
                onChange={handleInputChange}
                placeholder="例：山田太郎"
                required
              />
            </CardContent>
          </Card>

          {/* Referree Phone */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">電話番号</CardTitle>
            </CardHeader>
            <CardContent>
              <Input
                type="tel"
                name="referreePhoneNumber"
                value={formData.referreePhoneNumber}
                onChange={handleInputChange}
                placeholder="例：09012345678"
                required
              />
            </CardContent>
          </Card>

          {/* Referree Address */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">住所</CardTitle>
            </CardHeader>
            <CardContent>
              <Input
                type="text"
                name="referreeAddress"
                value={formData.referreeAddress}
                onChange={handleInputChange}
                placeholder="例：愛知県名古屋市中川区..."
              />
            </CardContent>
          </Card>

          {/* Start Date */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">いつ頃から稼働したいか</CardTitle>
            </CardHeader>
            <CardContent>
              <Input
                type="text"
                name="startDate"
                value={formData.startDate}
                onChange={handleInputChange}
                placeholder="例：2月から、すぐに、相談したい など"
                required
              />
            </CardContent>
          </Card>

          {/* Commitment Level */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">本格的に考えている度合い</CardTitle>
            </CardHeader>
            <CardContent>
              <select
                name="commitment"
                value={formData.commitment}
                onChange={handleInputChange}
                className="w-full border rounded px-3 py-2"
              >
                {commitmentOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </CardContent>
          </Card>

          {/* Submit Button */}
          <Button type="submit" className="w-full py-6 text-lg font-bold bg-green-600 hover:bg-green-700">
            QRコードを生成する
          </Button>
        </form>
      ) : (
        <div className="p-4 space-y-4">
          <Card className="bg-green-50 border-green-200">
            <CardContent className="pt-4">
              <p className="text-sm text-green-900 font-semibold">
                ✓ 人材紹介が登録されました。
              </p>
              <p className="text-sm text-green-900 mt-2">
                以下のQRコードを紹介者に共有してください。スキャンすると、管理者に自動通知されます。
              </p>
            </CardContent>
          </Card>

          {/* QR Code Display */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">QRコード</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center py-8">
              <QrCode size={200} className="text-blue-600 mb-4" />
              <p className="text-xs text-gray-600 text-center">
                QRコード表示エリア
              </p>
              <p className="text-xs text-gray-500 mt-2 text-center break-all">
                {qrCode}
              </p>
            </CardContent>
          </Card>

          {/* Referree Info Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">紹介者情報</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">氏名:</span>
                <span className="font-semibold">{formData.referreeName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">電話:</span>
                <span className="font-semibold">{formData.referreePhoneNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">住所:</span>
                <span className="font-semibold text-sm">{formData.referreeAddress || "未記入"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">稼働時期:</span>
                <span className="font-semibold">{formData.startDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">本気度:</span>
                <span className="font-semibold">{formData.commitment}</span>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <Button
            onClick={handleDownloadQR}
            className="w-full py-6 text-lg font-bold bg-blue-600 hover:bg-blue-700"
          >
            QRコードをダウンロード
          </Button>
          <Button
            onClick={() => setLocation("/staff")}
            variant="outline"
            className="w-full py-6 text-lg font-bold"
          >
            ホームに戻る
          </Button>
        </div>
      )}
    </div>
  );
}
