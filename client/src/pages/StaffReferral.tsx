import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useLocation } from "wouter";
import { ArrowLeft, CheckCircle, QrCode } from "lucide-react";

const commitmentOptions = ["今すぐ", "1ヶ月以内", "3ヶ月以内", "相談したい"];

export default function StaffReferral() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<"method" | "form" | "qr" | "submitted">("method");
  const [referralMethod, setReferralMethod] = useState<"direct" | "form" | null>(null);
  const [formData, setFormData] = useState({
    referreeName: "",
    referreePhoneNumber: "",
    referrerName: "",
    referrerPhoneNumber: "",
    experience: "",
    startDate: "",
    commitment: "",
  });
  const [qrCode] = useState("https://line.me/R/ti/p/diamond-gp-referral");

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // 管理者へ通知を送信（実装例）
    console.log("紹介フォーム送信:", formData);
    alert("紹介情報が管理者に送信されました。ご協力ありがとうございます！");
    setStep("submitted");
  };

  const handleBack = () => {
    if (step === "method") {
      setLocation("/staff");
    } else if (step === "form" || step === "qr") {
      setStep("method");
    } else {
      setStep("method");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-slate-50 to-blue-100 pb-20">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 sticky top-0 z-10 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/diamond-logo.png" alt="Diamond Logo" className="h-10 w-10" />
            <div>
              <h1 className="text-xl font-bold">人材紹介</h1>
              <p className="text-xs text-blue-100">配送ドライバーを紹介してください</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation("/staff")}
            className="text-white hover:bg-blue-500"
          >
            <ArrowLeft className="h-5 w-5" />
            ホームへ
          </Button>
        </div>
      </div>

      {/* Back Button */}
      {step !== "method" && (
        <div className="p-4">
          <Button
            variant="outline"
            size="sm"
            onClick={handleBack}
            className="flex items-center gap-2"
          >
            <ArrowLeft size={16} />
            戻る
          </Button>
        </div>
      )}

      {/* Method Selection */}
      {step === "method" && (
        <div className="p-4 space-y-4">
          <Card className="bg-white border-2 border-blue-200 hover:shadow-lg transition">
            <CardHeader>
              <CardTitle className="text-base text-slate-800">紹介方法を選択</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                onClick={() => {
                  setReferralMethod("direct");
                  setStep("qr");
                }}
                className="w-full py-6 text-lg font-bold bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 shadow-lg"
              >
                <QrCode className="mr-2" size={20} />
                直接紹介（QRコード表示）
              </Button>
              <Button
                onClick={() => {
                  setReferralMethod("form");
                  setStep("form");
                }}
                variant="outline"
                className="w-full py-6 text-lg font-bold border-2 border-blue-300 hover:bg-blue-50"
              >
                フォーム送信（管理者に通知）
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="pt-4">
              <p className="text-sm text-blue-900">
                <strong>直接紹介：</strong> QRコードを相手に共有して、直接紹介できます。<br />
                <strong>フォーム送信：</strong> 紹介者情報を入力して送信すると、管理者に通知されます。
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* QR Code Display */}
      {step === "qr" && (
        <div className="p-4 space-y-4">
          <Card className="bg-white border-2 border-green-300 shadow-lg">
            <CardHeader>
              <CardTitle className="text-base text-slate-800 flex items-center gap-2">
                <CheckCircle size={20} className="text-green-600" />
                LINE紹介QRコード
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center py-8 space-y-4">
              <img src="/qr-code.png" alt="LINE QR Code" className="w-56 h-56 border-4 border-blue-300 rounded-lg shadow-lg" />
              <p className="text-sm text-slate-700 text-center font-semibold">
                上記のQRコードをLINEでスキャンして、<br />
                紹介を登録してください
              </p>
              <div className="text-xs text-gray-600 bg-gray-50 p-3 rounded w-full text-center">
                <p>このQRコードを相手に共有することで、</p>
                <p>直接紹介ができます。</p>
              </div>
            </CardContent>
          </Card>

          <Button
            onClick={() => setStep("method")}
            variant="outline"
            className="w-full"
          >
            別の方法を選択
          </Button>
        </div>
      )}

      {/* Form Submission */}
      {step === "form" && (
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <Card className="bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
            <CardContent className="pt-4">
              <p className="text-sm text-blue-900 font-semibold">
                配送ドライバーとして働きたい方の情報を入力してください。<br />
                送信すると、管理者に通知されます。
              </p>
            </CardContent>
          </Card>

          {/* Referree Info Section */}
          <div className="bg-white p-4 rounded-lg border-2 border-blue-300 shadow-md">
            <h3 className="font-bold text-slate-800 mb-3 text-blue-600">紹介したい方の情報</h3>
            
            <Card className="mb-3 border-blue-200">
              <CardHeader>
                <CardTitle className="text-base">氏名</CardTitle>
              </CardHeader>
              <CardContent>
                <Input
                  type="text"
                  name="referreeName"
                  value={formData.referreeName}
                  onChange={handleInputChange}
                  placeholder="例：山田太郎"
                  required
                  className="border-blue-300"
                />
              </CardContent>
            </Card>

            <Card className="border-blue-200">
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
                  className="border-blue-300"
                />
              </CardContent>
            </Card>
          </div>

          {/* Referrer Info Section */}
          <div className="bg-white p-4 rounded-lg border-2 border-green-300 shadow-md">
            <h3 className="font-bold text-slate-800 mb-3 text-green-600">紹介者（あなた）の情報</h3>
            
            <Card className="mb-3 border-green-200">
              <CardHeader>
                <CardTitle className="text-base">氏名</CardTitle>
              </CardHeader>
              <CardContent>
                <Input
                  type="text"
                  name="referrerName"
                  value={formData.referrerName}
                  onChange={handleInputChange}
                  placeholder="例：田中花子"
                  required
                  className="border-green-300"
                />
              </CardContent>
            </Card>

            <Card className="border-green-200">
              <CardHeader>
                <CardTitle className="text-base">電話番号</CardTitle>
              </CardHeader>
              <CardContent>
                <Input
                  type="tel"
                  name="referrerPhoneNumber"
                  value={formData.referrerPhoneNumber}
                  onChange={handleInputChange}
                  placeholder="例：09087654321"
                  required
                  className="border-green-300"
                />
              </CardContent>
            </Card>
          </div>

          {/* Additional Info */}
          <Card className="border-blue-200">
            <CardHeader>
              <CardTitle className="text-base">配送経験</CardTitle>
            </CardHeader>
            <CardContent>
              <Input
                type="text"
                name="experience"
                value={formData.experience}
                onChange={handleInputChange}
                placeholder="例：3年、未経験 など"
                className="border-blue-300"
              />
            </CardContent>
          </Card>

          <Card className="border-blue-200">
            <CardHeader>
              <CardTitle className="text-base">開始予定日</CardTitle>
            </CardHeader>
            <CardContent>
              <Input
                type="text"
                name="startDate"
                value={formData.startDate}
                onChange={handleInputChange}
                placeholder="例：2月から、すぐに、相談したい など"
                required
                className="border-blue-300"
              />
            </CardContent>
          </Card>

          <Card className="border-blue-200">
            <CardHeader>
              <CardTitle className="text-base">本格的に考えている度合い</CardTitle>
            </CardHeader>
            <CardContent>
              <select
                name="commitment"
                value={formData.commitment}
                onChange={handleInputChange}
                className="w-full border-2 border-blue-300 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
                required
              >
                <option value="">選択してください</option>
                {commitmentOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </CardContent>
          </Card>

          {/* Submit Button */}
          <Button
            type="submit"
            className="w-full py-6 text-lg font-bold bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 shadow-lg text-white"
          >
            管理者に送信
          </Button>
        </form>
      )}

      {/* Submitted Confirmation */}
      {step === "submitted" && (
        <div className="p-4 space-y-4">
          <Card className="bg-gradient-to-r from-green-50 to-green-100 border-2 border-green-300 shadow-lg">
            <CardContent className="pt-6 text-center space-y-4">
              <CheckCircle size={48} className="text-green-600 mx-auto" />
              <h2 className="text-2xl font-bold text-green-800">送信完了！</h2>
              <p className="text-sm text-green-900">
                紹介情報が管理者に送信されました。<br />
                ご協力ありがとうございます。
              </p>
              <div className="bg-white p-4 rounded border-l-4 border-l-green-600 text-left text-sm text-slate-700">
                <p><strong>紹介者名：</strong> {formData.referreeName}</p>
                <p><strong>電話番号：</strong> {formData.referreePhoneNumber}</p>
                <p><strong>開始予定：</strong> {formData.startDate}</p>
              </div>
            </CardContent>
          </Card>

          <Button
            onClick={() => setLocation("/")}
            className="w-full py-6 text-lg font-bold bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 shadow-lg text-white"
          >
            ホームに戻る
          </Button>
        </div>
      )}
    </div>
  );
}
