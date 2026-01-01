import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useLocation } from "wouter";
import { ArrowLeft, CheckCircle } from "lucide-react";

const areas = ["愛知県（名古屋市内）", "愛知県（名古屋市外）", "岐阜県", "三重県", "その他"];
const tomorrowStatus = ["出勤予定", "半日稼働", "未稼働"];

export default function DeliveryForm() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<"form" | "submitted">("form");
  const [formData, setFormData] = useState({
    area: "",
    parcel: "",
    post: "",
    large: "",
    trouble: "",
    tomorrow: "",
    notes: "",
    receiptImage: null as File | null,
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFormData(prev => ({ ...prev, receiptImage: e.target.files![0] }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("日報送信:", formData);
    setStep("submitted");
  };

  const total = (parseInt(formData.parcel) || 0) + (parseInt(formData.post) || 0) + (parseInt(formData.large) || 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-slate-50 to-blue-100 pb-20">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 sticky top-0 z-10 shadow-lg">
        <div className="flex items-center gap-3">
          <img src="/diamond-logo.png" alt="Diamond Logo" className="h-10 w-10" />
          <div>
            <h1 className="text-xl font-bold">日報入力</h1>
            <p className="text-xs text-blue-100">本日の配達実績を入力してください</p>
          </div>
        </div>
      </div>

      {/* Back Button */}
      <div className="p-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setLocation("/")}
          className="flex items-center gap-2"
        >
          <ArrowLeft size={16} />
          戻る
        </Button>
      </div>

      {/* Form */}
      {step === "form" && (
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Info Card */}
          <Card className="bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
            <CardContent className="pt-4">
              <p className="text-sm text-blue-900">
                本日の配達実績を入力してください。数字のみが記録されます。
              </p>
            </CardContent>
          </Card>

          {/* Area Selection */}
          <Card className="border-2 border-blue-300 shadow-md">
            <CardHeader>
              <CardTitle className="text-base">担当エリア</CardTitle>
            </CardHeader>
            <CardContent>
              <select
                name="area"
                value={formData.area}
                onChange={handleInputChange}
                className="w-full border-2 border-blue-300 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
                required
              >
                <option value="">選択してください</option>
                {areas.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </CardContent>
          </Card>

          {/* Delivery Count Section */}
          <div className="bg-white p-4 rounded-lg border-2 border-blue-300 shadow-md space-y-3">
            <h3 className="font-bold text-slate-800 text-blue-600">配達件数</h3>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-slate-700 w-24">宅配便</label>
                <Input
                  type="number"
                  name="parcel"
                  value={formData.parcel}
                  onChange={handleInputChange}
                  placeholder="0"
                  min="0"
                  className="flex-1 border-2 border-blue-300 focus:border-blue-500"
                />
                <span className="text-sm text-gray-600">件</span>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-slate-700 w-24">ポスト投函</label>
                <Input
                  type="number"
                  name="post"
                  value={formData.post}
                  onChange={handleInputChange}
                  placeholder="0"
                  min="0"
                  className="flex-1 border-2 border-blue-300 focus:border-blue-500"
                />
                <span className="text-sm text-gray-600">件</span>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-slate-700 w-24">大型荷物</label>
                <Input
                  type="number"
                  name="large"
                  value={formData.large}
                  onChange={handleInputChange}
                  placeholder="0"
                  min="0"
                  className="flex-1 border-2 border-blue-300 focus:border-blue-500"
                />
                <span className="text-sm text-gray-600">件</span>
              </div>
            </div>

            {/* Total */}
            <div className="bg-gradient-to-r from-blue-100 to-blue-50 p-3 rounded border-l-4 border-l-blue-600">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-800">合計</span>
                <span className="text-2xl font-bold text-blue-600">{total}件</span>
              </div>
            </div>
          </div>

          {/* Trouble Report */}
          <Card className="border-2 border-red-300 shadow-md">
            <CardHeader>
              <CardTitle className="text-base">トラブル・クレーム報告</CardTitle>
            </CardHeader>
            <CardContent>
              <select
                name="trouble"
                value={formData.trouble}
                onChange={handleInputChange}
                className="w-full border-2 border-red-300 rounded px-3 py-2 focus:outline-none focus:border-red-500"
              >
                <option value="">なし</option>
                <option value="配達遅延">配達遅延</option>
                <option value="破損">破損</option>
                <option value="紛失">紛失</option>
                <option value="顧客クレーム">顧客クレーム</option>
                <option value="その他">その他</option>
              </select>
            </CardContent>
          </Card>

          {/* Tomorrow Status */}
          <Card className="border-2 border-green-300 shadow-md">
            <CardHeader>
              <CardTitle className="text-base">明日の稼働予定</CardTitle>
            </CardHeader>
            <CardContent>
              <select
                name="tomorrow"
                value={formData.tomorrow}
                onChange={handleInputChange}
                className="w-full border-2 border-green-300 rounded px-3 py-2 focus:outline-none focus:border-green-500"
                required
              >
                <option value="">選択してください</option>
                {tomorrowStatus.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </CardContent>
          </Card>

          {/* Receipt Image Upload */}
          <Card className="border-2 border-purple-300 shadow-md">
            <CardHeader>
              <CardTitle className="text-base">集計精算書</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="border-2 border-dashed border-purple-300 rounded-lg p-4 text-center">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                  id="receipt-upload"
                />
                <label htmlFor="receipt-upload" className="cursor-pointer block">
                  <p className="text-sm text-purple-600 font-semibold">
                    {formData.receiptImage ? formData.receiptImage.name : "📷 画像をアップロード"}
                  </p>
                  <p className="text-xs text-gray-600 mt-1">JPG, PNG形式 (最大5MB)</p>
                </label>
              </div>
            </CardContent>
          </Card>

          {/* Notes */}
          <Card className="border-2 border-gray-300 shadow-md">
            <CardHeader>
              <CardTitle className="text-base">その他報告・相談事項</CardTitle>
            </CardHeader>
            <CardContent>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleInputChange}
                placeholder="特に報告することがあればお書きください"
                rows={4}
                className="w-full border-2 border-gray-300 rounded px-3 py-2 focus:outline-none focus:border-blue-500 resize-none"
              />
            </CardContent>
          </Card>

          {/* Submit Button */}
          <Button
            type="submit"
            className="w-full py-6 text-lg font-bold bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 shadow-lg text-white"
          >
            日報を送信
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
                日報が送信されました。<br />
                お疲れ様でした。
              </p>
              <div className="bg-white p-4 rounded border-l-4 border-l-green-600 text-left text-sm text-slate-700 space-y-2">
                <p><strong>配達件数合計：</strong> {total}件</p>
                <p><strong>宅配便：</strong> {formData.parcel || "0"}件</p>
                <p><strong>ポスト投函：</strong> {formData.post || "0"}件</p>
                <p><strong>大型荷物：</strong> {formData.large || "0"}件</p>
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
