import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";

export default function RepairReservation() {
  const [, setLocation] = useLocation();
  const [formData, setFormData] = useState({
    reservationDate: "",
    repairType: "オイル交換",
    description: "",
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert("修理予約が送信されました。管理者に通知されます。");
    setLocation("/staff");
  };

  const repairTypes = ["オイル交換", "車検", "タイヤ交換", "ブレーキ点検", "その他"];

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
        <h1 className="text-xl font-bold">修理予約</h1>
      </div>

      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        {/* Vehicle Info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">担当車両</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-600">車種:</span>
              <span className="font-semibold">軽トラック</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">ナンバー:</span>
              <span className="font-semibold">愛知 ◎ 12345</span>
            </div>
          </CardContent>
        </Card>

        {/* Repair Type */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">修理種別</CardTitle>
          </CardHeader>
          <CardContent>
            <select
              name="repairType"
              value={formData.repairType}
              onChange={handleInputChange}
              className="w-full border rounded px-3 py-2"
            >
              {repairTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </CardContent>
        </Card>

        {/* Reservation Date */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">予約希望日</CardTitle>
          </CardHeader>
          <CardContent>
            <Input
              type="date"
              name="reservationDate"
              value={formData.reservationDate}
              onChange={handleInputChange}
              required
            />
          </CardContent>
        </Card>

        {/* Description */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">詳細・相談内容</CardTitle>
          </CardHeader>
          <CardContent>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="修理内容や相談事項を記入してください"
              className="w-full border rounded px-3 py-2 h-24"
            />
          </CardContent>
        </Card>

        {/* Info Box */}
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-4">
            <p className="text-sm text-blue-900">
              修理予約が送信されると、管理者に自動通知されます。管理者が予約内容を確認し、ご連絡いたします。
            </p>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <Button type="submit" className="w-full py-6 text-lg font-bold bg-green-600 hover:bg-green-700">
          修理予約を送信する
        </Button>
      </form>
    </div>
  );
}
