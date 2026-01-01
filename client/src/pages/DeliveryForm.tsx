import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";

export default function DeliveryForm() {
  const [, setLocation] = useLocation();
  const [formData, setFormData] = useState({
    reportDate: new Date().toISOString().split("T")[0],
    assignedArea: "中川区",
    parcelCount: 0,
    postCount: 0,
    largeItem160: 0,
    largeItem170: 0,
    largeItem180: 0,
    largeItem200: 0,
    largeItem210: 0,
    observations: "",
    troubleReport: "",
    nextDaySchedule: "通常稼働",
    otherNotes: "",
  });

  const [imageFile, setImageFile] = useState<File | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name.includes("Count") || name.includes("Item") ? parseInt(value) || 0 : value,
    }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setImageFile(e.target.files[0]);
    }
  };

  const totalDeliveries =
    formData.parcelCount +
    formData.postCount +
    formData.largeItem160 +
    formData.largeItem170 +
    formData.largeItem180 +
    formData.largeItem200 +
    formData.largeItem210;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Submit to backend
    alert("日報が送信されました");
    setLocation("/staff");
  };

  const areas = ["中川区", "中村区", "一宮", "岐阜", "大垣", "その他"];
  const schedules = ["通常稼働", "休暇", "半日稼働（午前）", "半日稼働（午後）"];

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-blue-600 text-white p-4 sticky top-0 z-10 flex items-center">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/staff")}
          className="text-white hover:bg-blue-700 mr-2"
        >
          <ArrowLeft size={20} />
        </Button>
        <img src="/diamond-logo.png" alt="Diamond Logo" className="h-8 w-8 mr-2" />
        <h1 className="text-xl font-bold">日報入力</h1>
      </div>

      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        {/* Date */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">日付</CardTitle>
          </CardHeader>
          <CardContent>
            <Input
              type="date"
              name="reportDate"
              value={formData.reportDate}
              onChange={handleInputChange}
              disabled
            />
          </CardContent>
        </Card>

        {/* Area Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">担当エリア</CardTitle>
          </CardHeader>
          <CardContent>
            <select
              name="assignedArea"
              value={formData.assignedArea}
              onChange={handleInputChange}
              className="w-full border rounded px-3 py-2"
            >
              {areas.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </CardContent>
        </Card>

        {/* Delivery Counts */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">配達件数</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <label className="block text-sm font-medium mb-1">宅配便</label>
              <Input
                type="number"
                name="parcelCount"
                value={formData.parcelCount}
                onChange={handleInputChange}
                min="0"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">ポスト投函</label>
              <Input
                type="number"
                name="postCount"
                value={formData.postCount}
                onChange={handleInputChange}
                min="0"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">大型荷物</label>
              <div className="space-y-2">
                {[160, 170, 180, 200, 210].map((size) => (
                  <div key={size} className="flex items-center gap-2">
                    <label className="text-sm w-12">{size}cm</label>
                    <Input
                      type="number"
                      name={`largeItem${size}`}
                      value={formData[`largeItem${size}` as keyof typeof formData] as number}
                      onChange={handleInputChange}
                      min="0"
                      className="flex-1"
                    />
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Total */}
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-4">
            <div className="flex justify-between items-center">
              <span className="text-lg font-semibold">本日の配送合計</span>
              <span className="text-3xl font-bold text-blue-600">{totalDeliveries}件</span>
            </div>
          </CardContent>
        </Card>

        {/* Observations */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">業務で気づいたこと</CardTitle>
          </CardHeader>
          <CardContent>
            <textarea
              name="observations"
              value={formData.observations}
              onChange={handleInputChange}
              placeholder="例：○○地区で新しい建物が建設中..."
              className="w-full border rounded px-3 py-2 h-24"
            />
          </CardContent>
        </Card>

        {/* Trouble Report */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">トラブル・クレーム・ヒヤリハット</CardTitle>
          </CardHeader>
          <CardContent>
            <textarea
              name="troubleReport"
              value={formData.troubleReport}
              onChange={handleInputChange}
              placeholder="トラブルがあれば記入してください"
              className="w-full border rounded px-3 py-2 h-24"
            />
          </CardContent>
        </Card>

        {/* Next Day Schedule */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">明日の稼働予定</CardTitle>
          </CardHeader>
          <CardContent>
            <select
              name="nextDaySchedule"
              value={formData.nextDaySchedule}
              onChange={handleInputChange}
              className="w-full border rounded px-3 py-2"
            >
              {schedules.map((schedule) => (
                <option key={schedule} value={schedule}>
                  {schedule}
                </option>
              ))}
            </select>
          </CardContent>
        </Card>

        {/* Settlement Image Upload */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">集計精算書アップロード</CardTitle>
          </CardHeader>
          <CardContent>
            <Input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="mb-2"
            />
            {imageFile && (
              <p className="text-sm text-green-600">✓ {imageFile.name} を選択</p>
            )}
          </CardContent>
        </Card>

        {/* Other Notes */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">その他報告・相談事項</CardTitle>
          </CardHeader>
          <CardContent>
            <textarea
              name="otherNotes"
              value={formData.otherNotes}
              onChange={handleInputChange}
              placeholder="その他の報告や相談事項があれば記入してください"
              className="w-full border rounded px-3 py-2 h-24"
            />
          </CardContent>
        </Card>

        {/* Submit Button */}
        <Button type="submit" className="w-full py-6 text-lg font-bold bg-green-600 hover:bg-green-700">
          日報を提出する
        </Button>
      </form>
    </div>
  );
}
