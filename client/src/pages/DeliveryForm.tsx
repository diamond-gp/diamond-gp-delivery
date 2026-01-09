import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useLocation } from "wouter";
import { ArrowLeft, CheckCircle, Download, Share2, Copy } from "lucide-react";
import html2canvas from "html2canvas";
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
  const utils = trpc.useUtils();
  
  // 管理者のアクセスをチェック
  useEffect(() => {
    const staffId = localStorage.getItem("staffId");
    const adminId = localStorage.getItem("adminId");
    if (adminId && !staffId) {
      // 管理者が日報入力ページにアクセスした場合、管理者ページにリダイレクト
      setLocation("/admin");
    } else if (!staffId) {
      // スタッフIDがない場合、ログインページにリダイレクト
      setLocation("/");
    }
  }, [setLocation]);
  const createReportMutation = trpc.dailyReport.create.useMutation({
    onSuccess: () => {
      // 日報提出後、スタッフ画面と管理者画面に即座に反映
      utils.dailyReport.getAll.invalidate();
      utils.dailyReport.getByStaffId.invalidate();
      utils.dailyReport.getByStaffAndDate.invalidate();
      utils.staff.getAll.invalidate();
      utils.vehicle.getAll.invalidate();
      utils.attendance.getByStaffId.invalidate();
    },
  });
  const [submittedData, setSubmittedData] = useState<typeof formData | null>(null);
  
  // スタッフ名を取得
  const staffName = localStorage.getItem("staffName") || "スタッフ";
  const staffIdString = localStorage.getItem("staffId") || "";
  
  // スタッフ情報を取得
  const staffsQuery = trpc.staff.getAll.useQuery();
  const currentStaff = staffsQuery.data?.find(s => s.staffId === staffIdString);
  
  // 日本時間で日付文字列を取得する関数（YYYY-MM-DD形式）
  function getJSTDateString(date: Date = new Date()): string {
    const utc = date.getTime() + (date.getTimezoneOffset() * 60000);
    const jstOffset = 9 * 60 * 60000; // JST is UTC+9
    const jstDate = new Date(utc + jstOffset);
    return jstDate.toISOString().split('T')[0];
  }
  
  // 今日の日報を取得
  const todayString = getJSTDateString();
  const dailyReportsQuery = trpc.dailyReport.getAll.useQuery();
  const todayReport = dailyReportsQuery.data?.find(r => {
    const reportDate = r.reportDate instanceof Date ? r.reportDate : new Date(r.reportDate);
    const reportDateString = getJSTDateString(reportDate);
    return reportDateString === todayString && r.staffId === currentStaff?.id;
  });
  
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
  
  // 既存の日報がある場合、フォームに自動入力
  useEffect(() => {
    if (todayReport) {
      setFormData({
        area: todayReport.assignedArea || "",
        parcel: todayReport.parcelCount?.toString() || "",
        post: todayReport.postCount?.toString() || "",
        large160: todayReport.largeItem160?.toString() || "",
        large170: todayReport.largeItem170?.toString() || "",
        large180: todayReport.largeItem180?.toString() || "",
        large200: todayReport.largeItem200?.toString() || "",
        cashOnDelivery: todayReport.cashOnDelivery?.toString() || "",
        troubleCategory: "",
        troubleDetail: todayReport.troubleReport || "",
        tomorrow: todayReport.nextDaySchedule || "",
        notes: todayReport.otherNotes || "",
        receiptImage: null,
      });
    }
  }, [todayReport]);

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

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    // フォーム要素から直接値を取得（Reactの状態ではなくDOM要素から取得）
    const form = e.currentTarget;
    const formElements = form.elements as any;
    
    const areaValue = formElements.area?.value || "未選択";
    const tomorrowValue = formElements.tomorrow?.value || "未選択";
    
    try {
      if (!currentStaff) {
        toast.error("スタッフ情報が見つかりません。再度ログインしてください。");
        return;
      }

      const submissionData = {
        staffId: currentStaff.id,
        reportDate: new Date(),
        assignedArea: areaValue,
        parcelCount: parseInt(formData.parcel) || 0,
        postCount: parseInt(formData.post) || 0,
        largeItem160: parseInt(formData.large160) || 0,
        largeItem170: parseInt(formData.large170) || 0,
        largeItem180: parseInt(formData.large180) || 0,
        largeItem200: parseInt(formData.large200) || 0,
        cashOnDelivery: parseInt(formData.cashOnDelivery) || 0,
        observations: formData.notes || undefined,
        troubleReport: formData.troubleCategory && formData.troubleDetail 
          ? `[種別] ${formData.troubleCategory}\n[詳細] ${formData.troubleDetail}` 
          : undefined,
        nextDaySchedule: tomorrowValue === "未選択" ? undefined : tomorrowValue,
        otherNotes: formData.notes || undefined,
      };

      await createReportMutation.mutateAsync(submissionData);

      toast.success("日報が正常に提出されました！");
      // 送信したデータをsubmittedDataに保存（DOMから取得した実際の値を使用）
      setSubmittedData({
        ...formData,
        area: areaValue,
        tomorrow: tomorrowValue,
      });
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
                  inputMode="numeric"
                  pattern="[0-9]*"
                  className="border-2 border-blue-300 focus:border-blue-500 text-base"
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
                  inputMode="numeric"
                  pattern="[0-9]*"
                  className="border-2 border-blue-300 focus:border-blue-500 text-base"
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
                      inputMode="numeric"
                      pattern="[0-9]*"
                      className="border-2 border-blue-300 focus:border-blue-500 text-base"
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
                      inputMode="numeric"
                      pattern="[0-9]*"
                      className="border-2 border-blue-300 focus:border-blue-500 text-base"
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
                      inputMode="numeric"
                      pattern="[0-9]*"
                      className="border-2 border-blue-300 focus:border-blue-500 text-base"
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
                      inputMode="numeric"
                      pattern="[0-9]*"
                      className="border-2 border-blue-300 focus:border-blue-500 text-base"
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
                      inputMode="numeric"
                      pattern="[0-9]*"
                      className="border-2 border-blue-300 focus:border-blue-500 text-base"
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
          <Card className="bg-gradient-to-r from-green-50 to-green-100 border-green-300 shadow-lg mb-4">
            <CardContent className="pt-6 text-center">
              <CheckCircle className="h-16 w-16 text-green-600 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-green-800 mb-2">提出完了</h2>
              <p className="text-green-700 mb-4">
                日報が正常に提出されました。お疲れ様でした！
              </p>
            </CardContent>
          </Card>

          {/* 日報内容の表形式表示（スマホサイズ最適化） */}
          <Card id="daily-report-summary" className="mb-4 max-w-md mx-auto">
            <CardHeader className="bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3">
              <CardTitle className="text-center text-base">日報内容</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 px-3">
              <div className="space-y-4">
                {/* 基本情報 */}
                <div className="border-b pb-3">
                  <h3 className="font-bold text-sm mb-2 text-blue-800">基本情報</h3>
                  <table className="w-full text-sm">
                    <tbody>
                      <tr className="border-b">
                        <td className="py-1.5 px-2 font-semibold bg-blue-50 w-32">日付</td>
                        <td className="py-1.5 px-2">{new Date().toLocaleDateString('ja-JP')}</td>
                      </tr>
                      <tr className="border-b">
                        <td className="py-1.5 px-2 font-semibold bg-blue-50">担当エリア</td>
                        <td className="py-1.5 px-2">{submittedData?.area || "未選択"}</td>
                      </tr>
                      <tr>
                        <td className="py-1.5 px-2 font-semibold bg-blue-50">明日の稼働予定</td>
                        <td className="py-1.5 px-2">{submittedData?.tomorrow || "未選択"}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* 配達件数 */}
                <div className="border-b pb-3">
                  <h3 className="font-bold text-sm mb-2 text-blue-800">配達件数</h3>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-blue-100">
                        <th className="py-1.5 px-2 text-left">種別</th>
                        <th className="py-1.5 px-2 text-right">件数</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b">
                        <td className="py-1.5 px-2">宅配便</td>
                        <td className="py-1.5 px-2 text-right">{submittedData?.parcel || 0}件</td>
                      </tr>
                      <tr className="border-b">
                        <td className="py-1.5 px-2">ポスト投函</td>
                        <td className="py-1.5 px-2 text-right">{submittedData?.post || 0}件</td>
                      </tr>
                      <tr className="border-b">
                        <td className="py-1.5 px-2">160サイズ</td>
                        <td className="py-1.5 px-2 text-right">{submittedData?.large160 || 0}件</td>
                      </tr>
                      <tr className="border-b">
                        <td className="py-1.5 px-2">170サイズ</td>
                        <td className="py-1.5 px-2 text-right">{submittedData?.large170 || 0}件</td>
                      </tr>
                      <tr className="border-b">
                        <td className="py-1.5 px-2">180サイズ</td>
                        <td className="py-1.5 px-2 text-right">{submittedData?.large180 || 0}件</td>
                      </tr>
                      <tr className="border-b">
                        <td className="py-1.5 px-2">200サイズ</td>
                        <td className="py-1.5 px-2 text-right">{submittedData?.large200 || 0}件</td>
                      </tr>
                      <tr className="border-b">
                        <td className="py-1.5 px-2">代引き</td>
                        <td className="py-1.5 px-2 text-right">{submittedData?.cashOnDelivery || 0}件</td>
                      </tr>
                      <tr className="bg-purple-100">
                        <td className="py-1.5 px-2 font-bold">合計</td>
                        <td className="py-1.5 px-2 text-right font-bold text-purple-700">
                          {(parseInt(submittedData?.parcel || "0") || 0) + 
                           (parseInt(submittedData?.post || "0") || 0) + 
                           (parseInt(submittedData?.large160 || "0") || 0) + 
                           (parseInt(submittedData?.large170 || "0") || 0) + 
                           (parseInt(submittedData?.large180 || "0") || 0) + 
                           (parseInt(submittedData?.large200 || "0") || 0) + 
                           (parseInt(submittedData?.cashOnDelivery || "0") || 0)}件
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* トラブル・クレーム報告 */}
                {formData.troubleCategory && formData.troubleDetail && (
                  <div className="border-b pb-3">
                    <h3 className="font-bold text-sm mb-2 text-blue-800">トラブル・クレーム報告</h3>
                    <table className="w-full text-sm">
                      <tbody>
                        <tr className="border-b">
                          <td className="py-1.5 px-2 font-semibold bg-blue-50 w-20">種別</td>
                          <td className="py-1.5 px-2">{formData.troubleCategory}</td>
                        </tr>
                        <tr>
                          <td className="py-1.5 px-2 font-semibold bg-blue-50">詳細</td>
                          <td className="py-1.5 px-2">{formData.troubleDetail}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}

                {/* その他報告・相談事項 */}
                {formData.notes && (
                  <div>
                    <h3 className="font-bold text-sm mb-2 text-blue-800">その他報告・相談事項</h3>
                    <p className="p-2 bg-gray-50 rounded text-sm">{formData.notes}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* アクションボタン */}
          <div className="space-y-2">
            <Button
              onClick={async () => {
                const element = document.getElementById('daily-report-summary');
                if (element) {
                  const canvas = await html2canvas(element, {
                    scale: 2, // 高解像度化
                    backgroundColor: '#ffffff',
                  });
                  const link = document.createElement('a');
                  // ファイル名：（スタッフ名）yy/mm/dd 日報データ
                  const dateStr = new Date().toLocaleDateString('ja-JP', { year: '2-digit', month: '2-digit', day: '2-digit' }).replace(/\//g, '/');
                  link.download = `${staffName}${dateStr} 日報データ.png`;
                  link.href = canvas.toDataURL();
                  link.click();
                  toast.success("スクリーンショットを保存しました！");
                }
              }}
              className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white"
            >
              <Download className="mr-2 h-4 w-4" />
              スクリーンショットを保存
            </Button>

            <Button
              onClick={async () => {
                const element = document.getElementById('daily-report-summary');
                if (element) {
                  const canvas = await html2canvas(element, {
                    scale: 2,
                    backgroundColor: '#ffffff',
                  });
                  canvas.toBlob(async (blob) => {
                    if (blob && navigator.share) {
                      try {
                        // ファイル名：（スタッフ名）yy/mm/dd 日報データ
                        const dateStr = new Date().toLocaleDateString('ja-JP', { year: '2-digit', month: '2-digit', day: '2-digit' }).replace(/\//g, '/');
                        const fileName = `${staffName}${dateStr} 日報データ.png`;
                        const file = new File([blob], fileName, { type: 'image/png' });
                        await navigator.share({
                          title: `${staffName}の日報`,
                          text: `${staffName} - ${new Date().toLocaleDateString('ja-JP')} の日報データ`,
                          files: [file]
                        });
                        toast.success("共有しました！");
                      } catch (error) {
                        console.error('共有エラー:', error);
                        toast.error("共有に失敗しました。");
                      }
                    } else {
                      toast.error("この機能はお使いのブラウザではサポートされていません。");
                    }
                  });
                }
              }}
              className="w-full bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white"
            >
              <Share2 className="mr-2 h-4 w-4" />
              共有する（LINE・メール等）
            </Button>

            <Button
              onClick={async () => {
                const reportText = `【日報】\n日付: ${new Date().toLocaleDateString('ja-JP')}\n担当エリア: ${submittedData?.area || "未選択"}\n\n【配達件数】\n宅配便: ${submittedData?.parcel || 0}件\nポスト投函: ${submittedData?.post || 0}件\n160サイズ: ${submittedData?.large160 || 0}件\n170サイズ: ${submittedData?.large170 || 0}件\n180サイズ: ${submittedData?.large180 || 0}件\n200サイズ: ${submittedData?.large200 || 0}件\n代引き: ${submittedData?.cashOnDelivery || 0}件\n合計: ${(parseInt(submittedData?.parcel || "0") || 0) + (parseInt(submittedData?.post || "0") || 0) + (parseInt(submittedData?.large160 || "0") || 0) + (parseInt(submittedData?.large170 || "0") || 0) + (parseInt(submittedData?.large180 || "0") || 0) + (parseInt(submittedData?.large200 || "0") || 0) + (parseInt(submittedData?.cashOnDelivery || "0") || 0)}件\n\n明日の稼働予定: ${submittedData?.tomorrow || "未選択"}`;
                try {
                  await navigator.clipboard.writeText(reportText);
                  toast.success("テキストをコピーしました！");
                } catch (error) {
                  console.error('コピーエラー:', error);
                  toast.error("コピーに失敗しました。");
                }
              }}
              className="w-full bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white"
            >
              <Copy className="mr-2 h-4 w-4" />
              テキストをコピー
            </Button>

            <Button
              onClick={() => setLocation("/staff")}
              className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white"
            >
              ホームに戻る
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
