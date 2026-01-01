import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useLocation } from "wouter";
import { ArrowLeft, CheckCircle } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

const areas = ["愛知県（名古屋市内）", "愛知県（名古屋市外）", "岐阜県", "三重県", "その他"];
const tomorrowStatus = ["出勤予定", "半日稼働", "未稼働"];
const troubleCategories = [
  "配達遅延",
  "住所不明",
  "不在",
  "破損・汚損",
  "誤配",
  "クレーム対応",
  "交通事故・違反",
  "車両トラブル",
  "その他",
];

export default function DeliveryForm() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<"form" | "submitted">("form");
  const createReportMutation = trpc.dailyReport.create.useMutation();
  const [formData, setFormData] = useState({
    area: "",
    parcel: "",
    post: "",
    large160: "",
    large170: "",
    large180: "",
    large200: "",
    cashOnDelivery: "",
    troubleCategory: "",
    troubleDetail: "",
    tomorrow: "",
    notes: "",
    receiptImage: null as File | null,
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFormData(prev => ({ ...prev, receiptImage: e.target.files![0] }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const staffId = localStorage.getItem("staffId");
      if (!staffId) {
        toast.error("スタッフIDが見つかりません。再度ログインしてください。");
        return;
      }

      await createReportMutation.mutateAsync({
        staffId: parseInt(staffId),
        reportDate: new Date(),
        assignedArea: formData.area || "未選択",
        parcelCount: parseInt(formData.parcel) || 0,
        postCount: parseInt(formData.post) || 0,
        largeItem160: parseInt(formData.large160) || 0,
        largeItem170: parseInt(formData.large170) || 0,
        largeItem180: parseInt(formData.large180) || 0,
        largeItem200: parseInt(formData.large200) || 0,
        largeItem210: parseInt(formData.cashOnDelivery) || 0,
        observations: formData.notes || undefined,
        troubleReport: formData.troubleCategory && formData.troubleDetail 
          ? `[種別] ${formData.troubleCategory}\n[詳細] ${formData.troubleDetail}` 
          : undefined,
        nextDaySchedule: formData.tomorrow || undefined,
        otherNotes: formData.notes || undefined,
      });

      toast.success("日報が正常に提出されました！");
      setStep("submitted");
    } catch (error) {
      console.error("日報送信エラー:", error);
      toast.error("日報の送信に失敗しました。もう一度お試しください。");
    }
  };

  const totalLarge =
    (parseInt(formData.large160) || 0) +
    (parseInt(formData.large170) || 0) +
    (parseInt(formData.large180) || 0) +
    (parseInt(formData.large200) || 0) +
    (parseInt(formData.cashOnDelivery) || 0);

  const total = (parseInt(formData.parcel) || 0) + (parseInt(formData.post) || 0) + totalLarge;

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
          onClick={() => setLocation("/staff")}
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

          {/* Delivery Count */}
          <Card className="border-2 border-blue-300 shadow-md">
            <CardHeader>
              <CardTitle className="text-base">配達件数</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">宅配便</label>
                <Input
                  type="number"
                  name="parcel"
                  value={formData.parcel}
                  onChange={handleInputChange}
                  placeholder="例: 120"
                  className="border-2 border-blue-300 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">ポスト投函</label>
                <Input
                  type="number"
                  name="post"
                  value={formData.post}
                  onChange={handleInputChange}
                  placeholder="例: 50"
                  className="border-2 border-blue-300 focus:border-blue-500"
                />
              </div>
              
              {/* Large Package Sizes */}
              <div className="border-t-2 border-blue-200 pt-3 mt-3">
                <p className="text-sm font-semibold text-gray-800 mb-2">大型荷物（サイズ別）</p>
                <div className="space-y-2">
                  <div>
                    <label className="text-xs font-medium text-gray-600 block mb-1">160サイズ</label>
                    <Input
                      type="number"
                      name="large160"
                      value={formData.large160}
                      onChange={handleInputChange}
                      placeholder="例: 5"
                      className="border-2 border-blue-300 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-600 block mb-1">170サイズ</label>
                    <Input
                      type="number"
                      name="large170"
                      value={formData.large170}
                      onChange={handleInputChange}
                      placeholder="例: 3"
                      className="border-2 border-blue-300 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-600 block mb-1">180サイズ</label>
                    <Input
                      type="number"
                      name="large180"
                      value={formData.large180}
                      onChange={handleInputChange}
                      placeholder="例: 2"
                      className="border-2 border-blue-300 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-600 block mb-1">200サイズ</label>
                    <Input
                      type="number"
                      name="large200"
                      value={formData.large200}
                      onChange={handleInputChange}
                      placeholder="例: 1"
                      className="border-2 border-blue-300 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-600 block mb-1">代引き</label>
                    <Input
                      type="number"
                      name="cashOnDelivery"
                      value={formData.cashOnDelivery}
                      onChange={handleInputChange}
                      placeholder="例: 10"
                      className="border-2 border-blue-300 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 p-3 rounded-lg border-2 border-blue-300">
                <p className="text-sm font-semibold text-blue-900">
                  本日の合計: <span className="text-2xl font-bold text-blue-700">{total}</span> 件
                </p>
                <p className="text-xs text-blue-700 mt-1">
                  （宅配便: {formData.parcel || 0} + ポスト: {formData.post || 0} + 大型: {totalLarge}）
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Trouble Report */}
          <Card className="border-2 border-red-300 shadow-md">
            <CardHeader>
              <CardTitle className="text-base text-red-700">トラブル・クレーム報告</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">トラブル種別</label>
                <Select value={formData.troubleCategory} onValueChange={(value) => handleSelectChange("troubleCategory", value)}>
                  <SelectTrigger className="border-2 border-red-300 focus:border-red-500">
                    <SelectValue placeholder="選択してください（任意）" />
                  </SelectTrigger>
                  <SelectContent>
                    {troubleCategories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">詳細内容</label>
                <Textarea
                  name="troubleDetail"
                  value={formData.troubleDetail}
                  onChange={handleInputChange}
                  placeholder="トラブルやクレームの詳細を入力してください（任意）"
                  className="border-2 border-red-300 focus:border-red-500 min-h-[100px]"
                />
              </div>
              {(formData.troubleCategory || formData.troubleDetail) && (
                <div className="bg-red-50 p-2 rounded border border-red-200">
                  <p className="text-xs text-red-700">
                    ⚠️ トラブル報告は管理者へ自動送信されます
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Tomorrow Status */}
          <Card className="border-2 border-blue-300 shadow-md">
            <CardHeader>
              <CardTitle className="text-base">明日の稼働予定</CardTitle>
            </CardHeader>
            <CardContent>
              <select
                name="tomorrow"
                value={formData.tomorrow}
                onChange={handleInputChange}
                className="w-full border-2 border-blue-300 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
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
          <Card className="border-2 border-blue-300 shadow-md">
            <CardHeader>
              <CardTitle className="text-base">集計精算書アップロード</CardTitle>
            </CardHeader>
            <CardContent>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="w-full border-2 border-blue-300 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
              />
              {formData.receiptImage && (
                <p className="text-sm text-green-600 mt-2">
                  ✓ {formData.receiptImage.name}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Notes */}
          <Card className="border-2 border-blue-300 shadow-md">
            <CardHeader>
              <CardTitle className="text-base">その他報告・相談事項</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                name="notes"
                value={formData.notes}
                onChange={handleInputChange}
                placeholder="その他、報告や相談したいことがあれば入力してください"
                className="border-2 border-blue-300 focus:border-blue-500 min-h-[100px]"
              />
            </CardContent>
          </Card>

          {/* Submit Button */}
          <Button type="submit" className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white py-6 text-lg font-bold shadow-lg">
            日報を提出
          </Button>
        </form>
      )}

      {/* Submitted */}
      {step === "submitted" && (
        <div className="p-4">
          <Card className="bg-gradient-to-r from-green-50 to-green-100 border-green-300 shadow-lg">
            <CardContent className="pt-6 text-center">
              <CheckCircle className="h-16 w-16 text-green-600 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-green-800 mb-2">提出完了</h2>
              <p className="text-green-700 mb-4">
                日報が正常に提出されました。お疲れ様でした！
              </p>
              <Button
                onClick={() => setLocation("/staff")}
                className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white"
              >
                ホームに戻る
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
